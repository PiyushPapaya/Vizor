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

/** Up to four types that suit the table, the best one first. */
export const suggestChartTypes = (data: ChartData): ChartType[] => {
  const series = data.datasets.filter(ds => ds.visible);
  const values = series.flatMap(ds => ds.values).filter((v): v is number => v !== null);
  const count = data.labels.length;
  const positive = values.every(v => v >= 0);
  const timeline = isTimeline(data.labels);
  const fits: [ChartType, boolean][] = [
    [suggestChartType(data), true],
    ['line', timeline],
    ['area', timeline && positive && series.length <= 3],
    ['waterfall', !timeline && series.length === 1 && !positive && count <= 12],
    ['donut', !timeline && series.length === 1 && positive && count >= 2 && count <= 6],
    ['treemap', !timeline && series.length === 1 && positive && count > 6 && count <= 40],
    ['bar', count <= 24],
    ['barHorizontal', !timeline && count <= 40],
    ['scatter', !timeline && series.length === 2 && count >= 8],
    ['composed', timeline && series.length === 2],
    ['radar', !timeline && positive && series.length >= 2 && series.length <= 4 && count >= 3 && count <= 8],
    ['line', count > 12],
    ['area', count > 30 && positive],
  ];
  return [...new Set(fits.filter(([, suits]) => suits).map(([type]) => type))].slice(0, 4);
};

/** Chart types that show one series only. */
export const SINGLE_SERIES_TYPES: ChartType[] = ['pie', 'donut', 'radialBar', 'funnel', 'treemap', 'waterfall'];
