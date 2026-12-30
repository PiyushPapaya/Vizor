import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChartConfig, ChartType, DEFAULT_CHART_CONFIG } from '@/types/chart';
import { suggestChartType } from '@/lib/chart-suggest';
import { ImportError, interpret, readFile, readText, splitTable } from '@/lib/table-import';
import { toast } from 'sonner';

const ChartRenderer = lazy(() => import('@/components/charts/ChartRenderer'));
const TYPES: ChartType[] = ['bar', 'barHorizontal', 'line', 'area', 'donut'];

/** The tool itself, in small: what stands in the table is what the figure shows. */
export default function PasteDemo() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [text, setText] = useState<string | null>(null);
  const [type, setType] = useState<ChartType | null>(null);
  const [ready, setReady] = useState(false);
  const sample = t('landing.sample');
  const shown = text ?? sample;
  const deferred = useDeferredValue(shown);

  // The chart library is large; the page itself should be there first.
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 50);
    return () => window.clearTimeout(id);
  }, []);

  const { result, error } = useMemo(() => {
    try {
      return { result: interpret(readText(deferred, ''), {}, i18n.language, n => t('import.column', { n })), error: '' };
    } catch (e) {
      return { result: null, error: t(`import.errors.${e instanceof ImportError ? e.code : 'unsupported'}`) };
    }
  }, [deferred, i18n.language, t]);

  const untouched = text === null;
  const config: ChartConfig = {
    ...DEFAULT_CHART_CONFIG,
    type: type ?? (result ? suggestChartType(result.data) : 'bar'),
    title: untouched ? t('landing.sampleTitle') : '',
    subtitle: untouched ? t('landing.sampleSubtitle') : '',
  };
  const open = () => result && navigate('/app', { state: { chart: { data: result.data, config } } });

  const openFile = async (file: File) => {
    try {
      const source = await readFile(file);
      const { data } = interpret(source, {}, i18n.language, n => t('import.column', { n }));
      navigate('/app', { state: { chart: { data, config: { ...DEFAULT_CHART_CONFIG, type: suggestChartType(data) } } } });
    } catch (e) {
      toast.error(t(`import.errors.${e instanceof ImportError ? e.code : 'unsupported'}`));
    }
  };

  const gaps = result ? result.report.missing + result.report.unreadable.length : 0;

  return (
    <div className="grid overflow-hidden rounded-lg border bg-card shadow-sheet md:grid-cols-[minmax(17rem,2fr)_3fr]">
      <div className="flex flex-col border-b p-4 sm:p-6 md:border-b-0 md:border-r">
        <label htmlFor="demo-table" className="text-sm font-semibold">{t('landing.tableLabel')}</label>
        <textarea
          id="demo-table" rows={9} wrap="off" spellCheck={false}
          className="field mt-2 min-h-48 flex-1 resize-none leading-relaxed"
          style={{ tabSize: '7rem' }}
          value={shown}
          onChange={e => { setText(e.target.value); setType(null); }}
          onPaste={e => {
            const pasted = e.clipboardData.getData('text');
            // A whole table replaces the sample instead of landing in the middle of it.
            if (splitTable(pasted, '\t').length > 1) { e.preventDefault(); setText(pasted); setType(null); }
          }}
          onFocus={e => untouched && e.target.select()}
        />
        <p className="mt-2 min-h-10 text-xs text-muted-foreground" role="status">
          {error || (gaps > 0 ? t('import.missing', { count: gaps }) : result && t('import.summary', { rows: result.data.labels.length, count: result.data.datasets.length }))}
        </p>
        <Button size="lg" className="mt-2 w-full" disabled={!result} onClick={open}>{t('landing.continue')}<ArrowRight aria-hidden="true" /></Button>
        <Button variant="ghost" className="mt-2 w-full" asChild>
          <label className="cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-ring">
            <FileUp aria-hidden="true" />{t('landing.file')}
            <input type="file" className="sr-only" accept=".csv,.tsv,.txt,.xlsx,.xls,.ods,.json" onChange={e => { if (e.target.files?.[0]) openFile(e.target.files[0]); e.target.value = ''; }} />
          </label>
        </Button>
      </div>
      <div className="flex min-w-0 flex-col p-4 sm:p-6">
        <div className="h-80 sm:h-96">
          {ready && result && <Suspense fallback={null}><ChartRenderer data={result.data} config={config} /></Suspense>}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5 border-t pt-4" role="group" aria-label={t('landing.typeLabel')}>
          {TYPES.map(value => (
            <button key={value} type="button" aria-pressed={config.type === value} onClick={() => setType(value)}
              className={`min-h-9 rounded-md border px-3 text-sm transition-colors ${config.type === value ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-input hover:bg-accent'}`}>
              {t(`chartTypes.${value}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
