import { describe, it, expect } from 'vitest';
import { compressToEncodedURIComponent } from 'lz-string';
import { CHART_COLORS, ChartData, COLOR_SCHEMES, DEFAULT_CHART_CONFIG } from '@/types/chart';
import { suggestChartType, suggestChartTypes } from '../chart-suggest';
import { fitAxis, fitBars } from '../fit';
import { formatValue } from '../format';
import { colorAt, colorOf, recolor, seriesColor, textOn, toHex } from '../palette';
import { createNewProject, parseProjectFile } from '../project-storage';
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

  it('puts the best type first and leaves out what does not suit', () => {
    const months = table(['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun'], [1, 2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 7]);
    expect(suggestChartTypes(months)).toEqual(['line', 'area', 'bar', 'composed']);
    expect(suggestChartTypes(table(['A', 'B', 'C'], [5, -3, 2]))).toEqual(['bar', 'waterfall', 'barHorizontal']);
    expect(suggestChartTypes(table(['A', 'B', 'C'], [5, 3, 2]))).toContain('donut');
  });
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

describe('look of new and old charts', () => {
  const data = table(['a', 'b'], [1, 2]);

  it('gives new projects the new palette and leaves older links and files alone', () => {
    const fresh = createNewProject('x').config;
    expect(seriesColor(data, fresh, data.datasets[0])).toBe(COLOR_SCHEMES.modern[0]);
    // A link from before names no palette, a file from before names "default".
    const link = readShareUrl(`#c=${compressToEncodedURIComponent(JSON.stringify({ l: ['a'], d: [{ v: [1] }], c: { type: 'bar' } }))}`)!;
    const file = parseProjectFile(JSON.stringify({ data, config: { colorScheme: 'default', barCategoryGap: 20 } }))!;
    for (const old of [link, file]) {
      expect(seriesColor(old.data, old.config, old.data.datasets[0])).toBe(CHART_COLORS[0]);
      expect(old.config).toMatchObject({ fitted: false, barCategoryGap: 20, barRadius: 4 });
    }
    expect(CHART_COLORS[0]).toBe('#1487C8');
  });

  it('carries the new look through a link', () => {
    const config = createNewProject('x').config;
    const shared = readShareUrl(new URL(createShareUrl({ data, config }, 'https://x.test')).hash)!;
    expect({ ...shared.config, id: '', name: '' }).toEqual({ ...config, id: '', name: '' });
  });

  it('recolours one series or one row and nothing else', () => {
    const rows = 12;
    const chart = { data: table(Array.from({ length: rows }, (_, i) => `${i}`), Array(rows).fill(1)), config: createNewProject('x').config };
    expect(recolor(chart, { series: 's0', name: '' }, '#112233').data.datasets[0].customColor).toBe('#112233');
    const next = recolor(chart, { row: 9, rows, name: '' }, '#112233');
    for (let row = 0; row < rows; row++) {
      const target = { row, rows, name: '' };
      expect(colorOf(next.data, next.config, target)).toBe(row === 9 ? '#112233' : toHex(colorOf(chart.data, chart.config, target)));
    }
  });
});

describe('value axis and columns', () => {
  it.each([
    [[[42.5], [61.7]], [], [0, 20, 40, 60]],
    [[[9]], [], [0, 2, 4, 6, 8]],
    [[[30, 40], [10, 5]], [], [0, 20, 40, 60]],
    [[[-20], [50]], [], [-20, 0, 20, 40]],
    [[[50]], [95], [0, 20, 40, 60, 80]],
  ])('%j with %j', (groups, extra, ticks) => {
    const axis = fitAxis(groups, extra, 5)!;
    expect(axis.ticks).toEqual(ticks);
    expect(axis.domain[1]).toBeGreaterThan(ticks[ticks.length - 1]);
  });

  it('has nothing to fit without values', () => expect(fitAxis([[null]], [], 5)).toBeNull());

  it('limits the width of few columns and centres them', () => {
    const { barCategoryGap } = fitBars({ slot: 500, count: 2, gap: 4, categoryGap: 30, widest: 145 });
    expect(500 - 2 * barCategoryGap - 4).toBeCloseTo(2 * 58);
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
