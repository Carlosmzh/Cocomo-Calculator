export interface LanguageOption {
  name: string;
  ratio: number;
}

/** Factores de conversión SLOC/UFP (backfiring) de la especificación. */
export const LANGUAGE_RATIOS: LanguageOption[] = [
  { name: 'Ada 83', ratio: 71 },
  { name: 'Ada 95', ratio: 49 },
  { name: 'Assembly - Basic', ratio: 320 },
  { name: 'Assembly - Macro', ratio: 213 },
  { name: 'C', ratio: 128 },
  { name: 'C++', ratio: 55 },
  { name: 'COBOL (ANSI 85)', ratio: 91 },
  { name: 'Database Default', ratio: 40 },
  { name: 'Fourth Generation (4GL)', ratio: 20 },
  { name: 'HTML 3.0', ratio: 15 },
  { name: 'Java', ratio: 53 },
  { name: 'JavaScript / Shell', ratio: 107 },
  { name: 'Pascal', ratio: 91 },
  { name: 'Perl', ratio: 27 },
  { name: 'PowerBuilder', ratio: 16 },
  { name: 'SQL / Query Default', ratio: 13 },
  { name: 'Visual Basic 5.0 / 6.0', ratio: 29 },
  { name: 'Visual C++', ratio: 34 },
];
