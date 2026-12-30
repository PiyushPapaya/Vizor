import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Text in the chart that turns into a field when clicked. Enter or leaving saves, Escape restores. */
export default function EditableText({ value, label, placeholder, onCommit }: {
  value: string; label: string; placeholder?: string; onCommit: (value: string) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);

  if (draft === null) {
    return (
      <button type="button" aria-label={t('chart.changeText', { label, text: value })} title={t('chart.clickToEdit')} onClick={() => setDraft(value)}
        className={`-mx-1 max-w-full cursor-text rounded px-1 text-left hover:bg-accent ${value ? '' : 'font-medium text-muted-foreground'}`}>
        {value || placeholder}
      </button>
    );
  }
  return (
    <input autoFocus aria-label={label} value={draft} placeholder={placeholder}
      className="-mx-1 block w-full min-w-0 rounded bg-accent px-1 outline-none ring-2 ring-ring placeholder:text-muted-foreground"
      style={{ font: 'inherit' }}
      onFocus={e => e.target.select()}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => {
        if (!cancelled.current && draft.trim() !== value) onCommit(draft.trim());
        cancelled.current = false;
        setDraft(null);
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') cancelled.current = true;
        if (e.key === 'Escape' || e.key === 'Enter') e.currentTarget.blur();
      }} />
  );
}
