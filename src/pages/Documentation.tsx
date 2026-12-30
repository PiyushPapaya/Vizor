import { useTranslation } from 'react-i18next';
import TextPage from '@/components/site/TextPage';
import de from '@/content/docs.de.md?raw';
import en from '@/content/docs.en.md?raw';

export default function Documentation() {
  const { t, i18n } = useTranslation();
  return <TextPage title={t('docs.title')} description={t('docs.description')} path="/docs" markdown={i18n.language.startsWith('de') ? de : en} />;
}
