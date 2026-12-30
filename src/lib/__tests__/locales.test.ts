/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import de from '@/locales/de.json';
import en from '@/locales/en.json';

// Not reachable from the app; their texts are gone on purpose.
const UNUSED = ['charts/ChartConfigPanel', 'landing/Testimonials'];

const flatten = (value: unknown, path = ''): Record<string, string> =>
  typeof value === 'object' && value !== null
    ? Object.assign({}, ...Object.entries(value).map(([k, v]) => flatten(v, path ? `${path}.${k}` : k)))
    : { [path]: String(value) };

const german = flatten(de);
const english = flatten(en);
const placeholders = (text: string) => [...text.matchAll(/{{(\w+)}}/g)].map(m => m[1]).sort();
const sources = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('translations', () => {
  it('have the same keys and placeholders in both languages', () => {
    expect(Object.keys(german)).toEqual(Object.keys(english));
    for (const key of Object.keys(english)) expect(placeholders(german[key]), key).toEqual(placeholders(english[key]));
  });

  it('exist for every text the code asks for', () => {
    const missing: string[] = [];
    for (const [file, code] of Object.entries(sources)) {
      if (file.includes('__tests__') || UNUSED.some(name => file.includes(name))) continue;
      for (const [, key] of code.matchAll(/\bt\('([\w.-]+)'/g)) {
        if (!Object.keys(english).some(k => k === key || k === `${key}_other` || k.startsWith(`${key}.`))) missing.push(`${file}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
