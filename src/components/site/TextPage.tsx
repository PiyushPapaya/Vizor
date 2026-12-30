import { useEffect, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import { updateMetaTags } from '@/lib/seo';

/** Frame for everything that is mainly there to be read. */
export default function TextPage({ title, description, path, markdown, children }: {
  title: string; description: string; path: string; markdown?: string; children?: ReactNode;
}) {
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  useEffect(() => updateMetaTags({ title: `${title} | Vizor`, description, path }), [title, description, path]);
  return (
    <div className="min-h-dvh bg-card">
      <SiteHeader />
      <main id="content" className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <h1 className="max-w-[24ch] text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-5xl">{title}</h1>
        {markdown && <div className="prose-page mt-8"><ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown></div>}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
