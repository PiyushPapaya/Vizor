import { ChartConfig, ChartData, CHART_COLORS, COLOR_SCHEMES, Dataset } from '@/types/chart';

type Rgb = [number, number, number];

/** Reads "#rrggbb" and "hsl(h, s%, l%)", the two notations used for colours here. */
export const toRgb = (color: string): Rgb => {
  const hsl = /^hsl\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/.exec(color);
  if (hsl) {
    const [h, s, l] = [Number(hsl[1]), Number(hsl[2]) / 100, Number(hsl[3]) / 100];
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return [f(0), f(8), f(4)];
  }
  const hex = color.replace('#', '');
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) || 0) as Rgb;
};

export const toHex = (color: string): string =>
  `#${toRgb(color).map(c => c.toString(16).padStart(2, '0')).join('')}`;

const luminance = (color: string) => {
  const [r, g, b] = toRgb(color).map(c => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Black or white, whichever is easier to read on the given fill. */
export const textOn = (fill: string): string => {
  const l = luminance(fill);
  return (l + 0.05) / 0.053 > 1.05 / (l + 0.05) ? '#0B1D23' : '#FFFFFF';
};

const mix = (color: string, target: number, amount: number) =>
  `#${toRgb(color).map(c => Math.round(c + (target - c) * amount).toString(16).padStart(2, '0')).join('')}`;

export const getPalette = (config: Pick<ChartConfig, 'colorScheme' | 'customColors'>): string[] => {
  if (config.colorScheme === 'custom' && config.customColors?.length) return config.customColors;
  return COLOR_SCHEMES[config.colorScheme as keyof typeof COLOR_SCHEMES] ?? CHART_COLORS;
};

/** Repeats of the palette get lighter, then darker, so no two slices look the same. */
export const colorAt = (palette: string[], index: number): string => {
  const color = palette[index % palette.length];
  const round = Math.floor(index / palette.length);
  if (round === 0) return color;
  const amount = Math.min(0.75, 0.35 * Math.ceil(round / 2));
  return mix(color, round % 2 === 1 ? 255 : 0, amount);
};

/** Position in the full list decides, so hiding a series does not repaint the others. */
export const seriesColor = (data: ChartData, config: ChartConfig, dataset: Dataset): string =>
  dataset.customColor ?? colorAt(getPalette(config), data.datasets.findIndex(ds => ds.id === dataset.id));
