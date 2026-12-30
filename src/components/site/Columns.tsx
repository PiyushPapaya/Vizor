/** From the blue to the green of the logo. */
const hue = (at: number) => `hsl(${202 - 88 * at} ${76 - 26 * at}% ${48 + 6 * at}%)`;

/** The table on the page as large columns behind it. Decoration: the lower part is hidden, so the heights are compressed. */
export default function Columns({ values }: { values: (number | null)[] }) {
  const max = Math.max(...values.map(v => v ?? 0), 0);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-end gap-1.5 overflow-hidden px-1.5 sm:gap-3 sm:px-3">
      {values.map((v, i) => {
        const color = hue(values.length > 1 ? i / (values.length - 1) : 0);
        return (
          <div key={i} className="column flex-1 rounded-t-lg sm:rounded-t-2xl"
            style={{ height: `calc(100% - var(--clear, 3rem) - ${1 - (max > 0 ? Math.max(0, (v ?? 0) / max) : 0)} * var(--range, 11rem))`, animationDelay: `${i * 60}ms`, background: `linear-gradient(${color}, color-mix(in srgb, ${color} 12%, transparent))` }} />
        );
      })}
    </div>
  );
}
