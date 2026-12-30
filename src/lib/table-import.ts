import { ChartData, CHART_COLORS } from '@/types/chart';

/**
 * Turns pasted text, CSV, Excel and JSON tables into chart data.
 *
 * Reading (text -> rows) and interpreting (rows -> chart) are separate steps, so
 * the import preview can re-interpret the same table with other settings.
 * A cell that cannot be read as a number becomes `null` (a gap), never 0.
 */

export type Cell = string | number | null;
export type Delimiter = ',' | ';' | '\t' | '|';
export type DecimalMark = ',' | '.';

export interface ImportSource {
  name: string;
  rows: Cell[][];
  /** Raw text, kept so that the delimiter can still be changed. */
  text?: string;
  delimiter?: Delimiter;
  /** Excel only: all sheets that contain something. */
  sheets?: { name: string; rows: Cell[][] }[];
}

export interface ImportOptions {
  decimal: DecimalMark;
  hasHeader: boolean;
  /** Index of the label column, -1 to number the rows. */
  labelColumn: number;
}

export interface ImportReport {
  /** Cells that were empty or marked as missing. */
  missing: number;
  /** Cells with content that is not a number, as "column: content". */
  unreadable: { row: number; column: string; content: string }[];
  /** Columns left out because they hold text. */
  textColumns: string[];
  /** Title or note rows above the table. */
  skippedRows: number;
  /** "1.234" style values that could be read both ways. */
  ambiguousDecimal: boolean;
}

export interface ImportResult {
  data: ChartData;
  options: ImportOptions;
  /** Every column of the table, for the label column picker. */
  columns: string[];
  report: ImportReport;
}

export type ImportErrorCode = 'empty' | 'noNumbers' | 'badJson' | 'unsupported' | 'tooLarge';

export class ImportError extends Error {
  constructor(public code: ImportErrorCode) {
    super(code);
    this.name = 'ImportError';
  }
}

export const generateId = () => Math.random().toString(36).substring(2, 9);

/** Far beyond any chart; keeps a broken or hostile file from freezing the tab. */
export const MAX_CELLS = 1_000_000;

const checkSize = (rows: number, columns: number) => {
  if (rows * columns > MAX_CELLS) throw new ImportError('tooLarge');
};

const DELIMITERS: Delimiter[] = ['\t', ';', '|', ','];
const MISSING = /^(|-+|–|—|\.+|n\/?a|n\.a\.|k\.? ?a\.?|null|nan|#n\/a|#nv|#null!)$/i;

// RFC 4180: quoted fields may contain delimiters, line breaks and "" escapes.
export const splitTable = (content: string, delimiter: Delimiter): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (inQuotes) {
      if (char === '"' && content[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.trim() === '') {
      field = '';
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && content[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      field = '';
      row = [];
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ''));
};

/** The delimiter that splits the most rows into the same number (>= 2) of columns. */
export const detectDelimiter = (content: string): Delimiter => {
  const sample = content.slice(0, 20000);
  let best: Delimiter = ',';
  let bestScore = 0;
  for (const delimiter of DELIMITERS) {
    const widths = splitTable(sample, delimiter).slice(0, 50).map(r => r.length);
    const counts = new Map<number, number>();
    widths.filter(w => w > 1).forEach(w => counts.set(w, (counts.get(w) ?? 0) + 1));
    const score = Math.max(0, ...counts.values()) / (widths.length || 1);
    if (score > bestScore) {
      bestScore = score;
      best = delimiter;
    }
  }
  return best;
};

const isMissing = (cell: Cell | undefined) =>
  cell === null || cell === undefined || (typeof cell === 'string' && MISSING.test(cell.trim()));

/** Removes currency, percent, spaces and accounting brackets; keeps the separators. */
const bareNumber = (cell: string): string => {
  let s = cell.replace(/[\s\u00a0\u202f\u2009]/g, '').replace(/[\u2212\u2013]/g, '-');
  s = s.replace(/^(-?)(?:€|\$|£|¥|₹|EUR|USD|GBP|CHF|Fr\.)(-?)/i, '$1$2');
  s = s.replace(/(?:€|\$|£|¥|₹|EUR|USD|GBP|CHF|Fr\.|kr|zł|%|‰)$/i, '');
  if (/^\(.+\)$/.test(s)) s = `-${s.slice(1, -1)}`;
  return s.replace(/^\+/, '').replace(/(\d)['’](?=\d{3})/g, '$1').replace(/,(-|–|—)$/, '');
};

export const parseNumber = (cell: Cell | undefined, decimal: DecimalMark): number | null => {
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : null;
  if (isMissing(cell)) return null;
  const s = bareNumber(cell as string);
  const d = decimal === ',' ? ',' : '\\.';
  const t = decimal === ',' ? '\\.' : ',';
  const valid = new RegExp(`^-?(?:\\d{1,3}(?:${t}\\d{3})+|\\d+)?(?:${d}\\d+)?(?:e[+-]?\\d+)?$`, 'i');
  if (!/\d/.test(s) || !valid.test(s)) return null;
  const n = Number(s.split(decimal === ',' ? '.' : ',').join('').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Looks at the separators actually used. Only "1.234" / "1,234" stay ambiguous. */
export const detectDecimal = (
  rows: Cell[][],
  fallback: DecimalMark
): { decimal: DecimalMark; ambiguous: boolean } => {
  let comma = 0;
  let point = 0;
  let ambiguous = false;
  for (const cell of rows.flat()) {
    if (typeof cell !== 'string' || isMissing(cell)) continue;
    const s = bareNumber(cell);
    if (!/^-?[\d.,]*\d$/.test(s)) continue;
    const c = s.split(',').length - 1;
    const p = s.split('.').length - 1;
    if (c + p === 0) continue;
    if (c > 0 && p > 0) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) comma++;
      else point++;
    } else if (c + p > 1) {
      // Repeated separator: thousands, unless it is a date or a version number.
      if (/^-?\d{1,3}(?:[.,]\d{3})+$/.test(s)) {
        if (c > 0) point++;
        else comma++;
      }
    } else if (/^-?[1-9]\d{0,2}[.,]\d{3}$/.test(s)) {
      ambiguous = true;
    } else if (c > 0) comma++;
    else point++;
  }
  if (comma === point) return { decimal: fallback, ambiguous };
  return { decimal: comma > point ? ',' : '.', ambiguous: false };
};

const isYear = (cell: Cell | undefined) => /^(19|20)\d{2}$/.test(String(cell ?? '').trim());

const detectHeader = (rows: Cell[][], decimal: DecimalMark): boolean => {
  if (rows.length < 2) return false;
  const numeric = rows[0].filter(c => parseNumber(c, decimal) !== null);
  if (numeric.length === 0) return true;
  // "Country;2022;2023": years as column names above ordinary numbers.
  return (
    numeric.every(isYear) &&
    parseNumber(rows[0][0], decimal) === null &&
    !rows[1].slice(1).filter(c => !isMissing(c)).every(isYear)
  );
};

const mostlyNumeric = (cells: Cell[], decimal: DecimalMark): boolean => {
  const filled = cells.filter(c => !isMissing(c));
  return filled.length > 0 && filled.filter(c => parseNumber(c, decimal) !== null).length * 2 > filled.length;
};

export const interpret = (
  source: ImportSource,
  overrides: Partial<ImportOptions> = {},
  locale = 'en',
  columnName: (n: number) => string = n => `Column ${n}`
): ImportResult => {
  let rows = source.rows.filter(r => r.some(c => !isMissing(c)));
  const width = rows.reduce((max, r) => Math.max(max, r.length), 0);
  checkSize(rows.length, width);

  // Titles above the table: only the first cell of the row is filled.
  let skippedRows = 0;
  if (width > 1) {
    while (rows.length > 2 && rows[0].every((c, i) => isMissing(c) === i > 0)) {
      rows = rows.slice(1);
      skippedRows++;
    }
  }
  if (rows.length === 0) throw new ImportError('empty');

  // Files split by semicolons come from locales with a decimal comma, files split by commas do not.
  const fallback: DecimalMark = source.delimiter === ';' || (source.delimiter !== ',' && locale.startsWith('de')) ? ',' : '.';
  const detected = detectDecimal(rows, fallback);
  const decimal = overrides.decimal ?? detected.decimal;
  const hasHeader = overrides.hasHeader ?? detectHeader(rows, decimal);

  const body = hasHeader ? rows.slice(1) : rows;
  if (body.length === 0) throw new ImportError('empty');
  const columns = Array.from({ length: width }, (_, i) => {
    const header = hasHeader ? String(rows[0][i] ?? '').trim() : '';
    return header || columnName(i + 1);
  });
  const cellsOf = (i: number) => body.map(r => r[i] ?? null);
  const numeric = columns.map((_, i) => mostlyNumeric(cellsOf(i), decimal));

  let labelColumn = overrides.labelColumn;
  if (labelColumn === undefined) {
    const firstText = numeric.findIndex((n, i) => !n && cellsOf(i).some(c => !isMissing(c)));
    labelColumn = firstText >= 0 ? firstText : numeric.filter(Boolean).length > 1 ? 0 : -1;
  }

  const report: ImportReport = {
    missing: 0,
    unreadable: [],
    textColumns: [],
    skippedRows,
    ambiguousDecimal: overrides.decimal === undefined && detected.ambiguous,
  };
  const usedNames = new Set<string>();
  const datasets: ChartData['datasets'] = [];

  columns.forEach((column, i) => {
    if (i === labelColumn) return;
    const cells = cellsOf(i);
    if (cells.every(isMissing)) return;
    if (!numeric[i]) {
      report.textColumns.push(column);
      return;
    }
    // Series are addressed by name inside the chart, so names have to be unique.
    let name = column;
    for (let n = 2; usedNames.has(name); n++) name = `${column} (${n})`;
    usedNames.add(name);
    datasets.push({
      id: generateId(),
      name,
      color: CHART_COLORS[datasets.length % CHART_COLORS.length],
      visible: true,
      values: cells.map((cell, row) => {
        const value = parseNumber(cell, decimal);
        if (value === null) {
          if (isMissing(cell)) report.missing++;
          else report.unreadable.push({ row: row + 1, column, content: String(cell) });
        }
        return value;
      }),
    });
  });
  if (datasets.length === 0) throw new ImportError('noNumbers');

  return {
    data: {
      labels: body.map((r, i) =>
        labelColumn === -1 ? String(i + 1) : String(r[labelColumn as number] ?? '').trim()
      ),
      datasets,
    },
    options: { decimal, hasHeader, labelColumn },
    columns,
    report,
  };
};

export const readText = (content: string, name: string, delimiter?: Delimiter): ImportSource => {
  let text = content.replace(/^\ufeff/, '');
  const hint = /^sep=(.)\r?\n/i.exec(text);
  if (hint) text = text.slice(hint[0].length);
  const used =
    delimiter ?? (hint && DELIMITERS.includes(hint[1] as Delimiter) ? (hint[1] as Delimiter) : detectDelimiter(text));
  const rows = splitTable(text, used);
  if (rows.length === 0) throw new ImportError('empty');
  return { name, text, delimiter: used, rows };
};

const toCell = (value: unknown): Cell =>
  value === null || value === undefined
    ? null
    : typeof value === 'number'
      ? value
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value);

// Any shape a file may hold; every access below is checked or converted.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

export const readJSON = (content: string, name: string): ImportSource => {
  let parsed: Json;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new ImportError('badJson');
  }
  // Files written by Vizor itself wrap the chart in { data, config }.
  const chart = parsed?.labels ? parsed : parsed?.data?.labels ? parsed.data : null;
  if (Array.isArray(chart?.labels) && Array.isArray(chart?.datasets)) {
    const rows: Cell[][] = [
      ['', ...chart.datasets.map((ds: Json, i: number) => ds.name || ds.label || `Dataset ${i + 1}`)],
      ...chart.labels.map((label: unknown, r: number) => [
        toCell(label),
        ...chart.datasets.map((ds: Json) => toCell((ds.values ?? ds.data ?? [])[r])),
      ]),
    ];
    return { name, rows };
  }
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object'
      ? Object.values(parsed).find(Array.isArray)
      : null;
  if (!Array.isArray(list) || list.length === 0) throw new ImportError('badJson');
  if (Array.isArray(list[0])) return { name, rows: list.map((r: unknown[]) => r.map(toCell)) };
  if (typeof list[0] !== 'object' || list[0] === null) return { name, rows: list.map(v => [toCell(v)]) };
  const keySet = new Set<string>();
  for (const item of list) {
    for (const key of Object.keys(item ?? {})) keySet.add(key);
    checkSize(list.length, keySet.size);
  }
  const keys = [...keySet];
  return { name, rows: [keys, ...list.map((item: Json) => keys.map(k => toCell(item?.[k])))] };
};

// Excel's standard date format has no text of its own (it follows the reader's
// locale), and SheetJS cannot render unescaped "dd.mm.yyyy" formats.
const dateCell = (cell: { w?: string; z?: string | number }, d: { y: number; m: number; d: number }): string =>
  cell.w && cell.z !== 'm/d/yy'
    ? cell.w
    : new Date(d.y, d.m - 1, d.d).toLocaleDateString(document.documentElement.lang || undefined, {
        day: '2-digit', month: '2-digit', year: 'numeric',
      });

export const readExcel = async (buffer: ArrayBuffer, name: string): Promise<ImportSource> => {
  // SheetJS is large, so it is only loaded when an Excel file is opened.
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(buffer, { type: 'array', cellNF: true });
  const sheets = workbook.SheetNames.map(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    const rows: Cell[][] = [];
    // The declared range can span a million empty rows, so use the filled cells.
    const filled = Object.keys(sheet ?? {}).filter(a => a[0] !== '!' && sheet[a].t !== 'z').map(XLSX.utils.decode_cell);
    if (filled.length > 0) {
      const range = filled.reduce(
        (acc, a) => ({
          s: { r: Math.min(acc.s.r, a.r), c: Math.min(acc.s.c, a.c) },
          e: { r: Math.max(acc.e.r, a.r), c: Math.max(acc.e.c, a.c) },
        }),
        { s: filled[0], e: filled[0] }
      );
      checkSize(range.e.r - range.s.r + 1, range.e.c - range.s.c + 1);
      for (let r = range.s.r; r <= range.e.r; r++) {
        const row: Cell[] = [];
        for (let c = range.s.c; c <= range.e.c; c++) {
          const cell = sheet[XLSX.utils.encode_cell({ r, c })];
          if (!cell || cell.t === 'e' || cell.t === 'z') row.push(null);
          else if (cell.t !== 'n') row.push(String(cell.w ?? cell.v ?? '').trim());
          else if (cell.z && XLSX.SSF.is_date(String(cell.z))) row.push(dateCell(cell, XLSX.SSF.parse_date_code(cell.v as number)));
          else row.push(cell.v as number);
        }
        rows.push(row);
      }
    }
    return { name: sheetName, rows: rows.filter(r => r.some(c => !isMissing(c))) };
  }).filter(s => s.rows.length > 0);
  if (sheets.length === 0) throw new ImportError('empty');
  return { name, rows: sheets[0].rows, sheets };
};

/** Excel on Windows still writes "CSV" in Windows-1252 or UTF-16. */
export const decodeText = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
};

export const MAX_FILE_MB = 10;

export const readFile = async (file: File): Promise<ImportSource> => {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new ImportError('tooLarge');
  const buffer = await new Response(file).arrayBuffer();
  switch (file.name.split('.').pop()?.toLowerCase()) {
    case 'csv':
    case 'tsv':
    case 'txt':
      return readText(decodeText(buffer), file.name);
    case 'json':
      return readJSON(decodeText(buffer), file.name);
    case 'xlsx':
    case 'xls':
    case 'ods':
      return readExcel(buffer, file.name);
    default:
      throw new ImportError('unsupported');
  }
};
