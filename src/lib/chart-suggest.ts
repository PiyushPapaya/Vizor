import { ChartData, ChartType } from '@/types/chart';

const TIME_LABEL = [
  /^(19|20)\d{2}$/,
  /^\d{1,2}[./-]\d{1,2}([./-]\d{2,4})?$/,
  /^\d{4}[./-]\d{1,2}([./-]\d{1,2})?/,
  /^(jan|feb|mär|mar|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zä]*\.?(\s+'?\d{2,4})?$/i,
  /^(q[1-4]|(kw|week|woche)\s*\d{1,2})(\s*\/?\s*\d{2,4})?$/i,
];

const isTimeline = (labels: string[]) =>
  labels.length > 0 && labels.every(l => TIME_LABEL.some(pattern => pattern.test(l.trim())));

/** A sensible first chart for a freshly imported table. */
export const suggestChartType = (data: ChartData): ChartType => {
  const series = data.datasets.filter(ds => ds.visible);
  const count = data.labels.length;

  if (isTimeline(data.labels)) return count >= 6 ? 'line' : 'bar';

  if (series.length === 1 && count >= 2 && count <= 6) {
    const values = series[0].values;
    const sum = values.reduce<number>((a, b) => a + (b ?? 0), 0);
    if (values.every(v => v !== null && v > 0) && Math.abs(sum - 100) < 0.6) return 'donut';
  }

  const longest = Math.max(0, ...data.labels.slice(0, 200).map(l => l.length));
  if (count > 30) return 'line';
  return longest > 14 || count > 12 ? 'barHorizontal' : 'bar';
};

/** Chart types that show one series only. */
export const SINGLE_SERIES_TYPES: ChartType[] = ['pie', 'donut', 'radialBar', 'funnel', 'treemap', 'waterfall'];
