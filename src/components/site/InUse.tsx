import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import ChartRenderer from '@/components/charts/ChartRenderer';
import { DEFAULT_CHART_CONFIG } from '@/types/chart';
import { getExamples, type Example } from '@/lib/examples';

/** Finished figures where they end up: in a report and on a slide. */
export default function InUse() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const examples = getExamples(i18n.language);
  const byId = (id: string) => examples.find(e => e.id === id) as Example;
  const open = (example: Example) =>
    navigate('/app', { state: { chart: { data: example.data, config: { ...DEFAULT_CHART_CONFIG, ...example.config } } } });

  const chart = (id: string, className: string, fontSize = 11) => (
    <div className={`group relative ${className}`}>
      <div {...{ inert: '' }} className="h-full"><ChartRenderer data={byId(id).data} still config={{ ...DEFAULT_CHART_CONFIG, ...byId(id).config, fontSize }} /></div>
      <ArrowUpRight className="absolute right-0 top-0 h-5 w-5 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" aria-hidden="true" />
      <button type="button" onClick={() => open(byId(id))} className="absolute inset-0 rounded-sm" aria-label={t('landing.openExample', { title: byId(id).config.title })} />
    </div>
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
      <figure>
        <div className="light border bg-card p-6 text-foreground shadow-sheet sm:p-10">
          <p className="font-display text-xl font-semibold">{t('landing.report.heading')}</p>
          <p className="mt-2 text-sm leading-relaxed">{t('landing.report.before')}</p>
          {chart('temperature', 'mt-5 h-72')}
          <p className="mt-2 text-xs text-muted-foreground">{t('landing.report.caption')}</p>
          <p className="mt-4 text-sm leading-relaxed">{t('landing.report.after')}</p>
        </div>
        <figcaption className="mt-3 text-sm text-muted-foreground">{t('landing.report.note')}</figcaption>
      </figure>
      <div className="space-y-8 lg:space-y-12">
        <figure>
          <div className="dark aspect-[4/3] border bg-card p-5 text-foreground shadow-sheet sm:aspect-video sm:p-10">{chart('survey', 'h-full', 13)}</div>
          <figcaption className="mt-3 text-sm text-muted-foreground">{t('landing.slideNote')}</figcaption>
        </figure>
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="border-t pt-4">{chart('budget', 'h-72')}</div>
          <div className="border-t pt-4">{chart('result', 'h-72')}</div>
        </div>
      </div>
    </div>
  );
}
