import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ChartThumb from '@/components/charts/ChartThumb';
import { ChartConfig } from '@/types/chart';
import { getExamples, type Example } from '@/lib/examples';
import { getStyles, removeStyle, type SavedStyle } from '@/lib/saved-styles';

interface GalleryDialogProps {
  hasChart: boolean;
  onExample: (example: Example) => void;
  onStyle: (config: Partial<ChartConfig>) => void;
  onClose: () => void;
}

export default function GalleryDialog({ hasChart, onExample, onStyle, onClose }: GalleryDialogProps) {
  const { t, i18n } = useTranslation();
  const [styles, setStyles] = useState<SavedStyle[]>(getStyles);

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t('gallery.title')}</DialogTitle>
          <DialogDescription>{t('gallery.intro')}</DialogDescription>
        </DialogHeader>

        {styles.length > 0 && (
          <section>
            <h3 className="text-sm font-semibold">{t('gallery.styles')}</h3>
            <ul className="mt-2 divide-y border-y">
              {styles.map(style => (
                <li key={style.id} className="flex items-center gap-2 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-sm">{style.name} <span className="text-muted-foreground">({t(`chartTypes.${style.config.type ?? 'bar'}`)})</span></span>
                  <Button size="sm" variant="outline" disabled={!hasChart} onClick={() => onStyle(style.config)}>{t('gallery.apply')}</Button>
                  <Button size="icon" variant="ghost" aria-label={t('gallery.remove', { name: style.name })} onClick={() => { removeStyle(style.id); setStyles(getStyles()); }}><Trash2 /></Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="text-sm font-semibold">{t('start.examples')}</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {getExamples(i18n.language).map(example => (
              <button key={example.id} type="button" onClick={() => onExample(example)} className="rounded-xl border bg-card p-4 text-left transition-colors hover:border-input hover:bg-accent">
                <ChartThumb data={example.data} config={example.config} className="block h-32" />
                <span className="mt-3 block text-sm font-medium">{example.config.title}</span>
              </button>
            ))}
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}
