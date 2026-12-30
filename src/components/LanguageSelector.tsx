import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '@/lib/i18n';

/** Two languages need no menu: the button names the other one. */
export const useOtherLanguage = () => {
  const { i18n } = useTranslation();
  const other = LANGUAGES.find(l => !i18n.language.startsWith(l.code)) ?? LANGUAGES[0];
  return { ...other, select: () => { i18n.changeLanguage(other.code); } };
};

export function LanguageSelector({ className }: { className?: string }) {
  const other = useOtherLanguage();
  return <button type="button" lang={other.code} className={className} onClick={other.select}>{other.nativeName}</button>;
}
