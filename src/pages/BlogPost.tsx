import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import TextPage from '@/components/site/TextPage';
import NotFound from './NotFound';
import { POSTS } from './Blog';

export default function BlogPost() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const [failed, setFailed] = useState(false);
  const known = POSTS.find(p => p === slug);
  const language = i18n.language.startsWith('de') ? 'de' : 'en';

  useEffect(() => {
    if (!known) return;
    let live = true;
    setFailed(false);
    fetch(`${import.meta.env.BASE_URL}blog/${known}.${language}.md`)
      .then(r => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(content => live && setText(content))
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [known, language]);

  if (!known) return <NotFound />;
  return (
    <TextPage title={t(`blog.posts.${known}.title`)} description={t(`blog.posts.${known}.text`)} path={`/blog/${known}`} markdown={failed ? t('blog.failed') : text}>
      <Button asChild className="mt-6"><Link to="/app">{t('site.open')}</Link></Button>
    </TextPage>
  );
}
