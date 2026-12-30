import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import ChartRenderer from '@/components/charts/ChartRenderer';
import { DEFAULT_CHART_CONFIG, type ChartConfig } from '@/types/chart';
import { getExamples, type Example } from '@/lib/examples';

/** Finished figures where they end up: in a report and on a slide. */
export default function InUse() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const examples = getExamples(i18n.language);
  const byId = (id: string) => examples.find(e => e.id === id) as Example;
  const open = (example: Example) =>
    navigate('/app', { state: { chart: { data: example.data, config: { ...DEFAULT_CHART_CONFIG, ...example.config } } } });

  const chart = (id: string, className: string, patch: Partial<ChartConfig> = {}) => (
    <div className={`group relative ${className}`}>
      <div {...{ inert: '' }} className="h-full"><ChartRenderer data={byId(id).data} still config={{ ...DEFAULT_CHART_CONFIG, ...byId(id).config, fontSize: 11, ...patch }} /></div>
      <ArrowUpRight className="absolute right-0 top-0 h-5 w-5 text-primary opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100" aria-hidden="true" />
      <button type="button" onClick={() => open(byId(id))} className="absolute inset-0 rounded-sm" aria-label={t('landing.openExample', { title: byId(id).config.title })} />
    </div>
  );
  const tile = 'flex flex-col overflow-hidden rounded-2xl border bg-muted';

  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
      <figure className={`${tile} lg:col-span-5 lg:row-span-2`}>
        <div className="flex flex-1 px-5 pt-8 sm:px-10 sm:pt-12">
          <div className="light flex-1 rounded-t-md bg-card p-6 text-foreground shadow-float ring-1 ring-border sm:p-9">
            <p className="text-xl font-semibold tracking-tight">{t('landing.report.heading')}</p>
            <p className="mt-2 text-sm leading-relaxed">{t('landing.report.before')}</p>
            {chart('temperature', 'mt-6 h-80 lg:h-[29rem]', { pointStyle: 'none', strokeWidth: 2.5 })}
            <p className="mt-3 text-xs text-muted-foreground">{t('landing.report.caption')}</p>
            <p className="mt-5 text-sm leading-relaxed">{t('landing.report.after')}</p>
          </div>
        </div>
        <figcaption className="relative border-t bg-card px-6 py-4 text-sm text-muted-foreground">{t('landing.report.note')}</figcaption>
      </figure>
      <figure className={`${tile} lg:col-span-7`}>
        <div className="flex-1 p-5 sm:p-10">
          <div className="dark aspect-[4/3] rounded-lg bg-card p-5 text-foreground shadow-float ring-1 ring-border sm:aspect-video sm:p-9">{chart('survey', 'h-full', { fontSize: 13, barRadius: 6, barCategoryGap: 35 })}</div>
        </div>
        <figcaption className="border-t bg-card px-6 py-4 text-sm text-muted-foreground">{t('landing.slideNote')}</figcaption>
      </figure>
      <div className="rounded-2xl border bg-card p-6 lg:col-span-3">{chart('budget', 'h-80', { legendPosition: 'bottom', pieInnerRadius: 62 })}</div>
      <div className="rounded-2xl border bg-card p-6 lg:col-span-4">{chart('result', 'h-80', { xAxisRotation: 0, fontSize: 10, barRadius: 3 })}</div>
    </div>
  );
}
