import { ChartConfig } from '@/types/chart';

/** Picture formats, shared by the editor and the export so that both show the same picture. */
export const SIZES = { slide: [1280, 720], document: [960, 600], square: [900, 900], wide: [1200, 480], portrait: [800, 1000] } as const;
export type Size = keyof typeof SIZES;
export const PADDING = 32;

/** Pictures end up smaller than the screen they were made on, so their text is larger. */
export const asExported = (config: ChartConfig): ChartConfig => ({ ...config, fontSize: (config.fontSize ?? 12) + 4 });
