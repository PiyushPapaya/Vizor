import { compressToEncodedURIComponent } from 'lz-string';
import { ChartConfig, ChartData, DEFAULT_CHART_CONFIG } from '@/types/chart';
import { safeConfig, safeData } from './safe-chart';

/**
 * A shared chart travels inside the link itself, after the "#". Browsers do not
 * send that part to the server, so the data still goes only to the recipient.
 */

const KEY = 'c=';
/** Chat apps and mail programs cut longer links. */
export const MAX_LINK = 30_000;
const MAX_VALUES = 50_000;
const MAX_TEXT = 1_000_000;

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

/**
 * lz-string's own decoder, but it stops at MAX_TEXT. A short link can otherwise
 * unpack to hundreds of megabytes and freeze the page.
 */
const unpack = (code: string): string => {
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$';
  let position = 0;
  const read = (count: number) => {
    let value = 0;
    for (let i = 0; i < count; i++, position++) {
      const char = ALPHABET.indexOf(code[Math.floor(position / 6)] ?? '');
      if (char < 0) throw new Error('damaged link');
      value |= ((char >> (5 - (position % 6))) & 1) << i;
    }
    return value;
  };
  const words = ['', '', ''];
  let bits = 2;
  let room = 1; // codes left before they need one more bit
  let previous = '';
  let size = 0;
  const out: string[] = [];
  const grow = () => { if (--room === 0) room = 2 ** bits++; };

  for (;;) {
    let next = read(bits);
    if (next === 2) return out.join('');
    if (next < 2) {
      words.push(String.fromCharCode(read(next === 0 ? 8 : 16)));
      next = words.length - 1;
      if (out.length) grow(); else { bits = 3; room = 4; }
    }
    const word = words[next] ?? (next === words.length ? previous + previous[0] : undefined);
    if (!word) throw new Error('damaged link');
    size += word.length;
    if (size > MAX_TEXT) throw new Error('link too large');
    out.push(word);
    if (previous) { words.push(previous + word[0]); grow(); }
    previous = word;
  }
};

/** Reads a link made by someone else, so nothing in it is taken on trust. */
export const readShareUrl = (hash: string): SharedChart | null => {
  const code = hash.replace(/^#/, '');
  if (!code.startsWith(KEY) || code.length > MAX_LINK) return null;
  try {
    const raw = JSON.parse(unpack(code.slice(KEY.length)));
    if (!Array.isArray(raw?.d)) return null;
    const data = safeData(raw.l, raw.d.map((ds: Record<string, unknown>) => ({ id: ds?.i, name: ds?.n, values: ds?.v, customColor: ds?.c, visible: ds?.h !== 1 })), MAX_VALUES);
    return data && { data, config: safeConfig(raw.c) };
  } catch {
    return null;
  }
};
