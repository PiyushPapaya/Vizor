import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileUp, Globe, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ChartThumb from '@/components/charts/ChartThumb';
import { getExamples, type Example } from '@/lib/examples';
import { Project } from '@/types/chart';
import { cn } from '@/lib/utils';

export const FILE_TYPES = '.csv,.tsv,.txt,.xlsx,.xls,.ods,.json';

const tile = 'block w-full overflow-hidden rounded-xl border bg-card text-left shadow-sheet transition hover:-translate-y-0.5 hover:border-input hover:shadow-float';

interface StartScreenProps {
  recent: Project[];
  onText: (text: string) => void;
  onFile: (file: File) => void;
  onExample: (example: Example) => void;
  onOpen: (project: Project) => void;
  onWeb: () => void;
  onEmptyTable: () => void;
}

export default function StartScreen({ recent, onText, onFile, onExample, onOpen, onWeb, onEmptyTable }: StartScreenProps) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <main className="flex-1 overflow-y-auto"
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}
    >
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:pt-14">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{t('start.title')}</h1>
        <p className="mt-2 max-w-[64ch] text-muted-foreground">{t('start.intro')}</p>

        <form onSubmit={e => { e.preventDefault(); if (text.trim()) onText(text); }}
          className={cn('mt-7 overflow-hidden rounded-2xl border bg-card shadow-float transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring', dragging && 'border-primary bg-primary/5 ring-1 ring-primary')}>
          <label htmlFor="paste" className="sr-only">{t('start.pasteLabel')}</label>
          <textarea
            id="paste"
            autoFocus={window.matchMedia('(pointer: fine)').matches}
            rows={6}
            wrap="off"
            spellCheck={false}
            className="ruled block w-full px-5"
            style={{ tabSize: '8rem' }}
            placeholder={dragging ? t('start.drop') : t('start.placeholder')}
            value={text}
            onChange={e => setText(e.target.value)}
            onPaste={e => {
              const pasted = e.clipboardData.getData('text');
              if (!text && pasted.includes('\n')) { e.preventDefault(); onText(pasted); }
            }}
          />
          <div className="flex flex-wrap items-center gap-2 border-t bg-muted p-3">
            {text.trim() && <Button type="submit">{t('start.create')}</Button>}
            <Button type="button" variant={text.trim() ? 'outline' : 'default'} onClick={() => fileInput.current?.click()}>
              <FileUp aria-hidden="true" />{t('start.file')}
            </Button>
            <Button type="button" variant="outline" onClick={onWeb}><Globe aria-hidden="true" />{t('start.web')}</Button>
            <Button type="button" variant="outline" onClick={onEmptyTable}><Table2 aria-hidden="true" />{t('start.type')}</Button>
          </div>
          <input ref={fileInput} type="file" accept={FILE_TYPES} className="hidden" tabIndex={-1} aria-hidden="true"
            onChange={e => { if (e.target.files?.[0]) onFile(e.target.files[0]); e.target.value = ''; }} />
        </form>
        <p className="mt-3 text-sm text-muted-foreground">{t('start.privacy')}</p>

        {recent.length > 0 && (
          <section className="mt-12">
            <h2 className="font-semibold tracking-tight">{t('start.recent')}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {recent.map(p => (
                <li key={p.id}>
                  <button type="button" onClick={() => onOpen(p)} className={tile}>
                    <ChartThumb data={p.data} config={p.config} className="block h-24 px-4 pt-4" />
                    <span className="mt-3 block border-t px-4 py-3">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t(`chartTypes.${p.config.type}`)}, {new Date(p.updatedAt).toLocaleDateString(i18n.language)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-12">
          <h2 className="font-semibold tracking-tight">{t('start.examples')}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {getExamples(i18n.language).map(example => (
              <li key={example.id}>
                <button type="button" data-example={example.id} onClick={() => onExample(example)} className={tile}>
                  <ChartThumb data={example.data} config={example.config} className="block h-32 px-5 pt-5" />
                  <span className="mt-4 block border-t px-5 py-3">
                    <span className="block truncate text-sm font-medium">{example.config.title}</span>
                    <span className="text-xs text-muted-foreground">{t(`chartTypes.${example.config.type}`)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
