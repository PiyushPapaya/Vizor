import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, SelectField } from '@/components/fields';
import { REPO_URL } from '@/lib/site';

export default function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState('bug');
  const [text, setText] = useState('');
  const title = `${t(`feedback.kinds.${kind}`)}: ${text.trim().split('\n')[0].slice(0, 70)}`;
  const href = `${REPO_URL}/issues/new?${new URLSearchParams({ title, body: text.trim() })}`;

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('feedback.title')}</DialogTitle>
          <DialogDescription>{t('feedback.intro')}</DialogDescription>
        </DialogHeader>
        <SelectField label={t('feedback.kind')} value={kind} onChange={setKind}
          options={['bug', 'idea', 'question'].map(k => ({ value: k, label: t(`feedback.kinds.${k}`) }))} />
        <Field label={t('feedback.text')} hint={t('feedback.public')}>
          {id => <textarea id={id} rows={5} className="field" value={text} onChange={e => setText(e.target.value)} />}
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          {text.trim()
            ? <Button asChild><a href={href} target="_blank" rel="noreferrer" onClick={onClose}>{t('feedback.send')}<ExternalLink aria-hidden="true" /></a></Button>
            : <Button disabled>{t('feedback.send')}</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
