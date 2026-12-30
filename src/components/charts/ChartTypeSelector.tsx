import { memo, useDeferredValue, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import ChartGlyph from '@/components/charts/ChartGlyph';
import ChartThumb from '@/components/charts/ChartThumb';
import { suggestChartTypes } from '@/lib/chart-suggest';
import { ChartConfig, ChartData, ChartType } from '@/types/chart';
import { cn } from '@/lib/utils';

/** Sizes are chosen so that no tile stands alone in its row. */
const GROUPS: { key: string; types: ChartType[] }[] = [
  { key: 'compare', types: ['bar', 'barHorizontal', 'radar'] },
  { key: 'trend', types: ['line', 'area', 'composed'] },
  { key: 'parts', types: ['pie', 'donut', 'treemap', 'funnel', 'waterfall', 'radialBar'] },
  { key: 'relation', types: ['scatter', 'bubble'] },
];

const tile = (selected: boolean) => cn(
  'flex min-w-0 flex-col items-center rounded-lg border text-xs leading-tight transition-colors',
  selected ? 'border-primary bg-primary/[0.07] font-medium text-primary ring-1 ring-primary' : 'text-muted-foreground hover:border-input hover:text-foreground'
);
const heading = 'mb-2.5 text-[0.8125rem] font-medium text-muted-foreground';

const Preview = memo(ChartThumb);

function ChartTypeSelector({ data, config, onSelect }: { data: ChartData; config: ChartConfig; onSelect: (type: ChartType) => void }) {
  const { t } = useTranslation();
  const selected = config.type;
  // The previews may lag behind while a slider moves or a title is typed.
  const table = useDeferredValue(data);
  const look = useDeferredValue(config);
  const previews = useMemo(() => suggestChartTypes(table).map(type => ({ type, config: { ...look, type } })), [table, look]);

  return (
    <div className="space-y-6">
      <section>
        <h2 className={heading}>{t('typeGroups.suggested')}</h2>
        <div className="grid grid-cols-2 gap-2">
          {previews.map(preview => (
            <button key={preview.type} type="button" data-suggestion={preview.type} aria-pressed={selected === preview.type} onClick={() => onSelect(preview.type)}
              className={cn(tile(selected === preview.type), 'gap-1.5 px-2 pb-2 pt-2.5', previews.length % 2 === 1 && 'last:col-span-2')}>
              <Preview data={table} config={preview.config} className="pointer-events-none block h-16 w-full" />
              <span>{t(`chartTypes.${preview.type}`)}</span>
            </button>
          ))}
        </div>
      </section>
      {GROUPS.map(group => (
        <section key={group.key}>
          <h2 className={heading}>{t(`typeGroups.${group.key}`)}</h2>
          <div className={cn('grid gap-2', group.types.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
            {group.types.map(type => (
              <button key={type} type="button" data-type={type} aria-pressed={selected === type} onClick={() => onSelect(type)} className={cn(tile(selected === type), 'gap-2 px-1 pb-2 pt-3')}>
                <ChartGlyph type={type} className="h-7 w-10" />
                <span className="grid min-h-[2lh] w-full place-items-center hyphens-auto break-words text-center">{t(`chartTypes.${type}`)}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default memo(ChartTypeSelector);
