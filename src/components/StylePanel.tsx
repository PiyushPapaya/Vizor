import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Field, NumberField, RangeField, SelectField, TextField, ToggleField } from '@/components/fields';
import { ChartAnnotation, ChartConfig, ChartData, COLOR_SCHEMES, DEFAULT_CHART_CONFIG, NEW_CHART_STYLE } from '@/types/chart';
import { SINGLE_SERIES_TYPES } from '@/lib/chart-suggest';
import { getPalette, toHex } from '@/lib/palette';
import { generateId } from '@/lib/table-import';
import { cn } from '@/lib/utils';

interface StylePanelProps {
  data: ChartData;
  config: ChartConfig;
  onChange: (patch: Partial<ChartConfig>) => void;
  more: boolean;
  onMore: (more: boolean) => void;
}

const SCHEMES = Object.keys(COLOR_SCHEMES) as (keyof typeof COLOR_SCHEMES)[];
const COMMON_SCHEMES: typeof SCHEMES = ['modern', 'monochrome', 'ocean', 'earth'];

export default function StylePanel({ data, config, onChange, more, onMore }: StylePanelProps) {
  const { t } = useTranslation();
  const type = config.type;
  const isPie = type === 'pie' || type === 'donut';
  const hasAxes = !isPie && !['radar', 'radialBar', 'funnel', 'treemap'].includes(type);
  const isBar = ['bar', 'barHorizontal', 'composed', 'waterfall'].includes(type);
  const isLine = ['line', 'area', 'composed'].includes(type);
  const colorsByRow = SINGLE_SERIES_TYPES.includes(type) && type !== 'waterfall';
  const palette = getPalette(config);
  const options = (name: string, values: string[]) => values.map(value => ({ value, label: t(`style.${name}.${value}`) }));

  const current = config.colorScheme ?? 'default';
  // The palette in use is always in sight, even when it is not one of the common four.
  const inSight = SCHEMES.filter(name => COMMON_SCHEMES.includes(name) || name === current);
  const schemes = (names: typeof SCHEMES) => (
    <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t('style.scheme')}>
      {names.map(name => (
        <button key={name} type="button" data-scheme={name} aria-pressed={current === name} onClick={() => onChange({ colorScheme: name })}
          className={cn('rounded-lg border p-2 text-left text-xs transition-colors', names.length % 2 === 1 && 'last:col-span-2', current === name ? 'border-primary ring-1 ring-primary' : 'hover:border-input')}>
          <span className="flex h-5 overflow-hidden rounded" aria-hidden="true">
            {COLOR_SCHEMES[name].slice(0, 6).map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
          </span>
          <span className="mt-1.5 block">{t(`style.schemes.${name}`)}</span>
        </button>
      ))}
    </div>
  );

  const setAnnotation = (id: string, patch: Partial<ChartAnnotation>) =>
    onChange({ annotations: (config.annotations ?? []).map(a => (a.id === id ? { ...a, ...patch } : a)) });

  const section = (value: string, children: ReactNode) => (
    <AccordionItem value={value}>
      <AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">{t(`style.${value}`)}</AccordionTrigger>
      <AccordionContent className="space-y-3 px-0.5 pb-5 pt-1">{children}</AccordionContent>
    </AccordionItem>
  );

  return (
    <div>
      <div className="space-y-3 px-0.5 pt-1">
        <TextField label={t('style.title')} value={config.title} onChange={title => onChange({ title })} placeholder={t('style.titleHint')} />
        <TextField label={t('style.subtitle')} value={config.subtitle ?? ''} onChange={subtitle => onChange({ subtitle })} placeholder={t('style.subtitleHint')} />
        <TextField label={t('chart.source')} value={config.source ?? ''} onChange={source => onChange({ source })} placeholder={t('style.sourceHint')} />
      </div>

      <div className="mt-5 space-y-2 px-0.5">
        <h2 className="text-xs font-medium text-muted-foreground">{t('style.scheme')}</h2>
        {schemes(inSight)}
      </div>

      <div className="mt-4 space-y-1 px-0.5">
        <ToggleField label={t('style.dataLabels')} checked={config.showDataLabels ?? isPie} onChange={showDataLabels => onChange({ showDataLabels })} />
        <ToggleField label={t('style.legend')} checked={config.showLegend} onChange={showLegend => onChange({ showLegend })} />
        {['bar', 'barHorizontal', 'area'].includes(type) && data.datasets.length > 1 && (
          <ToggleField label={t('style.stacked')} checked={!!config.stacked} onChange={stacked => onChange({ stacked })} />
        )}
        {isLine && <ToggleField label={t('style.smooth')} checked={!!config.smooth} onChange={smooth => onChange({ smooth })} />}
        <div className="space-y-3 pt-2">
          <SelectField label={t('style.format')} value={config.axisFormat ?? 'number'} onChange={v => onChange({ axisFormat: v as ChartConfig['axisFormat'] })}
            options={options('formats', ['number', 'currency', 'percent', 'compact'])} />
          {config.axisFormat === 'currency' && (
            <TextField label={t('style.currency')} value={config.axisCurrency ?? '€'} onChange={v => onChange({ axisCurrency: v.slice(0, 5) })} />
          )}
        </div>
      </div>

      <Button variant="outline" className="mt-6 w-full justify-between" aria-expanded={more} onClick={() => onMore(!more)}>
        {t('style.more')}<ChevronDown className={cn('transition-transform', more && 'rotate-180')} aria-hidden="true" />
      </Button>

      {more && <Accordion type="multiple" className="mt-2">
        {section('colors', <>
          {schemes(SCHEMES.filter(name => !inSight.includes(name)))}
          {(colorsByRow || type === 'waterfall') && (
            <Field label={t('style.ownColors')} hint={t('style.ownColorsHint')}>
              {id => (
                <div id={id} className="flex flex-wrap gap-1.5">
                  {palette.slice(0, 8).map((color, i) => (
                    <input key={i} type="color" aria-label={t('style.colorN', { n: i + 1 })} value={toHex(color)}
                      className="h-8 w-8 cursor-pointer rounded border border-input bg-card p-0.5"
                      onChange={e => onChange({ colorScheme: 'custom', customColors: palette.map((c, j) => (j === i ? e.target.value : toHex(c))) })} />
                  ))}
                </div>
              )}
            </Field>
          )}
          <div className="flex items-end gap-2">
            <Field label={t('style.background')}>
              {id => (
                <input id={id} type="color" className="h-9 w-14 cursor-pointer rounded border border-input bg-card p-0.5"
                  value={config.backgroundColor === 'transparent' ? '#ffffff' : toHex(config.backgroundColor)} onChange={e => onChange({ backgroundColor: e.target.value })} />
              )}
            </Field>
            {config.backgroundColor !== 'transparent' && <Button variant="ghost" size="sm" onClick={() => onChange({ backgroundColor: 'transparent' })}>{t('style.noBackground')}</Button>}
          </div>
        </>)}

        {section('numbers', <>
          <SelectField label={t('style.decimals')} value={String(config.axisDecimals ?? 'auto')} onChange={v => onChange({ axisDecimals: v === 'auto' ? undefined : Number(v) })}
            options={[{ value: 'auto', label: t('style.auto') }, ...['0', '1', '2', '3'].map(v => ({ value: v, label: v }))]} />
          {isPie && (
            <div className="grid grid-cols-2 gap-2">
              <SelectField label={t('style.labelShows')} value={config.dataLabelFormat === 'value' ? 'value' : 'percent'}
                onChange={v => onChange({ dataLabelFormat: v as 'value' | 'percent' })} options={options('labelContent', ['percent', 'value'])} />
              <SelectField label={t('style.labelPlace')} value={config.pieLabelPosition === 'outside' ? 'outside' : 'inside'}
                onChange={v => onChange({ pieLabelPosition: v as 'inside' | 'outside' })} options={options('labelPlaces', ['inside', 'outside'])} />
            </div>
          )}
        </>)}

        {hasAxes && section('axes', <>
          <ToggleField label={t('style.showX')} checked={config.showXAxis !== false} onChange={showXAxis => onChange({ showXAxis })} />
          <ToggleField label={t('style.showY')} checked={config.showYAxis !== false} onChange={showYAxis => onChange({ showYAxis })} />
          <ToggleField label={t('style.grid')} checked={config.showGrid} onChange={showGrid => onChange({ showGrid })} />
          <div className="grid grid-cols-2 gap-2">
            <TextField label={t('style.xTitle')} value={config.xAxisLabel} onChange={xAxisLabel => onChange({ xAxisLabel })} />
            <TextField label={t('style.yTitle')} value={config.yAxisLabel} onChange={yAxisLabel => onChange({ yAxisLabel })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={t('style.min')} value={config.yAxisMin} placeholder={t('style.auto')} onChange={yAxisMin => onChange({ yAxisMin })} />
            <NumberField label={t('style.max')} value={config.yAxisMax} placeholder={t('style.auto')} onChange={yAxisMax => onChange({ yAxisMax })} />
            <SelectField label={t('style.gridStyle')} value={config.gridType === 'none' ? 'solid' : config.gridType ?? 'solid'} disabled={!config.showGrid}
              onChange={v => onChange({ gridType: v as ChartConfig['gridType'] })} options={options('gridTypes', ['solid', 'dashed', 'dotted'])} />
            <SelectField label={t('style.rotation')} value={String(config.xAxisRotation ?? 'auto')} onChange={v => onChange({ xAxisRotation: v === 'auto' ? undefined : Number(v) })}
              options={[{ value: 'auto', label: t('style.auto') }, { value: '0', label: '0°' }, { value: '-40', label: '40°' }, { value: '-90', label: '90°' }]} />
          </div>
        </>)}

        {section('look', <>
          {config.showLegend && (
            <SelectField label={t('style.legendPlace')} value={config.legendPosition ?? 'top'} onChange={v => onChange({ legendPosition: v as ChartConfig['legendPosition'] })}
              options={options('places', ['top', 'bottom', 'left', 'right'])} />
          )}
          <RangeField label={t('style.fontSize')} value={config.fontSize ?? 12} min={10} max={20} unit=" px" onChange={fontSize => onChange({ fontSize })} />
          {(isLine || type === 'radar') && <RangeField label={t('style.lineWidth')} value={config.strokeWidth ?? 2} min={1} max={6} step={0.5} unit=" px" onChange={strokeWidth => onChange({ strokeWidth })} />}
          {['line', 'composed'].includes(type) && (
            <SelectField label={t('style.points')} value={config.pointStyle ?? 'circle'} onChange={v => onChange({ pointStyle: v as ChartConfig['pointStyle'] })}
              options={options('pointStyles', ['circle', 'square', 'diamond', 'triangle', 'none'])} />
          )}
          {type === 'area' && <RangeField label={t('style.fill')} value={config.fillOpacity ?? 30} min={5} max={100} step={5} unit=" %" onChange={fillOpacity => onChange({ fillOpacity })} />}
          {isBar && (
            <>
              <RangeField label={t('style.corner')} value={config.barRadius ?? 4} min={0} max={16} unit=" px" onChange={barRadius => onChange({ barRadius })} />
              <RangeField label={t('style.gap')} value={config.barCategoryGap ?? 20} min={0} max={config.fitted ? 45 : 60} step={5} unit=" %" onChange={barCategoryGap => onChange({ barCategoryGap })} />
            </>
          )}
          {type === 'donut' && <RangeField label={t('style.hole')} value={Math.max(config.pieInnerRadius || 0, 55)} min={55} max={85} step={5} unit=" %" onChange={pieInnerRadius => onChange({ pieInnerRadius })} />}
          {isPie && <RangeField label={t('style.startAngle')} value={config.pieStartAngle ?? 0} min={0} max={360} step={15} unit="°" onChange={pieStartAngle => onChange({ pieStartAngle })} />}
          <Button variant="outline" size="sm" className="w-full" onClick={() => {
            const { id, name, type: keep, title, xAxisLabel, yAxisLabel } = config;
            // Undefined values clear the optional settings when merged.
            const cleared = Object.fromEntries(Object.keys(config).map(k => [k, undefined]));
            onChange({ ...cleared, ...DEFAULT_CHART_CONFIG, ...NEW_CHART_STYLE, id, name, type: keep, title, subtitle: config.subtitle, source: config.source, seriesId: config.seriesId, annotations: config.annotations, xAxisLabel, yAxisLabel });
          }}>{t('style.reset')}</Button>
        </>)}

        {hasAxes && type !== 'scatter' && type !== 'bubble' && type !== 'waterfall' && section('marks', <>
          <p className="text-xs text-muted-foreground">{t('style.marksHint')}</p>
          {(config.annotations ?? []).map(note => (
            <div key={note.id} className="space-y-2 rounded-md border p-2.5">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1"><TextField label={t('style.markText')} value={note.label} onChange={label => setAnnotation(note.id, { label })} /></div>
                <input type="color" aria-label={t('style.markColor')} value={toHex(note.color)} onChange={e => setAnnotation(note.id, { color: e.target.value })}
                  className="h-9 w-9 shrink-0 cursor-pointer rounded border border-input bg-card p-0.5" />
                <Button variant="ghost" size="icon" aria-label={t('style.removeMark', { name: note.label })}
                  onClick={() => onChange({ annotations: (config.annotations ?? []).filter(a => a.id !== note.id) })}><Trash2 /></Button>
              </div>
              {note.type === 'area' ? (
                <div className="grid grid-cols-2 gap-2">
                  <NumberField label={t('data.from')} value={note.y1} onChange={y1 => setAnnotation(note.id, { y1 })} />
                  <NumberField label={t('data.to')} value={note.y2} onChange={y2 => setAnnotation(note.id, { y2 })} />
                </div>
              ) : note.orientation === 'vertical' ? (
                <SelectField label={t('style.atRow')} value={note.category ?? ''} onChange={category => setAnnotation(note.id, { category })}
                  options={[...new Set(data.labels)].slice(0, 500).map(l => ({ value: l, label: l }))} />
              ) : (
                <NumberField label={t('style.atValue')} value={note.value} onChange={value => setAnnotation(note.id, { value })} />
              )}
            </div>
          ))}
          <div className="grid gap-2">
            {(['value', 'row', 'range'] as const).map(kind => (
              <Button key={kind} variant="outline" size="sm" className="justify-start" onClick={() => {
                const values = data.datasets.flatMap(ds => ds.values).filter((v): v is number => v !== null);
                const average = values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : 0;
                const note: ChartAnnotation = {
                  id: generateId(), type: kind === 'range' ? 'area' : 'line', color: '#C2377B', visible: true, strokeDasharray: '5 5',
                  label: t(`style.markDefault.${kind}`), orientation: kind === 'row' ? 'vertical' : 'horizontal',
                  ...(kind === 'value' ? { value: average } : kind === 'row' ? { category: data.labels[Math.floor(data.labels.length / 2)] } : { y1: Math.round(average * 0.9), y2: Math.round(average * 1.1) }),
                };
                onChange({ annotations: [...(config.annotations ?? []), note] });
              }}><Plus aria-hidden="true" />{t(`style.addMark.${kind}`)}</Button>
            ))}
          </div>
        </>)}
      </Accordion>}
    </div>
  );
}
