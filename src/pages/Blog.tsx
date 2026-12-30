import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TextPage from '@/components/site/TextPage';

export const POSTS = ['choosing-right-chart-type', 'csv-to-chart-in-30-seconds', 'getting-started-with-data-visualization'] as const;

export default function Blog() {
  const { t } = useTranslation();
  return (
    <TextPage title={t('blog.title')} description={t('blog.intro')} path="/blog">
      <ul className="mt-10 max-w-3xl divide-y border-y">
        {POSTS.map(slug => (
          <li key={slug}>
            <Link to={`/blog/${slug}`} className="group block py-6">
              <h2 className="text-xl font-semibold tracking-tight group-hover:text-primary">{t(`blog.posts.${slug}.title`)}</h2>
              <p className="mt-1.5 text-muted-foreground">{t(`blog.posts.${slug}.text`)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </TextPage>
  );
}
