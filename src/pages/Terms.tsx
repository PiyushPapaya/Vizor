import { useTranslation } from 'react-i18next';
import TextPage from '@/components/site/TextPage';
import de from '@/content/terms.de.md?raw';
import en from '@/content/terms.en.md?raw';

export default function Terms() {
  const { t, i18n } = useTranslation();
  return <TextPage title={t('terms.title')} description={t('terms.description')} path="/terms" markdown={i18n.language.startsWith('de') ? de : en} />;
}
