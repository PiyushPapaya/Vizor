import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '@/components/LanguageSelector';
import { REPO_URL } from '@/lib/site';

export default function SiteFooter() {
  const { t } = useTranslation();
  const link = 'inline-block py-1.5 underline-offset-4 hover:underline';
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-10 text-sm text-muted-foreground sm:px-6">
        <p className="mr-auto w-full py-1.5 sm:w-auto">{t('site.footer')}</p>
        <Link className={link} to="/docs">{t('header.help')}</Link>
        <Link className={link} to="/blog">{t('site.blog')}</Link>
        <a className={link} href={REPO_URL}>{t('site.source')}</a>
        <Link className={link} to="/privacy">{t('site.privacy')}</Link>
        <Link className={link} to="/terms">{t('site.terms')}</Link>
        <LanguageSelector className={link} />
      </div>
    </footer>
  );
}
