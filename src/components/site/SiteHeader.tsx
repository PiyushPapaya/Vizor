import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LanguageSelector } from '@/components/LanguageSelector';
import { LogoMark } from '@/components/Logo';
import { useTheme } from '@/hooks/useTheme';

export default function SiteHeader() {
  const { t } = useTranslation();
  const { resolved, toggleTheme } = useTheme();
  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">{t('site.skip')}</a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:gap-2 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label={t('header.home')}>
          <LogoMark className="h-7 w-7" />
          <span className="text-lg font-semibold tracking-tight">Vizor</span>
        </Link>
        <nav aria-label={t('site.nav')} className="ml-auto flex items-center text-sm sm:gap-1">
          <Link to="/docs" className="rounded-md px-2.5 py-2 text-muted-foreground transition-colors hover:text-foreground">{t('header.help')}</Link>
          <Link to="/blog" className="hidden rounded-md px-2.5 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block">{t('site.blog')}</Link>
          <LanguageSelector className="hidden rounded-md px-2.5 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block" />
        </nav>
        <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={t(resolved === 'dark' ? 'header.light' : 'header.dark')}>{resolved === 'dark' ? <Sun /> : <Moon />}</Button>
        <Button asChild size="sm"><Link to="/app">{t('site.open')}</Link></Button>
      </div>
    </header>
  );
}
