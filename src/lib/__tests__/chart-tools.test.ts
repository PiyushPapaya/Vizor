import { describe, it, expect } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { ChartData, DEFAULT_CHART_CONFIG } from '@/types/chart';
import { suggestChartType } from '../chart-suggest';
import { formatValue } from '../format';
import { colorAt, seriesColor, textOn, toHex } from '../palette';
import { parseProjectFile } from '../project-storage';
import { createShareUrl, readShareUrl } from '../share';
import { carryOver, countGaps, fillGaps, mergeDuplicates, sortRows, transpose, withoutEmptyRows } from '../data-tools';

const table = (labels: string[], ...series: (number | null)[][]): ChartData => ({
  labels,
  datasets: series.map((values, i) => ({ id: `s${i}`, name: `S${i}`, color: '', visible: true, values })),
});

describe('chart suggestion', () => {
  it.each([
    [table(['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun'], [1, 2, 3, 4, 5, 6]), 'line'],
    [table(['2022', '2023', '2024'], [1, 2, 3]), 'bar'],
    [table(['A', 'B', 'C'], [50, 30, 20]), 'donut'],
    [table(['A', 'B', 'C'], [5, 3, 2]), 'bar'],
    [table(['Sehr zufrieden mit allem', 'Unzufrieden'], [5, 3], [1, 2]), 'barHorizontal'],
  ])('%#', (data, type) => expect(suggestChartType(data)).toBe(type));
});

describe('formatting', () => {
  it.each([
    [1234.5, {}, 'de', '1.234,5'],
    [1234.5, {}, 'en', '1,234.5'],
    [-1234, { axisFormat: 'currency', axisCurrency: '€' }, 'de', '-1.234\u00a0€'],
    [1234, { axisFormat: 'currency', axisCurrency: '$' }, 'en', '$1,234'],
    [0.5, { axisDecimals: 2 }, 'de', '0,50'],
  ] as const)('%d as %j in %s', (value, config, locale, expected) => {
    expect(formatValue(value, config as never, locale)).toBe(expected);
  });
});

describe('colours', () => {
  it('converts, contrasts and never repeats a colour', () => {
    expect(toHex('hsl(0, 100%, 50%)')).toBe('#ff0000');
    expect(textOn('#FFE066')).toBe('#0B1D23');
    expect(textOn('#1D3557')).toBe('#FFFFFF');
    const palette = ['#1487C8', '#E8710A', '#6B5BD2'];
    expect(new Set(Array.from({ length: 12 }, (_, i) => colorAt(palette, i))).size).toBe(12);
  });

  it('keeps the colour of a series when another one is hidden', () => {
    const data = table(['a'], [1], [2]);
    const before = seriesColor(data, DEFAULT_CHART_CONFIG, data.datasets[1]);
    data.datasets[0].visible = false;
    expect(seriesColor(data, DEFAULT_CHART_CONFIG, data.datasets[1])).toBe(before);
  });
});

describe('share link', () => {
  const data = table(['März', '日本'], [1.5, null], [3, 4]);
  data.datasets[1].customColor = '#AA0000';
  const hashOf = (value: unknown) => `#c=${compressToEncodedURIComponent(JSON.stringify(value))}`;

  it('brings back the same chart', () => {
    const config = { ...DEFAULT_CHART_CONFIG, id: 'x', type: 'line' as const, title: 'Umsatz „2024"', axisDecimals: 1 };
    const shared = readShareUrl(new URL(createShareUrl({ data, config }, 'https://x.test')).hash);
    expect(shared?.data.labels).toEqual(data.labels);
    expect(shared?.data.datasets.map(d => d.values)).toEqual([[1.5, null], [3, 4]]);
    expect(shared?.data.datasets[1].customColor).toBe('#AA0000');
    expect(shared?.config).toMatchObject({ type: 'line', title: 'Umsatz „2024"', axisDecimals: 1 });
  });

  it('drops anything a hand-made link should not contain', () => {
    const shared = readShareUrl(hashOf({
      l: ['a'],
      d: [{ i: '<x>', n: 'A', v: ['1', 2], c: 'url(https://evil.test/x)' }],
      c: { type: 'evil', backgroundColor: 'url(x)', customColors: ['url(x)', '#112233'], title: { a: 1 }, evil: 1 },
    }));
    expect(shared?.config).toMatchObject({ type: 'bar', backgroundColor: 'transparent', customColors: ['#112233'], title: '' });
    expect(shared?.config).not.toHaveProperty('evil');
    expect(shared?.data.datasets[0]).toMatchObject({ values: [null], customColor: undefined });
    expect(shared?.data.datasets[0].id).not.toBe('<x>');
  });

  it('unpacks exactly what was packed', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 300; i++) {
      const alphabet = ['ab', 'aäß€日😀 ', '0123456789,.', 'abcdefghijklmnopqrstuvwxyz'][i % 4];
      const labels = Array.from({ length: 1 + random(40) }, () => Array.from({ length: random(30) }, () => alphabet[random(alphabet.length)]).join(''));
      const values = labels.map(() => random(100000) / 100);
      const shared = readShareUrl(hashOf({ l: labels, d: [{ i: 's', n: 'x', v: values }] }));
      expect(shared?.data.labels).toEqual(labels);
      expect(shared?.data.datasets[0].values).toEqual(values);
    }
  });

  it('gives up on a link that unpacks to a huge text', () => {
    const hash = hashOf({ l: ['a'.repeat(1_500_000)], d: [{ v: [1] }] });
    expect(hash.length).toBeLessThan(30_000);
    const start = performance.now();
    expect(readShareUrl(hash)).toBeNull();
    expect(performance.now() - start).toBeLessThan(500);
  });

  it('keeps settings in the range the controls allow', () => {
    const c = { yAxisTickCount: 1e9, fontSize: 9999, strokeWidth: -5, legendPosition: 'x', xAxisRotation: 1e6, title: 'a'.repeat(9999) };
    const expected = { yAxisTickCount: 20, fontSize: 20, strokeWidth: 1, legendPosition: 'top', xAxisRotation: 90, title: 'a'.repeat(500) };
    expect(readShareUrl(hashOf({ l: ['a'], d: [{ v: [1] }], c }))?.config).toMatchObject(expected);
    const file = JSON.stringify({ name: 'P', data: { labels: ['a'], datasets: [{ id: 's', name: 'S', values: [1] }] }, config: c });
    expect(parseProjectFile(file)?.config).toMatchObject(expected);
  });

  it.each(['', '#c=', '#c=%%%', '#other', hashOf({ l: [], d: [] })])('ignores %j', hash => {
    expect(readShareUrl(hash)).toBeNull();
  });
});

describe('table tools', () => {
  const data = table(['b', 'a', 'c'], [3, null, 0], [1, null, 2]);

  it('treats only real gaps as empty, not zero', () => {
    expect(countGaps(data)).toBe(2);
    expect(withoutEmptyRows(data).labels).toEqual(['b', 'c']);
    expect(fillGaps(data, 'average').datasets[0].values).toEqual([3, 1.5, 0]);
  });

  it('sorts with gaps last in both directions', () => {
    expect(sortRows(data, 'value', true).labels).toEqual(['c', 'b', 'a']);
    expect(sortRows(data, 'value', false).labels).toEqual(['b', 'c', 'a']);
    expect(sortRows(data, 'label', true).labels).toEqual(['a', 'b', 'c']);
  });

  it('adds up rows with the same label', () => {
    expect(mergeDuplicates(table(['x', 'y', 'x'], [1, null, 2])).datasets[0].values).toEqual([3, null]);
  });

  it('swaps rows and columns and back', () => {
    let n = 0;
    const once = transpose(data, () => `t${n++}`);
    expect(once.labels).toEqual(['S0', 'S1']);
    expect(transpose(once, () => `t${n++}`).datasets.map(d => d.values)).toEqual(data.datasets.map(d => d.values));
  });

  it('keeps colours and visibility when numbers are updated', () => {
    const old = table(['a'], [1]);
    old.datasets[0].customColor = '#112233';
    expect(carryOver(old, table(['a', 'b'], [5, 6])).datasets[0]).toMatchObject({ customColor: '#112233', values: [5, 6] });
  });
});
