import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, FileUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ChartGlyph from '@/components/charts/ChartGlyph';
import Columns from '@/components/site/Columns';
import { ChartConfig, ChartType, DEFAULT_CHART_CONFIG, NEW_CHART_STYLE } from '@/types/chart';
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
    ...NEW_CHART_STYLE,
    type: type ?? (result ? suggestChartType(result.data) : 'bar'),
    title: untouched ? t('landing.sampleTitle') : '',
    subtitle: untouched ? t('landing.sampleSubtitle') : '',
  };
  const open = () => result && navigate('/app', { state: { chart: { data: result.data, config } } });

  const openFile = async (file: File) => {
    try {
      const source = await readFile(file);
      const { data } = interpret(source, {}, i18n.language, n => t('import.column', { n }));
      navigate('/app', { state: { chart: { data, config: { ...DEFAULT_CHART_CONFIG, ...NEW_CHART_STYLE, type: suggestChartType(data) } } } });
    } catch (e) {
      toast.error(t(`import.errors.${e instanceof ImportError ? e.code : 'unsupported'}`));
    }
  };

  const gaps = result ? result.report.missing + result.report.unreadable.length : 0;

  const rows = (result?.data.datasets[0].values ?? []).slice(0, 12);
  const status = error || (gaps > 0 ? t('import.missing', { count: gaps }) : result && t('import.summary', { rows: result.data.labels.length, count: result.data.datasets.length }));

  return (
    <div className="relative isolate px-4 pb-10 pt-32 sm:px-6 sm:pb-20 sm:pt-40">
      <Columns values={rows} />
      <div className="mx-auto grid max-w-[69rem] overflow-hidden rounded-2xl border bg-card shadow-float md:grid-cols-[minmax(17rem,2fr)_3fr]">
        <div className="flex min-w-0 flex-col border-b md:border-b-0 md:border-r">
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 border-b px-5 py-2">
            <label htmlFor="demo-table" className="text-sm font-medium">{t('landing.tableLabel')}</label>
            <p className="text-xs text-muted-foreground" role="status">{status}</p>
          </div>
          <textarea
            id="demo-table" rows={8} wrap="off" spellCheck={false}
            className="ruled min-h-72 flex-1 px-5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            style={{ tabSize: '9rem' }}
            value={shown}
            onChange={e => { setText(e.target.value); setType(null); }}
            onPaste={e => {
              const pasted = e.clipboardData.getData('text');
              // A whole table replaces the sample instead of landing in the middle of it.
              if (splitTable(pasted, '\t').length > 1) { e.preventDefault(); setText(pasted); setType(null); }
            }}
            onFocus={e => untouched && e.target.select()}
          />
          <div className="flex flex-col gap-2 border-t bg-muted p-4">
            <Button size="lg" className="w-full" disabled={!result} onClick={open}>{t('landing.continue')}<ArrowRight aria-hidden="true" /></Button>
            <Button variant="ghost" className="w-full" asChild>
              <label className="cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-ring">
                <FileUp aria-hidden="true" />{t('landing.file')}
                <input type="file" className="sr-only" accept=".csv,.tsv,.txt,.xlsx,.xls,.ods,.json" onChange={e => { if (e.target.files?.[0]) openFile(e.target.files[0]); e.target.value = ''; }} />
              </label>
            </Button>
          </div>
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex min-h-14 items-center gap-1 overflow-x-auto border-b px-3 py-2" role="group" aria-label={t('landing.typeLabel')}>
            {TYPES.map(value => (
              <button key={value} type="button" aria-pressed={config.type === value} onClick={() => setType(value)}
                className={`flex h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm transition-colors ${config.type === value ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground'}`}>
                <ChartGlyph type={value} className="h-4 w-6" />{t(`chartTypes.${value}`)}
              </button>
            ))}
          </div>
          <div className="h-96 p-5 sm:h-[29rem] sm:p-8">
            {ready && result && <Suspense fallback={null}><ChartRenderer data={result.data} config={config} /></Suspense>}
          </div>
        </div>
      </div>
    </div>
  );
}
