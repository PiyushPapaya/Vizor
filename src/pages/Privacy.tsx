import { useTranslation } from 'react-i18next';
import TextPage from '@/components/site/TextPage';
import de from '@/content/privacy.de.md?raw';
import en from '@/content/privacy.en.md?raw';

export default function Privacy() {
  const { t, i18n } = useTranslation();
  return <TextPage title={t('privacy.title')} description={t('privacy.description')} path="/privacy" markdown={i18n.language.startsWith('de') ? de : en} />;
}
