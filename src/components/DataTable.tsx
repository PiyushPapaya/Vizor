import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ChartData, CHART_COLORS } from '@/types/chart';
import { colorAt } from '@/lib/palette';
import { decimalMark } from '@/lib/format';
import { generateId, parseNumber } from '@/lib/table-import';

interface DataTableProps {
  data: ChartData;
  onChange: (data: ChartData, kind?: string) => void;
}

const ROW = 36;

/** Saves on leaving the cell. Enter and the arrow keys move up and down, Escape restores. */
function CellInput({ value, label, numeric, onCommit, cell }: {
  value: string; label: string; numeric?: boolean; onCommit: (text: string) => boolean; cell: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);

  const move = (e: KeyboardEvent<HTMLInputElement>, step: number) => {
    e.preventDefault();
    const [row, column] = cell.split(':').map(Number);
    const table = e.currentTarget.closest('[role=grid]');
    const next = table?.querySelector<HTMLInputElement>(`[data-cell="${row + step}:${column}"]`);
    if (next) { next.focus(); next.select(); } else e.currentTarget.blur();
  };

  return (
    <input
      data-cell={cell}
      aria-label={label}
      inputMode={numeric ? 'decimal' : undefined}
      className={`h-full w-full min-w-0 bg-transparent px-2.5 text-sm outline-none focus:bg-accent focus:ring-2 focus:ring-inset focus:ring-ring ${numeric ? 'text-right' : ''}`}
      value={draft ?? value}
      placeholder={numeric ? '–' : undefined}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null && draft !== value && !cancelled.current) onCommit(draft);
        cancelled.current = false;
        setDraft(null);
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === 'ArrowDown') move(e, 1);
        else if (e.key === 'ArrowUp') move(e, -1);
        else if (e.key === 'Escape') { cancelled.current = true; e.currentTarget.blur(); }
      }}
    />
  );
}

export default function DataTable({ data, onChange }: DataTableProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const scroller = useRef<HTMLDivElement>(null);
  const rows = useVirtualizer({ count: data.labels.length, getScrollElement: () => scroller.current, estimateSize: () => ROW, overscan: 12 });

  const columns = `minmax(9rem,1.4fr) repeat(${data.datasets.length}, minmax(7rem,1fr)) 2.5rem`;
  const show = (v: number | null) => (v === null ? '' : v.toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 10 }));

  const setValue = (dataset: number, row: number, text: string) => {
    // "1.5" typed on a German page can only mean one and a half.
    const mark = decimalMark(locale);
    const value = parseNumber(text, mark) ?? parseNumber(text, mark === ',' ? '.' : ',');
    if (value === null && text.trim() !== '') {
      toast.error(t('table.notANumber', { text }));
      return false;
    }
    onChange({
      ...data,
      datasets: data.datasets.map((ds, i) => (i === dataset ? { ...ds, values: ds.values.map((v, r) => (r === row ? value : v)) } : ds)),
    });
    return true;
  };

  const addRow = () => {
    onChange({ labels: [...data.labels, ''], datasets: data.datasets.map(ds => ({ ...ds, values: [...ds.values, null] })) });
    const row = data.labels.length;
    setTimeout(() => {
      rows.scrollToIndex(row);
      setTimeout(() => scroller.current?.querySelector<HTMLInputElement>(`[data-cell="${row}:-1"]`)?.focus(), 50);
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scroller} role="grid" aria-label={t('table.title')} aria-rowcount={data.labels.length + 1} className="min-h-0 flex-1 overflow-auto rounded-md border">
        <div role="row" className="sticky top-0 z-10 grid border-b bg-muted font-medium" style={{ gridTemplateColumns: columns, height: ROW }}>
          <div role="columnheader" className="sticky left-0 flex items-center border-r bg-muted px-2.5 text-sm text-muted-foreground">{t('table.label')}</div>
          {data.datasets.map((ds, i) => (
            <div key={ds.id} role="columnheader" className="flex items-center border-r">
              <CellInput cell={`-1:${i}`} value={ds.name} label={t('table.seriesName', { n: i + 1 })}
                onCommit={name => { onChange({ ...data, datasets: data.datasets.map((d, j) => (j === i ? { ...d, name } : d)) }); return true; }} />
              {data.datasets.length > 1 && (
                <button type="button" aria-label={t('table.removeSeries', { name: ds.name })} className="grid h-full w-8 shrink-0 place-items-center text-muted-foreground hover:text-destructive"
                  onClick={() => onChange({ ...data, datasets: data.datasets.filter((_, j) => j !== i) })}>
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          <div role="columnheader"><span className="sr-only">{t('table.actions')}</span></div>
        </div>
        <div role="rowgroup" className="relative" style={{ height: rows.getTotalSize() }}>
          {rows.getVirtualItems().map(({ index: row, start }) => (
            <div key={row} role="row" aria-rowindex={row + 2} className="absolute inset-x-0 grid border-b" style={{ gridTemplateColumns: columns, height: ROW, transform: `translateY(${start}px)` }}>
              <div role="rowheader" className="sticky left-0 border-r bg-card">
                <CellInput cell={`${row}:-1`} value={data.labels[row]} label={t('table.labelOf', { n: row + 1 })}
                  onCommit={label => { onChange({ ...data, labels: data.labels.map((l, i) => (i === row ? label : l)) }); return true; }} />
              </div>
              {data.datasets.map((ds, i) => (
                <div key={ds.id} role="gridcell" className="border-r">
                  <CellInput numeric cell={`${row}:${i}`} value={show(ds.values[row])}
                    label={`${data.labels[row] || row + 1}, ${ds.name}`} onCommit={text => setValue(i, row, text)} />
                </div>
              ))}
              <div role="gridcell">
                <button type="button" aria-label={t('table.removeRow', { name: data.labels[row] || row + 1 })} disabled={data.labels.length <= 1}
                  className="grid h-full w-full place-items-center text-muted-foreground hover:text-destructive disabled:opacity-30"
                  onClick={() => onChange({ labels: data.labels.filter((_, i) => i !== row), datasets: data.datasets.map(d => ({ ...d, values: d.values.filter((_, i) => i !== row) })) })}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-2 pt-3">
        <Button variant="outline" size="sm" onClick={addRow}><Plus aria-hidden="true" />{t('table.addRow')}</Button>
        <Button variant="outline" size="sm" onClick={() => onChange({
          ...data,
          datasets: [...data.datasets, {
            id: generateId(), name: t('table.newSeries', { n: data.datasets.length + 1 }), color: colorAt(CHART_COLORS, data.datasets.length),
            visible: true, values: data.labels.map(() => null),
          }],
        })}><Plus aria-hidden="true" />{t('table.addSeries')}</Button>
      </div>
    </div>
  );
}
