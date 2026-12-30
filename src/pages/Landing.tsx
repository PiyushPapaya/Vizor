import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  const others = t('landing.others.items', { returnObjects: true }) as { need: string; use: string }[];

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main id="content">
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:pb-24">
          <h1 className="max-w-[18ch] font-display text-[2.6rem] font-semibold leading-[1.04] sm:text-6xl lg:text-7xl">{t('landing.title')}</h1>
          <p className="mt-4 max-w-[56ch] text-lg text-muted-foreground">{t('landing.lead')}</p>
          <div className="mt-8 sm:mt-10"><PasteDemo /></div>
        </section>

        <section className="border-y bg-secondary/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <h2 className="max-w-[22ch] font-display text-3xl font-semibold sm:text-5xl">{t('landing.use.title')}</h2>
            <p className="mb-10 mt-3 max-w-[60ch] text-muted-foreground">{t('landing.use.text')}</p>
            <WhenNear className="min-h-[60rem]"><InUse /></WhenNear>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[5fr_6fr] lg:gap-20 lg:py-24">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-5xl">{t('landing.read.title')}</h2>
            <p className="mt-4 max-w-[60ch] leading-relaxed text-muted-foreground">{t('landing.read.text')}</p>
            <p className="mt-4 max-w-[60ch] leading-relaxed text-muted-foreground">{t('landing.read.formats')}</p>
          </div>
          <table className="w-full self-start text-left">
            <thead>
              <tr className="border-b-2 border-foreground text-sm">
                <th scope="col" className="py-2 font-semibold">{t('landing.read.cell')}</th>
                <th scope="col" className="py-2 text-right font-semibold">{t('landing.read.value')}</th>
              </tr>
            </thead>
            <tbody>
              {HARD_CELLS.map((cell, i) => (
                <tr key={cell} className="border-b">
                  <td className="py-3">{cell}</td>
                  <td className="py-3 text-right font-medium">{read[i] === null ? <span className="text-warning">{t('landing.read.gap')}</span> : read[i]!.toLocaleString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-[#075965] text-white dark:bg-[#0B4149]">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[5fr_6fr] lg:gap-20 lg:py-20">
            <h2 className="font-display text-3xl font-semibold sm:text-5xl">{t('landing.privacy.title')}</h2>
            <div className="max-w-[60ch] space-y-4 leading-relaxed">
              <p>{t('landing.privacy.text')}</p>
              <p>{t('landing.privacy.share')}</p>
              <p><Link to="/privacy" className="underline underline-offset-4">{t('landing.privacy.more')}</Link></p>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[5fr_6fr] lg:gap-20 lg:py-24">
          <div>
            <h2 className="font-display text-3xl font-semibold">{t('landing.others.title')}</h2>
            <p className="mt-3 max-w-[60ch] text-muted-foreground">{t('landing.others.text')}</p>
            <dl className="mt-6 divide-y border-y text-sm">
              {others.map(item => (
                <div key={item.need} className="grid gap-1 py-3 sm:grid-cols-[1fr_1fr] sm:gap-4">
                  <dt>{item.need}</dt>
                  <dd className="font-medium">{item.use}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="font-display text-3xl font-semibold">{t('landing.faq.title')}</h2>
            <div className="mt-6 divide-y border-y">
              {faq.map(item => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                    {item.q}<span aria-hidden="true" className="text-xl leading-none text-primary group-open:rotate-45">+</span>
                  </summary>
                  <p className="max-w-[65ch] pb-5 leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6">
            <h2 className="max-w-[24ch] font-display text-3xl font-semibold sm:text-4xl">{t('landing.end')}</h2>
            <Button asChild size="lg"><Link to="/app">{t('site.open')}<ArrowRight aria-hidden="true" /></Link></Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
