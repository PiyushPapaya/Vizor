import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Copy, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SelectField } from '@/components/fields';
import ChartRenderer from '@/components/charts/ChartRenderer';
import { ChartConfig, ChartData } from '@/types/chart';
import { chartToSvg, download, fileNameFrom, pngToPdf, svgToPng, withFont } from '@/lib/chart-export';
import { trackEvent } from '@/lib/analytics';

interface ExportDialogProps {
  data: ChartData;
  config: ChartConfig;
  onClose: () => void;
}

const SIZES = { slide: [1280, 720], document: [960, 600], square: [900, 900], wide: [1200, 480], portrait: [800, 1000] } as const;
type Size = keyof typeof SIZES;
const PADDING = 32;
const GROUND = { light: '#FFFFFF', dark: '#0F2026' };

export default function ExportDialog({ data, config, onClose }: ExportDialogProps) {
  const { t, i18n } = useTranslation();
  const [size, setSize] = useState<Size>('slide');
  const [look, setLook] = useState<'light' | 'dark' | 'transparent'>('light');
  const [scale, setScale] = useState('2');
  const [svg, setSvg] = useState('');
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [width, height] = SIZES[size];
  const own = config.backgroundColor !== 'transparent' ? config.backgroundColor : null;
  const ground = own ?? (look === 'transparent' ? null : GROUND[look]);

  // The preview is the exported picture itself, taken from a full-size chart drawn out of sight.
  useEffect(() => {
    let live = true;
    const timer = setTimeout(async () => {
      const root = stage.current?.firstElementChild as HTMLElement | null;
      if (!root) return;
      const next = chartToSvg(root, ground, PADDING);
      const image = await withFont(next);
      if (!live) return;
      setSvg(next);
      setPreview(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(image)}`);
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [size, look, ground, data, config, i18n.language]);

  const fileName = fileNameFrom(config.title || config.name, t('export.fileName'));

  const run = async (action: () => Promise<void>, kind: string) => {
    setBusy(true);
    try {
      await action();
      trackEvent('chart_exported', { format: kind });
    } catch {
      toast.error(t('export.failed'));
    } finally {
      setBusy(false);
    }
  };
  const png = () => svgToPng(svg, Number(scale));

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t('export.title')}</DialogTitle>
          <DialogDescription>{t('export.intro')}</DialogDescription>
        </DialogHeader>

        <div aria-hidden="true" className="pointer-events-none fixed left-[-10000px] top-0" ref={stage}>
          <div className={look === 'dark' ? 'dark' : 'light'} style={{ width: width - PADDING * 2, height: height - PADDING * 2 }}>
            <ChartRenderer data={data} config={{ ...config, fontSize: (config.fontSize ?? 12) + 4 }} still />
          </div>
        </div>

        <div className="grid min-w-0 gap-5 md:grid-cols-[1fr_15rem]">
          <div className="grid min-h-48 min-w-0 place-items-center rounded-md border p-3" style={{ background: 'repeating-conic-gradient(hsl(var(--muted)) 0 25%, hsl(var(--card)) 0 50%) 0 0/16px 16px' }}>
            {preview && <img data-export-preview src={preview} alt={t('export.preview')} width={width} height={height} className="h-auto max-h-[55dvh] w-auto max-w-full shadow-sheet" />}
          </div>
          <div className="space-y-3">
            <SelectField label={t('export.size')} value={size} onChange={v => setSize(v as Size)}
              options={(Object.keys(SIZES) as Size[]).map(s => ({ value: s, label: t(`export.sizes.${s}`) }))} />
            {!own && (
              <SelectField label={t('export.look')} value={look} onChange={v => setLook(v as typeof look)}
                options={(['light', 'dark', 'transparent'] as const).map(l => ({ value: l, label: t(`export.looks.${l}`) }))} />
            )}
            <SelectField label={t('export.resolution')} value={scale} onChange={setScale}
              options={['1', '2', '3'].map(s => ({ value: s, label: `${width * Number(s)} × ${height * Number(s)} px` }))} />
            <div className="grid gap-2 pt-2">
              <Button disabled={!svg || busy} onClick={() => run(async () => download(await png(), `${fileName}.png`), 'png')}><Download aria-hidden="true" />PNG</Button>
              <Button variant="outline" disabled={!svg || busy} onClick={() => run(async () => {
                // Safari only accepts the promise, not the finished picture.
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
                toast.success(t('export.copied'));
              }, 'clipboard')}><Copy aria-hidden="true" />{t('export.copy')}</Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" disabled={!svg || busy} onClick={() => run(async () => download(new Blob([svg], { type: 'image/svg+xml' }), `${fileName}.svg`), 'svg')}>SVG</Button>
                <Button variant="outline" disabled={!svg || busy} onClick={() => run(async () => download(await pngToPdf(await svgToPng(svg, 3), config.title), `${fileName}.pdf`), 'pdf')}>PDF</Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{t('export.hint')}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
