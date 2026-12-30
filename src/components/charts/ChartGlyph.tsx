import type { ReactNode } from 'react';
import type { ChartType } from '@/types/chart';

const soft = { opacity: 0.35 };
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const GLYPHS: Record<ChartType, ReactNode> = {
  bar: <><rect x="5" y="14" width="6" height="11" rx="1.5" style={soft} /><rect x="13" y="8" width="6" height="17" rx="1.5" /><rect x="21" y="11" width="6" height="14" rx="1.5" style={soft} /><rect x="29" y="3" width="6" height="22" rx="1.5" /></>,
  barHorizontal: <><rect x="5" y="3" width="30" height="5" rx="1.5" /><rect x="5" y="11.5" width="21" height="5" rx="1.5" style={soft} /><rect x="5" y="20" width="13" height="5" rx="1.5" /></>,
  composed: <><rect x="5" y="15" width="7" height="10" rx="1.5" style={soft} /><rect x="16.5" y="11" width="7" height="14" rx="1.5" style={soft} /><rect x="28" y="13" width="7" height="12" rx="1.5" style={soft} /><path d="M8 10 20 5l12 3" {...line} /></>,
  radar: <><path d="M20 2 32 11l-4.5 14h-15L8 11Z" {...line} strokeWidth={1.25} style={soft} /><path d="m20 7 7.5 5.5L24 21l-8.5-1.500L12 12Z" /></>,
  line: <><path d="m5 23 9-5 9 2 12-7" {...line} style={soft} /><path d="m5 17 9-8 9 4 12-9" {...line} /></>,
  area: <><path d="m5 16 9-7 9 5 12-9v20H5Z" style={soft} /><path d="m5 16 9-7 9 5 12-9" {...line} /></>,
  waterfall: <><rect x="5" y="5" width="6" height="20" rx="1.5" /><rect x="13" y="5" width="6" height="7" rx="1.5" style={soft} /><rect x="21" y="12" width="6" height="7" rx="1.5" style={soft} /><rect x="29" y="13" width="6" height="6" rx="1.5" /></>,
  pie: <><path d="M19 3a11.5 11.5 0 1 0 11.5 11.500H19Z" style={soft} /><path d="M22 1.500V11.500H32A10 10 0 0 0 22 1.500Z" /></>,
  donut: <><circle cx="20" cy="14" r="9" fill="none" stroke="currentColor" strokeWidth="5" style={soft} /><path d="M20 5a9 9 0 0 1 7.8 13.5" fill="none" stroke="currentColor" strokeWidth="5" /></>,
  treemap: <><rect x="5" y="3" width="17" height="22" rx="1.5" /><rect x="24" y="3" width="11" height="12" rx="1.5" style={soft} /><rect x="24" y="17" width="11" height="8" rx="1.5" style={soft} /></>,
  funnel: <><path d="M5 3h30l-4 6H9Z" /><path d="M10 11h20l-4 6H14Z" style={soft} /><path d="M15 19h10v6H15Z" /></>,
  radialBar: <><path d="M20 3a11 11 0 1 1-11 11" {...line} strokeWidth={3} /><path d="M20 8.500a5.5 5.5 0 0 1 0 11" {...line} strokeWidth={3} style={soft} /></>,
  scatter: <>{[[8, 21], [13, 15], [18, 18], [22, 10], [28, 12], [32, 5]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="2.25" style={i % 2 ? soft : undefined} />)}</>,
  bubble: <><circle cx="12" cy="17" r="6.5" style={soft} /><circle cx="25" cy="9" r="4.5" /><circle cx="31" cy="20" r="3" /></>,
};

/** Small drawing of a chart type, in the colour of the text around it. */
export default function ChartGlyph({ type, className }: { type: ChartType; className?: string }) {
  return <svg viewBox="0 0 40 28" fill="currentColor" className={className} aria-hidden="true">{GLYPHS[type]}</svg>;
}
