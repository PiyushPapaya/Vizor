import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Columns from '@/components/site/Columns';
import PasteDemo from '@/components/site/PasteDemo';
import SiteFooter from '@/components/site/SiteFooter';
import SiteHeader from '@/components/site/SiteHeader';
import { updateMetaTags } from '@/lib/seo';
import { interpret } from '@/lib/table-import';

const InUse = lazy(() => import('@/components/site/InUse'));

/** Mounts its content shortly before it scrolls into view; the height keeps the page still. */
function WhenNear({ children, className }: { children: React.ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: '600px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={near ? undefined : className}>{near && <Suspense fallback={<div className={className} />}>{children}</Suspense>}</div>;
}

const HARD_CELLS = ['1.234,50 €', '(1.200)', '12,5 %', '1.500.000', 'k. A.', 'ca. 40'];

export default function Landing() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  useEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => updateMetaTags({ title: t('seo.landing.title'), description: t('seo.landing.description'), path: '/' }), [t]);

  // Read by the real importer, so this table can never claim more than it does.
  const read = interpret({ name: '', rows: [['', 'x'], ...HARD_CELLS.map((cell, i) => [`${i}`, cell])] }, { decimal: ',', hasHeader: true, labelColumn: 0 }).data.datasets[0].values;
  const faq = t('landing.faq.items', { returnObjects: true }) as { q: string; a: string }[];

  const h2 = 'text-3xl font-semibold leading-[1.08] tracking-[-0.035em] sm:text-5xl';

  return (
    <div className="min-h-dvh bg-card">
      <SiteHeader />
      <main id="content">
        <section className="overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-end gap-x-12 gap-y-6 px-4 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[8fr_4fr]">
            <h1 className="max-w-[16ch] text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[5rem]">{t('landing.title')}</h1>
            <p className="max-w-[44ch] text-lg leading-relaxed text-muted-foreground lg:pb-2">{t('landing.lead')}</p>
          </div>
          <PasteDemo />
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-32">
          <h2 className={`max-w-[22ch] ${h2}`}>{t('landing.use.title')}</h2>
          <p className="mb-12 mt-4 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">{t('landing.use.text')}</p>
          <WhenNear className="min-h-[60rem]"><InUse /></WhenNear>
        </section>

        <section className="border-y bg-muted">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-32">
            <div>
              <h2 className={h2}>{t('landing.read.title')}</h2>
              <p className="mt-5 max-w-[60ch] leading-relaxed text-muted-foreground">{t('landing.read.text')}</p>
            </div>
            <div className="overflow-hidden rounded-2xl border bg-card shadow-float">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-sm text-muted-foreground">
                    <th scope="col" className="w-1/2 border-r px-6 py-3 font-medium">{t('landing.read.cell')}</th>
                    <th scope="col" className="px-6 py-3 text-right font-medium">{t('landing.read.value')}</th>
                  </tr>
                </thead>
                <tbody>
                  {HARD_CELLS.map((cell, i) => (
                    <tr key={cell} className="border-b last:border-b-0">
                      <td className="border-r px-6 py-3.5 text-muted-foreground">{cell}</td>
                      <td className="px-6 py-3.5 text-right font-medium">{read[i] === null ? <span className="rounded-md bg-warning/10 px-2 py-1 text-sm text-warning">{t('landing.read.gap')}</span> : read[i]!.toLocaleString(locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 lg:pt-32">
          <div className="dark grid gap-8 rounded-3xl bg-[#0D1017] px-6 py-12 text-foreground ring-1 ring-border sm:px-12 sm:py-16 lg:grid-cols-2 lg:gap-20 lg:px-16 lg:py-24">
            <h2 className={`max-w-[12ch] ${h2} lg:text-6xl`}>{t('landing.privacy.title')}</h2>
            <div className="max-w-[60ch] space-y-4 self-end leading-relaxed text-muted-foreground">
              <p className="text-foreground">{t('landing.privacy.text')}</p>
              <p>{t('landing.privacy.share')}</p>
              <p><Link to="/privacy" className="text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground">{t('landing.privacy.more')}</Link></p>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:py-32">
          <h2 className={h2}>{t('landing.faq.title')}</h2>
          <div className="divide-y border-y">
            {faq.map(item => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {item.q}<Plus aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45" />
                </summary>
                <p className="max-w-[65ch] pb-5 leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="relative isolate overflow-hidden border-t">
          <div className="mx-auto max-w-6xl px-4 pb-56 pt-20 sm:px-6 lg:pb-72 lg:pt-28">
            <h2 className={`max-w-[18ch] ${h2} lg:text-6xl`}>{t('landing.end')}</h2>
            <Button asChild size="lg" className="mt-8"><Link to="/app">{t('site.open')}<ArrowRight aria-hidden="true" /></Link></Button>
          </div>
          <div className="absolute inset-x-0 bottom-0 -z-10 h-44 [--clear:0rem] [--range:8rem] lg:h-60 lg:[--range:12rem]"><Columns values={[2, 3, 2.4, 4, 5, 4.4, 6.5, 8, 7.2, 10]} /></div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
