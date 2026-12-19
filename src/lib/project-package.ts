import {
  DRIVER_KEYS,
  DRIVER_RATINGS,
} from './engine/data/emTable';
import { SCALE_FACTOR_KEYS, SF_RATINGS } from './engine/data/sfTable';
import { normalizeProjectInput } from './engine/validate';
import type { ProjectInput, Rating } from './engine/types';
import {
  Unzip,
  UnzipInflate,
  UnzipPassThrough,
  zipSync,
  type UnzipFile,
  type Zippable,
} from 'fflate';

export const PROJECT_MIME_TYPE = 'application/vnd.cocomo-calculator.project+zip';
export const PROJECT_FILE_EXTENSION = '.cocomo';

const APPLICATION_ID = 'io.github.carlosmzh.cocomo-calculator';
const MODEL_ID = 'cocomo-ii-2000-post-architecture';
const PACKAGE_FORMAT_VERSION = 1;
const PROJECT_SCHEMA_VERSION = 1;
const MODEL_REVISION = 1;
export const MAX_PROJECT_ARCHIVE_BYTES = 5 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 2 * 1024 * 1024;
const MAX_ENTRY_BYTES = 1024 * 1024;
const MAX_NOTES_BYTES = 512 * 1024;
const MAX_ENTRIES = 4;

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

interface ManifestFile {
  path: string;
  sizeBytes: number;
  sha256: string;
}

interface ProjectManifest {
  format: 'cocomo-project';
  formatVersion: number;
  applicationId: string;
  modelId: string;
  modelRevision: number;
  createdAt: string;
  modifiedAt: string;
  files: ManifestFile[];
}

export interface ProjectPackageContents {
  project: ProjectInput;
  notes: string;
  createdAt: string;
  modifiedAt: string;
  warnings: string[];
}

export class ProjectPackageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectPackageError';
  }
}

const ALLOWED_ENTRIES = new Set(['mimetype', 'manifest.json', 'project.json', 'notes.md']);
const RATINGS: readonly Rating[] = ['VL', 'L', 'N', 'H', 'VH', 'XH'];
const PROJECT_KEYS = [
  'name',
  'sizingMethod',
  'newKsloc',
  'ufpCounts',
  'languageRatio',
  'reuse',
  'revlPct',
  'scaleFactors',
  'costDrivers',
  'hoursPerPM',
  'laborRatePerHour',
  'currency',
];
const UFP_KEYS = ['ilf', 'eif', 'ei', 'eo', 'eq'];
const COUNT_KEYS = ['low', 'avg', 'high'];
const REUSE_KEYS = ['adaptedKsloc', 'dm', 'cm', 'im', 'aa', 'su', 'unfm', 'at'];
const MANIFEST_KEYS = [
  'format',
  'formatVersion',
  'applicationId',
  'modelId',
  'modelRevision',
  'createdAt',
  'modifiedAt',
  'files',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(record: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(record);
  return actual.length === keys.length && keys.every((key) => key in record);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isRating(value: unknown): value is Rating {
  return typeof value === 'string' && RATINGS.some((rating) => rating === value);
}

function isProjectInput(value: unknown): value is ProjectInput {
  if (!isRecord(value) || !hasExactKeys(value, PROJECT_KEYS)) return false;
  if (
    typeof value.name !== 'string' ||
    (value.sizingMethod !== 'SLOC' && value.sizingMethod !== 'UFP') ||
    !isFiniteNumber(value.newKsloc) ||
    !isFiniteNumber(value.languageRatio) ||
    !isFiniteNumber(value.revlPct) ||
    !isFiniteNumber(value.hoursPerPM) ||
    !isFiniteNumber(value.laborRatePerHour) ||
    typeof value.currency !== 'string'
  ) {
    return false;
  }

  if (!isRecord(value.ufpCounts) || !hasExactKeys(value.ufpCounts, UFP_KEYS)) return false;
  for (const key of UFP_KEYS) {
    const counts = value.ufpCounts[key];
    if (!isRecord(counts) || !hasExactKeys(counts, COUNT_KEYS)) return false;
    if (!COUNT_KEYS.every((countKey) => isFiniteNumber(counts[countKey]))) return false;
  }

  const reuse = value.reuse;
  if (!isRecord(reuse) || !hasExactKeys(reuse, REUSE_KEYS)) return false;
  if (
    !REUSE_KEYS.filter((key) => key !== 'aa').every((key) => isFiniteNumber(reuse[key])) ||
    typeof reuse.aa !== 'number' ||
    ![0, 2, 4, 6, 8].includes(reuse.aa)
  ) {
    return false;
  }

  const scaleFactors = value.scaleFactors;
  if (!isRecord(scaleFactors) || !hasExactKeys(scaleFactors, SCALE_FACTOR_KEYS)) {
    return false;
  }
  if (
    !SCALE_FACTOR_KEYS.every((key) => {
      const rating = scaleFactors[key];
      return isRating(rating) && SF_RATINGS.includes(rating);
    })
  ) {
    return false;
  }

  const costDrivers = value.costDrivers;
  if (!isRecord(costDrivers) || !hasExactKeys(costDrivers, DRIVER_KEYS)) return false;
  return DRIVER_KEYS.every((key) =>
    DRIVER_RATINGS[key].some((rating) => rating === costDrivers[key]),
  );
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

async function sha256(bytes: Uint8Array): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new ProjectPackageError('Este entorno no permite verificar la integridad del proyecto.');
  }

  const stableBytes = new Uint8Array(bytes.byteLength);
  stableBytes.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', stableBytes.buffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function concatChunks(chunks: Uint8Array[], length: number): Uint8Array {
  const output = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}

function validateZipEnvelope(bytes: Uint8Array): number {
  if (bytes.byteLength < 22 || bytes.byteLength > MAX_PROJECT_ARCHIVE_BYTES) {
    throw new ProjectPackageError('El archivo ZIP está vacío o supera el tamaño máximo permitido.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = bytes.byteLength - 22;
  const eocdSignature = view.getUint32(eocdOffset, true);
  if (eocdSignature !== 0x06054b50) {
    throw new ProjectPackageError('El archivo no es un ZIP completo compatible.');
  }

  const diskNumber = view.getUint16(eocdOffset + 4, true);
  const centralDirectoryDisk = view.getUint16(eocdOffset + 6, true);
  const entriesOnDisk = view.getUint16(eocdOffset + 8, true);
  const entryCount = view.getUint16(eocdOffset + 10, true);
  const centralDirectorySize = view.getUint32(eocdOffset + 12, true);
  const centralDirectoryOffset = view.getUint32(eocdOffset + 16, true);

  if (
    view.getUint32(0, true) !== 0x04034b50 ||
    diskNumber !== 0 ||
    centralDirectoryDisk !== 0 ||
    entriesOnDisk !== entryCount ||
    entryCount < 1 ||
    entryCount > MAX_ENTRIES ||
    centralDirectoryOffset + centralDirectorySize !== eocdOffset
  ) {
    throw new ProjectPackageError('El archivo ZIP tiene una estructura no compatible.');
  }

  return entryCount;
}

function unzipEntries(bytes: Uint8Array): {
  entries: Map<string, Uint8Array>;
  order: string[];
  compression: Map<string, number>;
} {
  const expectedEntryCount = validateZipEnvelope(bytes);
  const entries = new Map<string, Uint8Array>();
  const order: string[] = [];
  const compression = new Map<string, number>();
  let totalUncompressedBytes = 0;
  let failure: Error | undefined;

  const unzip = new Unzip((file: UnzipFile) => {
    if (failure) {
      file.terminate();
      return;
    }

    const name = file.name;
    if (
      order.length >= MAX_ENTRIES ||
      !ALLOWED_ENTRIES.has(name) ||
      name.includes('\\') ||
      name.startsWith('/') ||
      name.split('/').some((part) => part === '.' || part === '..') ||
      entries.has(name) ||
      order.includes(name)
    ) {
      failure = new ProjectPackageError(`El paquete contiene una entrada no permitida: ${name}`);
      file.terminate();
      return;
    }
    if (file.compression !== 0 && file.compression !== 8) {
      failure = new ProjectPackageError(`La compresión de "${name}" no es compatible.`);
      file.terminate();
      return;
    }
    if (file.originalSize !== undefined && file.originalSize > MAX_ENTRY_BYTES) {
      failure = new ProjectPackageError(`La entrada "${name}" supera el tamaño máximo permitido.`);
      file.terminate();
      return;
    }

    order.push(name);
    compression.set(name, file.compression);
    const chunks: Uint8Array[] = [];
    let fileSize = 0;

    file.ondata = (error, chunk, final) => {
      if (error) {
        failure = error;
        file.terminate();
        return;
      }

      fileSize += chunk.byteLength;
      totalUncompressedBytes += chunk.byteLength;
      if (fileSize > MAX_ENTRY_BYTES || totalUncompressedBytes > MAX_UNCOMPRESSED_BYTES) {
        failure = new ProjectPackageError('El contenido descomprimido supera el tamaño permitido.');
        file.terminate();
        return;
      }

      chunks.push(chunk.slice());
      if (final) entries.set(name, concatChunks(chunks, fileSize));
    };

    try {
      file.start();
    } catch (error) {
      failure =
        error instanceof Error
          ? error
          : new ProjectPackageError(`No se pudo leer la entrada "${name}".`);
    }
  });

  unzip.register(UnzipPassThrough);
  unzip.register(UnzipInflate);

  try {
    unzip.push(bytes, true);
  } catch (error) {
    throw new ProjectPackageError(
      error instanceof Error ? `ZIP inválido: ${error.message}` : 'No se pudo leer el archivo ZIP.',
    );
  }

  if (failure) {
    throw new ProjectPackageError(`No se pudo leer el paquete: ${failure.message}`);
  }
  if (order.length !== expectedEntryCount || entries.size !== expectedEntryCount) {
    throw new ProjectPackageError('El ZIP está incompleto o contiene entradas truncadas.');
  }

  return { entries, order, compression };
}

function parseJson(bytes: Uint8Array, label: string): unknown {
  try {
    return JSON.parse(decoder.decode(bytes));
  } catch {
    throw new ProjectPackageError(`El archivo "${label}" no contiene JSON UTF-8 válido.`);
  }
}

export async function createProjectPackage(
  project: ProjectInput,
  notes: string,
  createdAt: string,
  modifiedAt = new Date().toISOString(),
): Promise<Uint8Array> {
  if (!isProjectInput(project)) {
    throw new ProjectPackageError('No se puede guardar: las entradas del proyecto no son válidas.');
  }
  const normalized = normalizeProjectInput(project);
  if (stableStringify(normalized.project) !== stableStringify(project)) {
    throw new ProjectPackageError('No se puede guardar: hay entradas del proyecto fuera de rango.');
  }
  if (!isIsoDate(createdAt) || !isIsoDate(modifiedAt)) {
    throw new ProjectPackageError('Las fechas de metadatos del proyecto no son válidas.');
  }

  const notesBytes = encoder.encode(notes);
  if (notesBytes.byteLength > MAX_NOTES_BYTES) {
    throw new ProjectPackageError('Las notas superan el tamaño máximo de 512 KiB.');
  }

  const projectBytes = encoder.encode(
    `${JSON.stringify({ schemaVersion: PROJECT_SCHEMA_VERSION, project }, null, 2)}\n`,
  );
  const mimetypeBytes = encoder.encode(PROJECT_MIME_TYPE);
  const fileManifest: ManifestFile[] = [
    { path: 'mimetype', sizeBytes: mimetypeBytes.byteLength, sha256: await sha256(mimetypeBytes) },
    { path: 'project.json', sizeBytes: projectBytes.byteLength, sha256: await sha256(projectBytes) },
  ];

  if (notes.length > 0) {
    fileManifest.push({
      path: 'notes.md',
      sizeBytes: notesBytes.byteLength,
      sha256: await sha256(notesBytes),
    });
  }

  const manifest: ProjectManifest = {
    format: 'cocomo-project',
    formatVersion: PACKAGE_FORMAT_VERSION,
    applicationId: APPLICATION_ID,
    modelId: MODEL_ID,
    modelRevision: MODEL_REVISION,
    createdAt,
    modifiedAt,
    files: fileManifest,
  };
  const manifestBytes = encoder.encode(`${JSON.stringify(manifest, null, 2)}\n`);

  const archive: Zippable = {
    mimetype: [mimetypeBytes, { level: 0 }],
    'manifest.json': [manifestBytes, { level: 6 }],
    'project.json': [projectBytes, { level: 6 }],
  };
  if (notes.length > 0) archive['notes.md'] = [notesBytes, { level: 6 }];

  const bytes = zipSync(archive);
  if (bytes.byteLength > MAX_PROJECT_ARCHIVE_BYTES) {
    throw new ProjectPackageError('El paquete supera el tamaño máximo de 5 MiB.');
  }

  return bytes;
}

export async function readProjectPackage(bytes: Uint8Array): Promise<ProjectPackageContents> {
  const { entries, order, compression } = unzipEntries(bytes);
  if (order[0] !== 'mimetype' || compression.get('mimetype') !== 0) {
    throw new ProjectPackageError('La entrada "mimetype" debe ser la primera y no estar comprimida.');
  }

  const mimetypeBytes = entries.get('mimetype');
  const manifestBytes = entries.get('manifest.json');
  const projectBytes = entries.get('project.json');
  const notesBytes = entries.get('notes.md');
  if (!mimetypeBytes || !manifestBytes || !projectBytes) {
    throw new ProjectPackageError('El paquete debe incluir mimetype, manifest.json y project.json.');
  }
  if (decoder.decode(mimetypeBytes) !== PROJECT_MIME_TYPE) {
    throw new ProjectPackageError('El tipo MIME del paquete no corresponde a un proyecto COCOMO.');
  }

  const manifestValue = parseJson(manifestBytes, 'manifest.json');
  if (!isRecord(manifestValue) || !hasExactKeys(manifestValue, MANIFEST_KEYS)) {
    throw new ProjectPackageError('El manifiesto no tiene el formato esperado.');
  }
  if (manifestValue.format !== 'cocomo-project') {
    throw new ProjectPackageError('El manifiesto no identifica un paquete de proyecto COCOMO.');
  }
  if (manifestValue.formatVersion !== PACKAGE_FORMAT_VERSION) {
    throw new ProjectPackageError(
      `Versión de paquete no compatible: ${String(manifestValue.formatVersion)}.`,
    );
  }
  if (manifestValue.applicationId !== APPLICATION_ID) {
    throw new ProjectPackageError('El paquete fue creado por una aplicación no compatible.');
  }
  if (manifestValue.modelId !== MODEL_ID || manifestValue.modelRevision !== MODEL_REVISION) {
    throw new ProjectPackageError('La revisión del modelo de cálculo no es compatible.');
  }
  if (!isIsoDate(manifestValue.createdAt) || !isIsoDate(manifestValue.modifiedAt)) {
    throw new ProjectPackageError('El manifiesto contiene fechas inválidas.');
  }
  if (!Array.isArray(manifestValue.files)) {
    throw new ProjectPackageError('El manifiesto no contiene la lista de integridad.');
  }

  const expectedFiles = notesBytes
    ? ['mimetype', 'project.json', 'notes.md']
    : ['mimetype', 'project.json'];
  if (manifestValue.files.length !== expectedFiles.length) {
    throw new ProjectPackageError('La lista de archivos del manifiesto no coincide con el paquete.');
  }

  for (let index = 0; index < manifestValue.files.length; index += 1) {
    const item = manifestValue.files[index];
    if (
      !isRecord(item) ||
      !hasExactKeys(item, ['path', 'sizeBytes', 'sha256']) ||
      item.path !== expectedFiles[index] ||
      !isFiniteNumber(item.sizeBytes) ||
      typeof item.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(item.sha256)
    ) {
      throw new ProjectPackageError('El manifiesto contiene una entrada de integridad inválida.');
    }

    const content = entries.get(item.path);
    if (!content || content.byteLength !== item.sizeBytes || (await sha256(content)) !== item.sha256) {
      throw new ProjectPackageError(`La integridad de "${item.path}" no coincide con el manifiesto.`);
    }
  }

  const projectDocument = parseJson(projectBytes, 'project.json');
  if (
    !isRecord(projectDocument) ||
    !hasExactKeys(projectDocument, ['schemaVersion', 'project']) ||
    projectDocument.schemaVersion !== PROJECT_SCHEMA_VERSION ||
    !isProjectInput(projectDocument.project)
  ) {
    throw new ProjectPackageError('project.json tiene un esquema o unas entradas no compatibles.');
  }

  const normalized = normalizeProjectInput(projectDocument.project);
  if (stableStringify(normalized.project) !== stableStringify(projectDocument.project)) {
    throw new ProjectPackageError(
      'project.json contiene valores fuera de rango; no se modificó el proyecto abierto.',
    );
  }

  let notes = '';
  if (notesBytes) {
    if (notesBytes.byteLength > MAX_NOTES_BYTES) {
      throw new ProjectPackageError('Las notas superan el tamaño máximo de 512 KiB.');
    }
    try {
      notes = decoder.decode(notesBytes);
    } catch {
      throw new ProjectPackageError('notes.md no contiene texto UTF-8 válido.');
    }
  }

  return {
    project: normalized.project,
    notes,
    createdAt: manifestValue.createdAt,
    modifiedAt: manifestValue.modifiedAt,
    warnings: normalized.warnings.map((warning) => warning.message),
  };
}
