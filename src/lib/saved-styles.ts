import { ChartConfig } from '@/types/chart';
import { safeSetItem } from './safe-storage';
import { generateId } from './table-import';

/** Same storage key and shape as the earlier "templates", so existing ones keep working. */
const KEY = 'vizor-user-templates';

export interface SavedStyle {
  id: string;
  name: string;
  config: Partial<ChartConfig>;
}

export const getStyles = (): SavedStyle[] => {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(s => s?.id && s?.config) : [];
  } catch {
    return [];
  }
};

/** Everything that belongs to one particular table stays out of the style. */
export const styleOf = (config: Partial<ChartConfig>): Partial<ChartConfig> => {
  const { id: _i, name: _n, title: _t, subtitle: _s, source: _o, seriesId: _e, annotations: _a, xAxisLabel: _x, yAxisLabel: _y, yAxisMin: _l, yAxisMax: _h, ...style } = config;
  return style;
};

export const saveStyle = (name: string, config: ChartConfig): boolean =>
  safeSetItem(KEY, JSON.stringify([...getStyles(), { id: generateId(), name, config: styleOf(config) }]));

export const removeStyle = (id: string) => safeSetItem(KEY, JSON.stringify(getStyles().filter(s => s.id !== id)));
