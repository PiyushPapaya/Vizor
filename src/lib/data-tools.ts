import { ChartData } from '@/types/chart';

/** Clean-up steps for a table. Each returns a new table; `null` stays a gap. */

const isNumber = (v: number | null): v is number => v !== null;

export const pickRows = (data: ChartData, rows: number[]): ChartData => ({
  labels: rows.map(i => data.labels[i]),
  datasets: data.datasets.map(ds => ({ ...ds, values: rows.map(i => ds.values[i] ?? null) })),
});

const allRows = (data: ChartData) => data.labels.map((_, i) => i);

export const mapValues = (data: ChartData, change: (v: number) => number): ChartData => ({
  ...data,
  datasets: data.datasets.map(ds => ({ ...ds, values: ds.values.map(v => (v === null ? null : change(v))) })),
});

export const countGaps = (data: ChartData): number =>
  data.datasets.reduce((sum, ds) => sum + ds.values.filter(v => v === null).length, 0);

export const withoutEmptyRows = (data: ChartData): ChartData =>
  pickRows(data, allRows(data).filter(i => data.datasets.some(ds => ds.values[i] !== null)));

export const fillGaps = (data: ChartData, how: 'zero' | 'average'): ChartData => ({
  ...data,
  datasets: data.datasets.map(ds => {
    const known = ds.values.filter(isNumber);
    const fill =
      how === 'zero' || known.length === 0 ? 0 : Math.round((known.reduce((a, b) => a + b, 0) / known.length) * 100) / 100;
    return { ...ds, values: ds.values.map(v => v ?? fill) };
  }),
});

export const roundValues = (data: ChartData, decimals: number): ChartData =>
  mapValues(data, v => Math.round(v * 10 ** decimals) / 10 ** decimals);

/** Adds up rows that share a label, e.g. several bookings per month. */
export const mergeDuplicates = (data: ChartData): ChartData => {
  const rowOf = new Map<string, number>();
  data.labels.forEach(label => {
    if (!rowOf.has(label)) rowOf.set(label, rowOf.size);
  });
  return {
    labels: [...rowOf.keys()],
    datasets: data.datasets.map(ds => {
      const values: (number | null)[] = Array(rowOf.size).fill(null);
      data.labels.forEach((label, i) => {
        const v = ds.values[i];
        const row = rowOf.get(label) as number;
        if (v !== null) values[row] = (values[row] ?? 0) + v;
      });
      return { ...ds, values };
    }),
  };
};

export const sortRows = (data: ChartData, by: 'label' | 'value', ascending: boolean, seriesId?: string): ChartData => {
  const series = data.datasets.find(ds => ds.id === seriesId) ?? data.datasets[0];
  const rows = allRows(data).sort((a, b) => {
    if (by === 'label') {
      const order = data.labels[a].localeCompare(data.labels[b], undefined, { numeric: true });
      return ascending ? order : -order;
    }
    const [x, y] = [series.values[a], series.values[b]];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1; // gaps last
    return ascending ? x - y : y - x;
  });
  return pickRows(data, rows);
};

/** Swaps rows and columns. */
export const transpose = (data: ChartData, makeId: () => string): ChartData => ({
  labels: data.datasets.map(ds => ds.name),
  datasets: data.labels.map((label, row) => ({
    id: makeId(),
    name: label,
    color: '',
    visible: true,
    values: data.datasets.map(ds => ds.values[row] ?? null),
  })),
});

/** Keeps the look of a chart when its numbers are replaced by a newer table. */
export const carryOver = (previous: ChartData, next: ChartData): ChartData => ({
  ...next,
  datasets: next.datasets.map((ds, i) => {
    const old = previous.datasets.find(p => p.name === ds.name) ?? previous.datasets[i];
    return old ? { ...ds, id: old.id, customColor: old.customColor, visible: old.visible } : ds;
  }),
});
