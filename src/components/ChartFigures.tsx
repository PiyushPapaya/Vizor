import { useTranslation } from 'react-i18next';
import { ChartConfig, ChartData, Dataset } from '@/types/chart';
import { formatValue } from '@/lib/format';
import { seriesColor } from '@/lib/palette';

/** Sum, average and extremes of every series shown in the chart. */
export default function ChartFigures({ data, series, config, swatches }: { data: ChartData; series: Dataset[]; config: ChartConfig; swatches: boolean }) {
  const { t, i18n } = useTranslation();
  const rows = series
    .map(ds => ({ ds, numbers: ds.values.filter((v): v is number => v !== null) }))
    .filter(row => row.numbers.length > 1);
  if (rows.length === 0) return null;
  const columns = ['sum', 'average', 'min', 'max'] as const;

  return (
    <div className="hidden max-h-32 shrink-0 overflow-y-auto border-t bg-card px-6 lg:block" tabIndex={0} role="region" aria-label={t('stats.label')}>
      <table className="w-full text-right text-[0.8125rem]">
        <thead className="sticky top-0 bg-card text-muted-foreground">
          <tr>
            <th scope="col" className="pb-1 pt-2.5 text-left font-normal">{t('stats.series')}</th>
            {columns.map(key => <th key={key} scope="col" className="pb-1 pl-4 pt-2.5 font-normal">{t(`stats.${key}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ ds, numbers }) => {
            const sum = numbers.reduce((a, b) => a + b, 0);
            const figures = { sum, average: sum / numbers.length, min: numbers.reduce((a, b) => Math.min(a, b)), max: numbers.reduce((a, b) => Math.max(a, b)) };
            return (
              <tr key={ds.id} className="[&:last-child>*]:pb-2.5">
                <th scope="row" className="max-w-0 py-1 text-left font-medium">
                  <span className="flex items-center gap-2">
                    {swatches && <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: seriesColor(data, config, ds) }} />}
                    <span className="truncate">{ds.name}</span>
                  </span>
                </th>
                {columns.map(key => <td key={key} className="whitespace-nowrap py-1 pl-4">{formatValue(figures[key], config, i18n.language)}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
