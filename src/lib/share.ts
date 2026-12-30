import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { ChartConfig, ChartData, ChartType, CHART_COLORS, DEFAULT_CHART_CONFIG } from '@/types/chart';
import { colorAt } from './palette';
import { generateId } from './table-import';

/**
 * A shared chart travels inside the link itself, after the "#". Browsers do not
 * send that part to the server, so the data still goes only to the recipient.
 */

const KEY = 'c=';
const MAX_HASH = 60_000;
/** Chat apps and mail programs cut longer links. */
export const MAX_LINK = 30_000;
const MAX_VALUES = 50_000;

const CHART_TYPES: ChartType[] = [
  'line', 'bar', 'barHorizontal', 'pie', 'donut', 'area', 'scatter', 'bubble', 'radar', 'radialBar', 'composed',
  'funnel', 'treemap', 'waterfall',
];
const isColor = (value: unknown): value is string =>
  typeof value === 'string' && /^(#[0-9a-f]{6}|hsl\([\d.,%\s]+\))$/i.test(value);

export interface SharedChart {
  data: ChartData;
  config: ChartConfig;
}

export const createShareUrl = ({ data, config }: SharedChart, origin = window.location.origin): string => {
  const changed = Object.fromEntries(
    Object.entries(config).filter(
      ([key, value]) => key !== 'id' && key !== 'name' && value !== undefined && value !== DEFAULT_CHART_CONFIG[key as keyof ChartConfig]
    )
  );
  const payload = {
    l: data.labels,
    d: data.datasets.map(ds => ({
      i: ds.id, n: ds.name, v: ds.values,
      ...(ds.customColor ? { c: ds.customColor } : {}),
      ...(ds.visible ? {} : { h: 1 }),
    })),
    c: changed,
  };
  return `${origin}${import.meta.env.BASE_URL}app#${KEY}${compressToEncodedURIComponent(JSON.stringify(payload))}`;
};

/** Reads a link made by someone else, so nothing in it is taken on trust. */
export const readShareUrl = (hash: string): SharedChart | null => {
  const code = hash.replace(/^#/, '');
  if (!code.startsWith(KEY) || code.length > MAX_HASH) return null;
  try {
    const raw = JSON.parse(decompressFromEncodedURIComponent(code.slice(KEY.length)) || 'null');
    if (!Array.isArray(raw?.l) || !Array.isArray(raw?.d) || raw.l.length * raw.d.length > MAX_VALUES) return null;

    const labels: string[] = raw.l.map(String);
    const datasets = raw.d.map((ds: Record<string, unknown>, i: number) => ({
      id: typeof ds.i === 'string' && /^[\w-]{1,40}$/.test(ds.i) ? ds.i : generateId(),
      name: String(ds.n ?? ''),
      color: colorAt(CHART_COLORS, i),
      customColor: isColor(ds.c) ? ds.c : undefined,
      visible: ds.h !== 1,
      values: labels.map((_, row) => {
        const value = Array.isArray(ds.v) ? ds.v[row] : null;
        return typeof value === 'number' && Number.isFinite(value) ? value : null;
      }),
    }));
    if (labels.length === 0 || datasets.length === 0) return null;

    const given = (raw.c ?? {}) as Record<string, unknown>;
    const config = { ...DEFAULT_CHART_CONFIG } as unknown as Record<string, unknown>;
    const optional: Record<string, string> = {
      subtitle: 'string', source: 'string', seriesId: 'string', showDataLabels: 'boolean', gridType: 'string',
      gridSize: 'number', gridOpacity: 'number', yAxisMin: 'number', yAxisMax: 'number', axisDecimals: 'number', xAxisRotation: 'number',
    };
    for (const [key, value] of Object.entries(given)) {
      const expected = key in DEFAULT_CHART_CONFIG ? typeof config[key] : optional[key];
      if (expected && typeof value === expected && key !== 'id') config[key] = value;
    }
    if (!CHART_TYPES.includes(config.type as ChartType)) config.type = 'bar';
    if (config.backgroundColor !== 'transparent' && !isColor(config.backgroundColor)) config.backgroundColor = 'transparent';
    if (typeof config.axisDecimals === 'number') config.axisDecimals = Math.min(6, Math.max(0, Math.round(config.axisDecimals)));
    if (Array.isArray(given.customColors)) config.customColors = given.customColors.filter(isColor).slice(0, 24);
    if (Array.isArray(given.annotations)) {
      config.annotations = given.annotations
        .filter(a => a && ['line', 'referenceLine', 'area'].includes(a.type) && isColor(a.color))
        .slice(0, 20)
        .map(a => ({
          id: generateId(), type: a.type, label: String(a.label ?? ''), color: a.color, visible: a.visible !== false,
          orientation: a.orientation === 'vertical' ? 'vertical' : 'horizontal',
          ...Object.fromEntries(['value', 'y1', 'y2'].filter(k => Number.isFinite(a[k])).map(k => [k, a[k]])),
          ...(typeof a.category === 'string' ? { category: a.category } : {}),
          ...(a.type === 'line' ? { strokeDasharray: '5 5' } : {}),
        }));
    }
    return { data: { labels, datasets }, config: config as unknown as ChartConfig };
  } catch {
    return null;
  }
};
