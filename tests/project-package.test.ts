import { unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../src/lib/engine';
import { createProjectPackage, readProjectPackage } from '../src/lib/project-package';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const CREATED_AT = '2026-01-10T12:00:00.000Z';

describe('paquetes de proyecto .cocomo', () => {
  it('guarda y recupera las entradas, notas y metadatos con el MIME sin comprimir al inicio', async () => {
    const project = createDefaultProject();
    project.name = 'Proyecto de prueba';
    project.newKsloc = 24.5;
    const bytes = await createProjectPackage(project, '# Supuestos\nNotas del estimador.', CREATED_AT);

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const fileNameLength = view.getUint16(26, true);
    const firstEntryName = decoder.decode(bytes.subarray(30, 30 + fileNameLength));
    const firstEntryCompression = view.getUint16(8, true);
    const contents = await readProjectPackage(bytes);

    expect(firstEntryName).toBe('mimetype');
    expect(firstEntryCompression).toBe(0);
    expect(contents.project).toEqual(project);
    expect(contents.notes).toBe('# Supuestos\nNotas del estimador.');
    expect(contents.createdAt).toBe(CREATED_AT);
    expect(contents.warnings).toEqual([]);
  });

  it('rechaza una modificación que ya no coincide con los checksums del manifiesto', async () => {
    const bytes = await createProjectPackage(createDefaultProject(), '', CREATED_AT);
    const files = unzipSync(bytes);
    const projectDocument = JSON.parse(decoder.decode(files['project.json']!));
    projectDocument.project.name = 'Cambio no autorizado';

    const tampered = zipSync({
      mimetype: [files.mimetype!, { level: 0 }],
      'manifest.json': [files['manifest.json']!, { level: 6 }],
      'project.json': [encoder.encode(JSON.stringify(projectDocument)), { level: 6 }],
    });

    await expect(readProjectPackage(tampered)).rejects.toThrow(/integridad/i);
  });

  it('rechaza una versión de formato no compatible', async () => {
    const bytes = await createProjectPackage(createDefaultProject(), '', CREATED_AT);
    const files = unzipSync(bytes);
    const manifest = JSON.parse(decoder.decode(files['manifest.json']!));
    manifest.formatVersion = 999;

    const incompatible = zipSync({
      mimetype: [files.mimetype!, { level: 0 }],
      'manifest.json': [encoder.encode(JSON.stringify(manifest)), { level: 6 }],
      'project.json': [files['project.json']!, { level: 6 }],
    });

    await expect(readProjectPackage(incompatible)).rejects.toThrow(/versión de paquete/i);
  });

  it('no acepta una entrada MIME con contenido incorrecto', async () => {
    const bytes = await createProjectPackage(createDefaultProject(), '', CREATED_AT);
    const files = unzipSync(bytes);
    const invalidMime = zipSync({
      mimetype: [encoder.encode('application/zip'), { level: 0 }],
      'manifest.json': [files['manifest.json']!, { level: 6 }],
      'project.json': [files['project.json']!, { level: 6 }],
    });

    await expect(readProjectPackage(invalidMime)).rejects.toThrow(/tipo MIME/i);
  });
});
