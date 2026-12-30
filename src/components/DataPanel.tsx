import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, Eye, EyeOff, RefreshCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { SelectField, NumberField } from '@/components/fields';
import { ChartConfig, ChartData } from '@/types/chart';
import { getPalette, seriesColor, toHex, colorAt } from '@/lib/palette';
import { countGaps, fillGaps, mergeDuplicates, roundValues, sortRows, transpose, withoutEmptyRows } from '@/lib/data-tools';
import { generateId } from '@/lib/table-import';

export interface RowFilter {
  hidden: string[];
  min?: number;
  max?: number;
}

export const applyFilter = (data: ChartData, filter: RowFilter): ChartData => {
  if (filter.hidden.length === 0 && filter.min === undefined && filter.max === undefined) return data;
  const hidden = new Set(filter.hidden);
  const rows = data.labels.map((_, i) => i).filter(i =>
    !hidden.has(data.labels[i]) &&
    ((filter.min === undefined && filter.max === undefined) ||
      data.datasets.some(ds => {
        const v = ds.values[i];
        return ds.visible && v !== null && v >= (filter.min ?? -Infinity) && v <= (filter.max ?? Infinity);
      }))
  );
  return { labels: rows.map(i => data.labels[i]), datasets: data.datasets.map(ds => ({ ...ds, values: rows.map(i => ds.values[i]) })) };
};

interface DataPanelProps {
  data: ChartData;
  config: ChartConfig;
  filter: RowFilter;
  onChange: (data: ChartData, kind?: string) => void;
  onFilter: (filter: RowFilter) => void;
  onReplace: () => void;
}

const MAX_LISTED = 200;

export default function DataPanel({ data, config, filter, onChange, onFilter, onReplace }: DataPanelProps) {
  const { t, i18n } = useTranslation();
  const [sortBy, setSortBy] = useState('label');
  const [query, setQuery] = useState('');
  const locale = i18n.language;
  const gaps = useMemo(() => countGaps(data), [data]);
  const emptyRows = useMemo(() => data.labels.length - withoutEmptyRows(data).labels.length, [data]);
  const labels = useMemo(() => [...new Set(data.labels)], [data.labels]);
  const duplicates = data.labels.length - labels.length;
  const colorsBySeries = !['pie', 'donut', 'radialBar', 'funnel', 'treemap', 'waterfall'].includes(config.type);

  const updateSeries = (index: number, patch: Partial<ChartData['datasets'][number]>, kind?: string) =>
    onChange({ ...data, datasets: data.datasets.map((ds, i) => (i === index ? { ...ds, ...patch } : ds)) }, kind);

  const run = (next: ChartData, message: string) => { onChange(next); toast.success(message); };
  const sort = (ascending: boolean) =>
    onChange(sortRows(data, sortBy === 'label' ? 'label' : 'value', ascending, sortBy === 'label' ? undefined : sortBy));

  const listed = labels.filter(l => l.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-7">
      <section>
        <h2 className="text-sm font-semibold">{t('data.series')}</h2>
        <ul className="mt-2 divide-y border-y">
          {data.datasets.map((ds, i) => (
            <li key={ds.id} className="flex items-center gap-2 py-1.5">
              {colorsBySeries && (
                <input type="color" aria-label={t('data.colorOf', { name: ds.name })} value={toHex(seriesColor(data, config, ds))}
                  onChange={e => updateSeries(i, { customColor: e.target.value }, `color-${ds.id}`)}
                  className="h-7 w-7 shrink-0 cursor-pointer rounded border border-input bg-card p-0.5" />
              )}
              <input aria-label={t('table.seriesName', { n: i + 1 })} value={ds.name} onChange={e => updateSeries(i, { name: e.target.value }, `name-${ds.id}`)}
                className="field h-8 flex-1 border-transparent hover:border-input focus:border-input" />
              <Button variant="ghost" size="icon" className="shrink-0" aria-pressed={ds.visible}
                aria-label={t(ds.visible ? 'data.hide' : 'data.show', { name: ds.name })} onClick={() => updateSeries(i, { visible: !ds.visible })}>
                {ds.visible ? <Eye /> : <EyeOff className="text-muted-foreground" />}
              </Button>
            </li>
          ))}
        </ul>
        {colorsBySeries && data.datasets.some(ds => ds.customColor) && (
          <Button variant="link" size="sm" className="mt-1 px-0" onClick={() => onChange({ ...data, datasets: data.datasets.map(({ customColor: _, ...ds }) => ds) })}>
            {t('data.resetColors')}
          </Button>
        )}
        <Button variant="outline" className="mt-3 w-full" onClick={onReplace}><RefreshCcw aria-hidden="true" />{t('data.replace')}</Button>
      </section>

      <section>
        <h2 className="text-sm font-semibold">{t('data.sort')}</h2>
        <div className="mt-2 flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <SelectField label={t('data.sortBy')} value={sortBy} onChange={setSortBy}
              options={[{ value: 'label', label: t('table.label') }, ...data.datasets.map(ds => ({ value: ds.id, label: ds.name }))]} />
          </div>
          <Button variant="outline" size="icon" className="h-9 w-9" aria-label={t('data.ascending')} onClick={() => sort(true)}><ArrowUp /></Button>
          <Button variant="outline" size="icon" className="h-9 w-9" aria-label={t('data.descending')} onClick={() => sort(false)}><ArrowDown /></Button>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold">{t('data.tidy')}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{gaps > 0 ? t('data.gaps', { count: gaps }) : t('data.noGaps')}</p>
        <div className="mt-2 grid gap-2">
          {emptyRows > 0 && <Button variant="outline" size="sm" className="justify-start" onClick={() => run(withoutEmptyRows(data), t('data.done'))}>{t('data.removeEmpty', { count: emptyRows })}</Button>}
          {gaps > 0 && (
            <>
              <Button variant="outline" size="sm" className="justify-start" onClick={() => run(fillGaps(data, 'zero'), t('data.filled', { count: gaps }))}>{t('data.fillZero')}</Button>
              <Button variant="outline" size="sm" className="justify-start" onClick={() => run(fillGaps(data, 'average'), t('data.filled', { count: gaps }))}>{t('data.fillAverage')}</Button>
            </>
          )}
          {duplicates > 0 && <Button variant="outline" size="sm" className="justify-start" onClick={() => run(mergeDuplicates(data), t('data.done'))}>{t('data.merge', { count: duplicates })}</Button>}
          <Button variant="outline" size="sm" className="justify-start" onClick={() => run(roundValues(data, 0), t('data.done'))}>{t('data.round')}</Button>
          {data.labels.length <= 24 && (
            <Button variant="outline" size="sm" className="justify-start" onClick={() => {
              const next = transpose(data, generateId);
              onChange({ ...next, datasets: next.datasets.map((ds, i) => ({ ...ds, color: colorAt(getPalette(config), i) })) });
            }}>{t('data.transpose')}</Button>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold">{t('data.filter')}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t('data.filterHint')}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NumberField label={t('data.from')} value={filter.min} onChange={min => onFilter({ ...filter, min })} />
          <NumberField label={t('data.to')} value={filter.max} onChange={max => onFilter({ ...filter, max })} />
        </div>
        <input type="search" className="field mt-3" aria-label={t('data.searchRows')} placeholder={t('data.searchRows')} value={query} onChange={e => setQuery(e.target.value)} />
        <div className="mt-1 flex justify-between text-xs">
          <button type="button" className="py-1.5 text-primary underline-offset-4 hover:underline" onClick={() => onFilter({ ...filter, hidden: filter.hidden.filter(l => !listed.includes(l)) })}>{t('data.all')}</button>
          <button type="button" className="py-1.5 text-primary underline-offset-4 hover:underline" onClick={() => onFilter({ ...filter, hidden: [...new Set([...filter.hidden, ...listed])] })}>{t('data.none')}</button>
        </div>
        <ul className="max-h-56 overflow-y-auto rounded-md border p-1" tabIndex={0} aria-label={t('data.filter')}>
          {listed.slice(0, MAX_LISTED).map(label => (
            <li key={label}>
              <label className="flex min-h-7 cursor-pointer items-center gap-2 rounded px-2 text-sm hover:bg-accent">
                <input type="checkbox" checked={!filter.hidden.includes(label)}
                  onChange={e => onFilter({ ...filter, hidden: e.target.checked ? filter.hidden.filter(l => l !== label) : [...filter.hidden, label] })} />
                <span className="truncate">{label || '–'}</span>
              </label>
            </li>
          ))}
          {listed.length > MAX_LISTED && <li className="px-2 py-1 text-xs text-muted-foreground">{t('import.more', { count: listed.length - MAX_LISTED })}</li>}
        </ul>
      </section>
    </div>
  );
}
