/**
 * Value axis for charts that start at zero: round steps, but it ends just above
 * the data instead of at the next round number. Values within a group are stacked.
 */
export const fitAxis = (groups: (number | null)[][], extra: (number | undefined)[], tickCount: number): { ticks: number[]; domain: [number, number] } | null => {
  let low = 0;
  let high = 0;
  for (const group of groups) {
    let sum = 0;
    for (const value of group) {
      sum += value ?? 0;
      low = Math.min(low, sum);
      high = Math.max(high, sum);
    }
  }
  for (const value of extra) {
    if (value === undefined) continue;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const range = high - low;
  if (!(range > 0) || !Number.isFinite(range)) return null;

  const magnitude = 10 ** Math.floor(Math.log10(range / tickCount));
  const step = magnitude * ([1, 2, 5].find(factor => range / (factor * magnitude) <= tickCount) ?? 10);
  const ticks: number[] = [];
  for (let i = Math.ceil(low / step - 1e-9); i <= Math.floor(high / step + 1e-9); i++) ticks.push(Number((i * step).toPrecision(12)));
  const room = range * 0.02;
  return { ticks, domain: [low < 0 ? low - room : 0, high > 0 ? high + room : 0] };
};

/** Column width from the room per category, limited so that few categories do not become slabs. */
export const fitBars = ({ slot, count, gap: wanted, categoryGap, widest }: { slot: number; count: number; gap: number; categoryGap: number; widest: number }) => {
  const share = 1 - 2 * Math.min(categoryGap, 45) / 100;
  // Between narrow columns the usual gap would take up all the room.
  const gap = Math.min(wanted, (slot * share) / (count * 4));
  const width = Math.max(1, Math.min((slot * share - gap * (count - 1)) / count, widest * share));
  return { barGap: gap, barCategoryGap: Math.max(0, (slot - width * count - gap * (count - 1)) / 2) };
};
