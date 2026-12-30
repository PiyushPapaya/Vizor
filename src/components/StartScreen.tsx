import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileUp, Globe, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getExamples, type Example } from '@/lib/examples';
import { Project } from '@/types/chart';
import { cn } from '@/lib/utils';

export const FILE_TYPES = '.csv,.tsv,.txt,.xlsx,.xls,.ods,.json';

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
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_17rem] lg:py-14">
        <section>
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">{t('start.title')}</h1>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">{t('start.intro')}</p>

          <form className="mt-6" onSubmit={e => { e.preventDefault(); if (text.trim()) onText(text); }}>
            <label htmlFor="paste" className="sr-only">{t('start.pasteLabel')}</label>
            <textarea
              id="paste"
              autoFocus={window.matchMedia('(pointer: fine)').matches}
              rows={9}
              wrap="off"
              spellCheck={false}
              className={cn('field w-full resize-y rounded-lg p-4 leading-relaxed shadow-sheet', dragging && 'border-primary bg-accent')}
              placeholder={dragging ? t('start.drop') : t('start.placeholder')}
              value={text}
              onChange={e => setText(e.target.value)}
              onPaste={e => {
                const pasted = e.clipboardData.getData('text');
                if (!text && pasted.includes('\n')) { e.preventDefault(); onText(pasted); }
              }}
            />
            <div className="mt-3 flex flex-wrap gap-2">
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
        </section>

        <aside className="space-y-8">
          {recent.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold">{t('start.recent')}</h2>
              <ul className="mt-2 divide-y border-y">
                {recent.map(p => (
                  <li key={p.id}>
                    <button type="button" onClick={() => onOpen(p)} className="flex w-full flex-col py-2.5 text-left text-sm hover:text-primary">
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="text-xs text-muted-foreground">{t(`chartTypes.${p.config.type}`)}, {new Date(p.updatedAt).toLocaleDateString(i18n.language)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="text-sm font-semibold">{t('start.examples')}</h2>
            <ul className="mt-2 divide-y border-y">
              {getExamples(i18n.language).map(example => (
                <li key={example.id}>
                  <button type="button" data-example={example.id} onClick={() => onExample(example)} className="flex w-full flex-col py-2.5 text-left text-sm hover:text-primary">
                    <span className="font-medium">{example.config.title}</span>
                    <span className="text-xs text-muted-foreground">{t(`chartTypes.${example.config.type}`)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
