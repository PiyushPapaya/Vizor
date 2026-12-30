import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import {
  decodeText, detectDelimiter, ImportError, interpret, parseNumber, readExcel, readFile, readJSON, readText,
} from '../table-import';

const read = (text: string, locale = 'en') => interpret(readText(text, 'test'), {}, locale);

describe('delimiter', () => {
  it.each([
    ['Monat;Umsatz\nJan;1,5\nFeb;2,5', ';'],
    ['Month,Sales\nJan,1.5\nFeb,2.5', ','],
    ['Month\tSales\nJan\t1,5\nFeb\t2,5', '\t'],
    ['a|b\nx|1\ny|2', '|'],
    ['"Name; full",Value\n"A; B",1\n"C; D",2', ','],
  ])('finds the delimiter of %j', (text, delimiter) => {
    expect(detectDelimiter(text)).toBe(delimiter);
  });

  it('follows the sep= line that Excel writes', () => {
    expect(read('sep=;\nA;B\nx;1').data.datasets[0].values).toEqual([1]);
  });
});

describe('numbers', () => {
  it.each([
    ['1.234,56', ',', 1234.56],
    ['1,234.56', '.', 1234.56],
    ['1.234.567', ',', 1234567],
    ["1'234.50", '.', 1234.5],
    ['1 234,5', ',', 1234.5],
    ['1\u00a0234,5 €', ',', 1234.5],
    ['$1,200', '.', 1200],
    ['-$5', '.', -5],
    ['12,5 %', ',', 12.5],
    ['(300)', '.', -300],
    ['−4', '.', -4],
    ['1.5e3', '.', 1500],
    ['0', '.', 0],
    ['12.05.2024', ',', null],
    ['12 kg', '.', null],
    ['', '.', null],
    ['n/a', '.', null],
    ['-', ',', null],
  ] as const)('reads %j with decimal %j as %j', (cell, decimal, expected) => {
    expect(parseNumber(cell, decimal)).toBe(expected);
  });

  it('reads a German export', () => {
    const { data, options } = read('Monat;Umsatz;Kosten\nJan;1.234,50;800\nFeb;2.000,00;950,5');
    expect(options.decimal).toBe(',');
    expect(data.datasets.map(d => d.values)).toEqual([[1234.5, 2000], [800, 950.5]]);
  });

  it('flags values that can be read both ways and follows the language', () => {
    const text = 'Stadt\tEinwohner\nA\t1.234\nB\t5.678';
    expect(read(text, 'de').data.datasets[0].values).toEqual([1234, 5678]);
    expect(read(text, 'en').data.datasets[0].values).toEqual([1.234, 5.678]);
    expect(read(text, 'de').report.ambiguousDecimal).toBe(true);
  });

  it('reads thousands in comma-separated files the English way in any language', () => {
    expect(read('Region,Revenue\nNorth,"$1,200"\nSouth,"$3,400"', 'de').data.datasets[0].values).toEqual([1200, 3400]);
  });
});

describe('table structure', () => {
  it('keeps short rows and reports gaps and unreadable cells', () => {
    const { data, report } = read('M,A,B\nJan,1,2\nFeb,3\nMar,,4\nApr,oops,6\nMay,7,8');
    expect(data.labels).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May']);
    expect(data.datasets[0].values).toEqual([1, 3, null, null, 7]);
    expect(data.datasets[1].values).toEqual([2, null, 4, 6, 8]);
    expect(report.missing).toBe(2);
    expect(report.unreadable).toEqual([{ row: 4, column: 'A', content: 'oops' }]);
  });

  it('finds the label column when it is not the first', () => {
    const { data, options } = read('Value,City,Share\n10,Berlin,1\n20,Hamburg,2');
    expect(options.labelColumn).toBe(1);
    expect(data.labels).toEqual(['Berlin', 'Hamburg']);
    expect(data.datasets.map(d => d.name)).toEqual(['Value', 'Share']);
  });

  it('lists further text columns instead of charting them as zeros', () => {
    const { data, report } = read('City,Country,Pop\nBerlin,DE,3\nWien,AT,2');
    expect(data.datasets.map(d => d.name)).toEqual(['Pop']);
    expect(report.textColumns).toEqual(['Country']);
  });

  it('accepts tables without a header row', () => {
    const { data, options } = read('Jan,10\nFeb,20');
    expect(options.hasHeader).toBe(false);
    expect(data.labels).toEqual(['Jan', 'Feb']);
    expect(data.datasets[0].values).toEqual([10, 20]);
  });

  it('treats years in the first row as column names', () => {
    const { data } = read('Land;2022;2023\nDE;83,2;84,4\nAT;9,0;9,1');
    expect(data.datasets.map(d => d.name)).toEqual(['2022', '2023']);
  });

  it('uses the first of several number columns as label, and numbers a single one', () => {
    expect(read('Year,Sales\n2022,10\n2023,20').data.labels).toEqual(['2022', '2023']);
    expect(read('Sales\n10\n20').data.labels).toEqual(['1', '2']);
  });

  it('skips a title above the table', () => {
    const { data, report } = read('Report 2024;\n;\nMonat;Umsatz\nJan;5\nFeb;6');
    expect(report.skippedRows).toBe(1);
    expect(data.datasets[0]).toMatchObject({ name: 'Umsatz', values: [5, 6] });
  });

  it('makes duplicate column names unique', () => {
    expect(read('M,A,A\nx,1,2\ny,3,4').data.datasets.map(d => d.name)).toEqual(['A', 'A (2)']);
  });

  it('can be re-read with other settings', () => {
    const source = readText('A,B\n1,2\n3,4', 'x');
    expect(interpret(source, { labelColumn: -1 }).data.datasets).toHaveLength(2);
    expect(interpret(source, { hasHeader: false, labelColumn: 0 }).options.hasHeader).toBe(false);
  });

  it('names the problem when there is nothing to chart', () => {
    expect(() => read('a,b\nx,y')).toThrow(ImportError);
    expect(() => read('a,b\nx,y')).toThrow('noNumbers');
    expect(() => read('  \n ')).toThrow('empty');
  });
});

describe('files', () => {
  it('decodes Windows-1252 CSV files', () => {
    expect(decodeText(new Uint8Array([0x4d, 0xe4, 0x72, 0x7a]).buffer)).toBe('März');
  });

  it('reads JSON lists with missing keys and wrapped lists', () => {
    const { data } = interpret(readJSON('{"rows":[{"m":"Jan","a":1},{"m":"Feb","b":2}]}', 'x'));
    expect(data.datasets.map(d => d.values)).toEqual([[1, null], [null, 2]]);
    expect(() => readJSON('{oops', 'x')).toThrow('badJson');
  });

  it('reads numbers, dates and several sheets from Excel', async () => {
    document.documentElement.lang = 'de';
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([['Datum', 'Wert'], [45292, 1.5], [45323, null], [45352, 0]]);
    ['A2', 'A3', 'A4'].forEach(a => { ws[a].z = 'dd.mm.yyyy'; });
    XLSX.utils.book_append_sheet(wb, ws, 'Eins');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['a', 'b'], ['x', 1]]), 'Zwei');
    const source = await readExcel(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), 'x.xlsx');
    expect(source.sheets?.map(s => s.name)).toEqual(['Eins', 'Zwei']);
    const { data } = interpret(source);
    expect(data.labels).toEqual(['01.01.2024', '01.02.2024', '01.03.2024']);
    expect(data.datasets[0].values).toEqual([1.5, null, 0]);
  });

  it('ignores an oversized declared range and refuses oversized tables', async () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([['a', 'b'], ['x', 1]]);
    ws['!ref'] = 'A1:XFD20';
    XLSX.utils.book_append_sheet(wb, ws, 'S');
    const oversized = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    expect((await readExcel(oversized, 'x.xlsx')).rows).toEqual([['a', 'b'], ['x', 1]]);

    const list = Array.from({ length: 1500 }, (_, i) => ({ [`k${i}`]: i }));
    expect(() => readJSON(JSON.stringify(list), 'x')).toThrow('tooLarge');
  });

  it('rejects unknown file types', async () => {
    await expect(readFile(new File(['x'], 'a.pdf'))).rejects.toThrow('unsupported');
  });
});
