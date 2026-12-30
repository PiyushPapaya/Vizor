import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import TextPage from '@/components/site/TextPage';

export default function NotFound() {
  const { t } = useTranslation();
  // Every address is served by the same page, so search engines need to be told.
  useEffect(() => {
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);
  return (
    <TextPage title={t('notFound.title')} description={t('notFound.text')} path="/">
      <p className="mt-4 text-muted-foreground">{t('notFound.text')}</p>
      <div className="mt-6 flex gap-2">
        <Button asChild><Link to="/">{t('notFound.home')}</Link></Button>
        <Button asChild variant="outline"><Link to="/app">{t('site.open')}</Link></Button>
      </div>
    </TextPage>
  );
}
