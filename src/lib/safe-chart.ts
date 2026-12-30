import { ChartConfig, ChartData, ChartType, CHART_COLORS, COLOR_SCHEMES, DEFAULT_CHART_CONFIG } from '@/types/chart';
import { colorAt } from './palette';
import { generateId } from './table-import';

/** Rebuilds charts from links and files made by someone else. Only known settings in sensible ranges survive. */

const MAX_TEXT = 500;
const CHART_TYPES: ChartType[] = [
  'line', 'bar', 'barHorizontal', 'pie', 'donut', 'area', 'scatter', 'bubble', 'radar', 'radialBar', 'composed',
  'funnel', 'treemap', 'waterfall',
];
const RANGES: Record<string, [number, number]> = {
  strokeWidth: [1, 6], fontSize: [10, 20], barRadius: [0, 16], opacity: [0, 100], gridSize: [0, 5], gridOpacity: [0, 100],
  yAxisMin: [-1e15, 1e15], yAxisMax: [-1e15, 1e15], yAxisTickCount: [2, 20], axisDecimals: [0, 6], xAxisRotation: [-90, 90],
  pieStartAngle: [0, 360], pieInnerRadius: [0, 85], barGap: [0, 100], barCategoryGap: [0, 60], pointSize: [0, 20], fillOpacity: [0, 100],
};
const CHOICES: Record<string, readonly string[]> = {
  type: CHART_TYPES,
  legendPosition: ['top', 'bottom', 'left', 'right'],
  colorScheme: [...Object.keys(COLOR_SCHEMES), 'custom'],
  gridType: ['solid', 'dashed', 'dotted', 'none'],
  axisFormat: ['number', 'currency', 'percent', 'compact'],
  pieLabelPosition: ['inside', 'outside', 'none'],
  pointStyle: ['circle', 'square', 'diamond', 'triangle', 'none'],
  tooltipStyle: ['default', 'compact', 'detailed'],
  dataLabelPosition: ['top', 'center', 'bottom', 'inside', 'outside'],
  dataLabelFormat: ['value', 'percent', 'both'],
};
const TEXTS = ['title', 'subtitle', 'source', 'seriesId', 'xAxisLabel', 'yAxisLabel', 'axisCurrency'];
const SWITCHES = [
  'showLegend', 'showGrid', 'showTooltip', 'animated', 'stacked', 'smooth', 'showDataLabels', 'showXAxis', 'showYAxis', 'sharedTooltip', 'fitted',
];

const isColor = (value: unknown): value is string =>
  typeof value === 'string' && value.length < 60 && /^(#[0-9a-f]{6}|hsl\([\d.,%\s]+\))$/i.test(value);
const text = (value: unknown) => String(value ?? '').slice(0, MAX_TEXT);
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

type Loose = Record<string, unknown>;

/** Returns null when this is not a table or holds more values than allowed. */
export const safeData = (labelsIn: unknown, datasetsIn: unknown, maxValues: number): ChartData | null => {
  if (!Array.isArray(labelsIn) || !Array.isArray(datasetsIn)) return null;
  if (!labelsIn.length || !datasetsIn.length || labelsIn.length * datasetsIn.length > maxValues) return null;
  return {
    labels: labelsIn.map(text),
    datasets: datasetsIn.map((ds: Loose, i) => ({
      id: typeof ds?.id === 'string' && /^[\w-]{1,40}$/.test(ds.id) ? ds.id : generateId(),
      name: text(ds?.name),
      color: isColor(ds?.color) ? ds.color : colorAt(CHART_COLORS, i),
      customColor: isColor(ds?.customColor) ? ds.customColor : undefined,
      visible: ds?.visible !== false,
      values: labelsIn.map((_, row) => {
        const value = Array.isArray(ds?.values) ? ds.values[row] : null;
        return isNumber(value) ? value : null;
      }),
    })),
  };
};

export const safeConfig = (input: unknown): ChartConfig => {
  const given = (typeof input === 'object' && input ? input : {}) as Loose;
  const config: Loose = { ...DEFAULT_CHART_CONFIG };
  for (const [key, [min, max]] of Object.entries(RANGES)) {
    const value = given[key];
    if (isNumber(value)) config[key] = Math.min(max, Math.max(min, value));
  }
  for (const key of ['yAxisTickCount', 'axisDecimals']) {
    if (isNumber(config[key])) config[key] = Math.round(config[key] as number);
  }
  for (const [key, allowed] of Object.entries(CHOICES)) {
    if (allowed.includes(given[key] as string)) config[key] = given[key];
  }
  for (const key of TEXTS) if (typeof given[key] === 'string') config[key] = text(given[key]);
  for (const key of SWITCHES) if (typeof given[key] === 'boolean') config[key] = given[key];
  if (isColor(given.backgroundColor)) config.backgroundColor = given.backgroundColor;
  if (Array.isArray(given.customColors)) config.customColors = given.customColors.filter(isColor).slice(0, 200);
  if (Array.isArray(given.annotations)) {
    config.annotations = given.annotations
      .filter(a => a && ['line', 'referenceLine', 'area'].includes(a.type) && isColor(a.color))
      .slice(0, 20)
      .map(a => ({
        id: generateId(), type: a.type, label: text(a.label), color: a.color, visible: a.visible !== false,
        orientation: a.orientation === 'vertical' ? 'vertical' : 'horizontal',
        ...Object.fromEntries(['value', 'y1', 'y2'].filter(k => isNumber(a[k])).map(k => [k, a[k]])),
        ...(typeof a.category === 'string' ? { category: text(a.category) } : {}),
        ...(a.type === 'line' ? { strokeDasharray: '5 5' } : {}),
      }));
  }
  return config as unknown as ChartConfig;
};
