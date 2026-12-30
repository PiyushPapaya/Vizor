import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PopoverAnchor } from '@radix-ui/react-popover';
import { Popover, PopoverContent } from '@/components/ui/popover';
import ChartRenderer, { type ChartEditing } from '@/components/charts/ChartRenderer';
import { useSize } from '@/hooks/useSize';
import { asExported, PADDING, SIZES, type Size } from '@/lib/formats';
import { colorOf, getPalette, toHex, type ColorTarget } from '@/lib/palette';
import { ChartConfig, ChartData, COLOR_SCHEMES } from '@/types/chart';

interface ChartStageProps {
  data: ChartData;
  config: ChartConfig;
  /** "free" fills the window; every other format is the exported picture, scaled to fit. */
  format: Size | 'free';
  onText: ChartEditing['onText'];
  onColor: (target: ColorTarget, color: string) => void;
}

/** The chart being worked on. Texts and colours can be changed right in it. */
export default function ChartStage({ data, config, format, onText, onColor }: ChartStageProps) {
  const { t } = useTranslation();
  const [room, available] = useSize();
  const [picked, setPicked] = useState<{ target: ColorTarget; anchor: { current: { getBoundingClientRect: () => DOMRect } } } | null>(null);

  const edit = useMemo<ChartEditing>(() => ({
    onText,
    onPick: (target, { x, y }) => setPicked({ target, anchor: { current: { getBoundingClientRect: () => new DOMRect(x, y, 0, 0) } } }),
  }), [onText]);

  const color = picked && toHex(colorOf(data, config, picked.target));
  // Own colours can repeat or run out, so the standard ones stay on offer.
  const choices = config.colorScheme === 'custom' ? [...getPalette(config), ...COLOR_SCHEMES.modern] : getPalette(config);
  const exported = useMemo(() => asExported(config), [config]);
  const [width, height] = format === 'free' ? [0, 0] : SIZES[format];
  const scale = format === 'free' ? 1 : Math.min(available.width / width, available.height / height);

  return (
    <div ref={room} className="grid h-full w-full place-items-center overflow-hidden">
      {format === 'free' ? (
        <ChartRenderer data={data} config={config} edit={edit} />
      ) : scale > 0 && (
        <div data-page={format} className="overflow-hidden rounded-sm bg-card shadow-sheet ring-1 ring-border" style={{ width: width * scale, height: height * scale }}>
          <div style={{
            width, height, padding: PADDING, transform: `scale(${scale})`, transformOrigin: '0 0',
            backgroundColor: config.backgroundColor === 'transparent' ? undefined : config.backgroundColor,
          }}>
            <ChartRenderer data={data} config={exported} edit={edit} />
          </div>
        </div>
      )}

      {picked && color && (
        <Popover open onOpenChange={open => !open && setPicked(null)}>
          <PopoverAnchor virtualRef={picked.anchor} />
          <PopoverContent className="w-56 rounded-xl p-3 shadow-float" sideOffset={8} aria-label={t('chart.changeColor', { name: picked.target.name })}>
            <p className="truncate text-sm font-medium">{picked.target.name}</p>
            <div className="mt-2.5 grid grid-cols-8 gap-1.5">
              {[...new Set(choices.map(toHex))].slice(0, 16).map(option => (
                <button key={option} type="button" aria-label={option} aria-pressed={option === color} style={{ backgroundColor: option }}
                  className="aspect-square rounded-md ring-offset-2 ring-offset-popover aria-pressed:ring-2 aria-pressed:ring-foreground"
                  onClick={() => { onColor(picked.target, option); setPicked(null); }} />
              ))}
            </div>
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 border-t pt-3 text-sm">
              {t('chart.ownColor')}
              <input type="color" value={color} onChange={e => onColor(picked.target, e.target.value)} className="h-7 w-10 cursor-pointer rounded border border-input bg-card" />
            </label>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
