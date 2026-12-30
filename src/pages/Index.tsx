import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import AppHeader, { type HeaderDialog } from '@/components/layout/AppHeader';
import StartScreen from '@/components/StartScreen';
import DataPanel, { applyFilter, type RowFilter } from '@/components/DataPanel';
import DataTable from '@/components/DataTable';
import StylePanel from '@/components/StylePanel';
import ChartFigures from '@/components/ChartFigures';
import ChartStage from '@/components/charts/ChartStage';
import ChartTypeSelector from '@/components/charts/ChartTypeSelector';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AppCommand } from '@/components/CommandPalette';
import type { ImportMode } from '@/components/ImportDialog';
import type { LiveSource } from '@/components/WebImportDialog';
import { ChartConfig, ChartData, ChartType, Project } from '@/types/chart';
import { useAutosave } from '@/hooks/useAutosave';
import { useHistory } from '@/hooks/useHistory';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { trackEvent } from '@/lib/analytics';
import { SINGLE_SERIES_TYPES, suggestChartType } from '@/lib/chart-suggest';
import { carryOver } from '@/lib/data-tools';
import { getExamples, type Example } from '@/lib/examples';
import { SIZES, type Size } from '@/lib/formats';
import { recolor, type ColorTarget } from '@/lib/palette';
import { createNewProject, getProject, getProjects, parseProjectFile, saveProject } from '@/lib/project-storage';
import { saveStyle } from '@/lib/saved-styles';
import { updateMetaTags } from '@/lib/seo';
import { createShareUrl, readShareUrl, SharedChart, MAX_LINK } from '@/lib/share';
import { ImportError, ImportOptions, ImportSource, interpret, readFile, readText } from '@/lib/table-import';

const ImportDialog = lazy(() => import('@/components/ImportDialog'));
const ExportDialog = lazy(() => import('@/components/ExportDialog'));
const ProjectsDialog = lazy(() => import('@/components/ProjectsDialog'));
const GalleryDialog = lazy(() => import('@/components/GalleryDialog'));
const VersionHistory = lazy(() => import('@/components/VersionHistory'));
const WebImportDialog = lazy(() => import('@/components/WebImportDialog'));
const KeyboardShortcutsDialog = lazy(() => import('@/components/KeyboardShortcutsDialog'));
const FeedbackDialog = lazy(() => import('@/components/FeedbackDialog'));
const AccessibilitySettings = lazy(() => import('@/components/AccessibilitySettings'));
const CommandPalette = lazy(() => import('@/components/CommandPalette'));

const panelTab = 'h-full rounded-none border-b-2 border-transparent px-0 data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none';

const LAST_PROJECT = 'vizor-last-project';
const FORMAT = 'vizor-format';
const FORMATS = ['free', ...Object.keys(SIZES)] as ('free' | Size)[];
const NO_FILTER: RowFilter = { hidden: [] };

const hasData = (project: Project) => project.data.labels.length > 0 && project.data.datasets.length > 0;

export default function Index() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const location = useLocation();

  const projectFrom = useCallback((chart: { data: ChartData; config: Partial<ChartConfig> }, name: string): Project => {
    const project = createNewProject(name || t('header.untitled'));
    return { ...project, data: chart.data, config: { ...project.config, ...chart.config, id: project.id, name: project.name } };
  }, [t]);

  const { value: project, set, undo, redo, canUndo, canRedo } = useHistory<Project>(() => {
    const handedOver = (location.state as { chart?: SharedChart } | null)?.chart ?? readShareUrl(window.location.hash);
    if (handedOver) return projectFrom(handedOver, handedOver.config.title);
    if (new URLSearchParams(window.location.search).get('demo') === 'true') {
      const [example] = getExamples(locale);
      return projectFrom(example, example.config.title ?? '');
    }
    const last = getProject(localStorage.getItem(LAST_PROJECT) ?? '');
    return last && hasData(last) ? last : createNewProject(t('header.untitled'));
  });
  const { data, config } = project;
  const active = hasData(project);

  const [tab, setTab] = useState('type');
  const [chosenView, setView] = useState<'chart' | 'table' | 'both'>('chart');
  const roomForBoth = useMediaQuery('(min-width: 1280px)');
  const view = chosenView === 'both' && !roomForBoth ? 'chart' : chosenView;
  const [format, setFormat] = useState(() => {
    const stored = localStorage.getItem(FORMAT) as 'free' | Size;
    // On a phone a whole slide would be too small to work on.
    return FORMATS.includes(stored) ? stored : window.innerWidth >= 1024 ? 'slide' : 'free';
  });
  const [moreStyle, setMoreStyle] = useState(false);
  const [dialog, setDialog] = useState<HeaderDialog | 'commands' | null>(null);
  const [pending, setPending] = useState<ImportSource | null>(null);
  const [filter, setFilter] = useState<RowFilter>(NO_FILTER);
  const [live, setLive] = useState<(LiveSource & { options?: ImportOptions }) | null>(null);
  const replaceInput = useRef<HTMLInputElement>(null);

  const { versions, dirty, manualSave, restoreVersion, deleteVersion } = useAutosave(project, saveProject, active);

  const openDialog = (next: HeaderDialog | 'commands') => {
    // The list should show the latest state of the open project too.
    if (next === 'projects' && active && dirty) saveProject({ ...project, updatedAt: new Date().toISOString() });
    setDialog(next);
  };

  // The address must not keep the handed-over chart: a reload should open the saved project.
  useEffect(() => {
    if (window.location.hash || window.location.search || location.state) window.history.replaceState({}, '', window.location.pathname);
    // Only once, for the address the page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => updateMetaTags({ title: t('seo.app.title'), description: t('seo.app.description'), path: '/app' }), [t]);
  useEffect(() => localStorage.setItem(LAST_PROJECT, active ? project.id : ''), [active, project.id]);
  useEffect(() => localStorage.setItem(FORMAT, format), [format]);
  useEffect(() => { setFilter(NO_FILTER); }, [project.id]);

  /** Puts another project on the desk. The old one is saved, and undo brings it back. */
  const switchTo = useCallback((next: Project, keepLive = false) => {
    if (hasData(project)) saveProject({ ...project });
    set(next);
    if (!keepLive) setLive(null);
    setView(v => (v === 'both' ? v : 'chart'));
    setDialog(null);
    setPending(null);
  }, [project, set]);

  const setData = useCallback((next: ChartData, kind?: string) => set(p => ({ ...p, data: next }), kind), [set]);
  const setConfig = useCallback((patch: Partial<ChartConfig>) =>
    set(p => ({ ...p, config: { ...p.config, ...patch } }), `config-${Object.keys(patch).join()}`), [set]);

  const setColor = useCallback((target: ColorTarget, color: string) =>
    set(p => recolor(p, target, color), `color-${'series' in target ? target.series : target.row}`), [set]);

  /* ---------- Import ---------- */

  const finishImport = useCallback((next: ChartData, mode: ImportMode, options: ImportOptions, name: string) => {
    setPending(null);
    setLive(l => (l ? { ...l, options } : null));
    trackEvent('data_imported', { rows: next.labels.length, mode });
    if (mode === 'update') {
      set(p => ({ ...p, data: carryOver(p.data, next) }));
      setFilter(NO_FILTER);
      toast.success(t('import.updated'));
      return;
    }
    switchTo(projectFrom({ data: next, config: { type: suggestChartType(next) } }, name.replace(/\.[a-z]+$/i, '')), true);
    setTab('type');
  }, [projectFrom, set, switchTo, t]);

  /** A table that reads cleanly becomes a chart right away; anything doubtful is shown first. */
  const importSource = useCallback((source: ImportSource) => {
    setDialog(null);
    try {
      const { data: next, options, report } = interpret(source, {}, locale, n => t('import.column', { n }));
      const clean = !report.missing && !report.unreadable.length && !report.textColumns.length && !report.skippedRows && !report.ambiguousDecimal;
      if (clean && !active && !(source.sheets && source.sheets.length > 1)) return finishImport(next, 'new', options, source.name);
    } catch {
      // The dialog names the problem and lets the settings be changed.
    }
    setPending(source);
  }, [active, finishImport, locale, t]);

  const reportError = useCallback((e: unknown) => toast.error(t(`import.errors.${e instanceof ImportError ? e.code : 'unsupported'}`)), [t]);

  const importText = useCallback((text: string) => {
    setLive(null);
    try { importSource(readText(text, t('import.pasted'))); } catch (e) { reportError(e); }
  }, [importSource, reportError, t]);

  const importFile = useCallback(async (file: File) => {
    setLive(null);
    try {
      const saved = /\.json$/i.test(file.name) ? parseProjectFile(await file.text()) : null;
      if (saved) switchTo(saved);
      else importSource(await readFile(file));
    } catch (e) { reportError(e); }
  }, [importSource, reportError, switchTo]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input, textarea, [role=dialog]')) return;
      const text = e.clipboardData?.getData('text') ?? '';
      if (/[\t\n;,]/.test(text.trim())) { e.preventDefault(); importText(text); }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [importText]);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(async () => {
      try {
        const next = interpret(await live.fetch(), live.options, locale, n => t('import.column', { n })).data;
        set(p => ({ ...p, data: carryOver(p.data, next) }), 'live');
      } catch {
        toast.warning(t('web.refreshFailed'), { id: 'live' });
      }
    }, live.seconds * 1000);
    return () => clearInterval(timer);
  }, [live, locale, set, t]);

  /* ---------- Actions ---------- */

  const startNew = () => {
    switchTo(createNewProject(t('header.untitled')));
    toast(t('header.newDone'), { action: { label: t('common.undo'), onClick: undo } });
  };

  const share = async () => {
    const url = createShareUrl({ data, config });
    if (url.length > MAX_LINK) return toast.error(t('share.tooLong'));
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t('share.copied'), { description: t('share.explain') });
      trackEvent('chart_shared');
    } catch {
      toast.error(t('share.failed'));
    }
  };

  const keepStyle = () => {
    if (saveStyle(config.title || project.name, config)) toast.success(t('gallery.saved'));
  };

  const commands: AppCommand[] = [
    ...(active ? [
      { id: 'export', label: t('header.export'), run: () => setDialog('export'), shortcut: { key: 'e', ctrl: true } },
      { id: 'share', label: t('header.share'), run: share },
      { id: 'save', label: t('header.save'), run: () => { manualSave(); toast.success(t('header.saved')); }, shortcut: { key: 's', ctrl: true } },
      { id: 'new', label: t('header.new'), run: startNew },
      { id: 'view', label: t(view === 'chart' ? 'view.table' : 'view.chart'), run: () => setView(view === 'chart' ? 'table' : 'chart') },
      ...(roomForBoth && view !== 'both' ? [{ id: 'both', label: t('view.both'), run: () => setView('both') }] : []),
    ] : []),
    { id: 'projects', label: t('header.projects'), run: () => openDialog('projects'), shortcut: { key: 'o', ctrl: true } },
    { id: 'undo', label: t('common.undo'), run: undo, shortcut: { key: 'z', ctrl: true } },
    { id: 'redo', label: t('common.redo'), run: redo, shortcut: { key: 'z', ctrl: true, shift: true } },
    { id: 'gallery', label: t('gallery.title'), run: () => setDialog('gallery') },
    { id: 'web', label: t('web.title'), run: () => setDialog('web') },
    { id: 'accessibility', label: t('accessibility.title'), run: () => setDialog('accessibility') },
    { id: 'shortcuts', label: t('shortcuts.title'), run: () => setDialog('shortcuts'), shortcut: { key: '?', shift: true } },
    ...(active ? (['bar', 'barHorizontal', 'line', 'area', 'pie', 'donut', 'scatter', 'bubble', 'radar', 'radialBar', 'composed', 'funnel', 'treemap', 'waterfall'] as ChartType[])
      .map(type => ({ id: type, label: `${t('commands.type')}: ${t(`chartTypes.${type}`)}`, run: () => setConfig({ type }) })) : []),
  ];
  useKeyboardShortcuts([
    ...commands.filter(c => c.shortcut).map(c => ({ ...c.shortcut!, action: c.run, description: c.label })),
    { key: 'y', ctrl: true, action: redo, description: t('common.redo') },
    { key: 'k', ctrl: true, action: () => setDialog('commands'), description: t('commands.title') },
  ]);

  const shown = useMemo(() => applyFilter(data, filter), [data, filter]);
  const filtered = shown.labels.length !== data.labels.length;
  const visible = data.datasets.filter(ds => ds.visible);
  const main = visible.find(ds => ds.id === config.seriesId) ?? visible[0];
  const single = SINGLE_SERIES_TYPES.includes(config.type);
  const figures = shown.datasets.filter(ds => (single ? ds.id === main?.id : ds.visible));
  const close = () => setDialog(null);

  const openExample = (example: Example) => switchTo(projectFrom(example, example.config.title ?? ''));

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <AppHeader
        name={project.name} hasChart={active} saved={!dirty}
        canUndo={canUndo} canRedo={canRedo} onUndo={undo} onRedo={redo} onNew={startNew} onShare={share} onSaveStyle={keepStyle} onOpen={openDialog}
        onRename={name => set(p => ({ ...p, name, config: { ...p.config, name } }), 'name')}
      />

      {!active ? (
        <StartScreen
          recent={getProjects().filter(hasData).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4)}
          onText={importText} onFile={importFile} onOpen={p => switchTo(p)} onExample={openExample} onWeb={() => setDialog('web')}
          onEmptyTable={() => {
            const n = [1, 2, 3, 4];
            switchTo(projectFrom({
              data: {
                labels: n.map(i => t('table.sampleRow', { n: i })),
                datasets: [{ id: 's1', name: t('table.newSeries', { n: 1 }), color: '#1487C8', visible: true, values: n.map(() => null) }],
              },
              config: {},
            }, ''));
            setView('table');
          }}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) importFile(e.dataTransfer.files[0]); }}>
          <main className="flex h-[52dvh] min-w-0 shrink-0 flex-col gap-2 p-2 sm:p-4 lg:order-2 lg:h-auto lg:flex-1 lg:shrink lg:gap-3 lg:p-6">
            <h1 className="sr-only">{project.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="inline-flex rounded-lg bg-secondary p-0.5" role="group" aria-label={t('view.label')}>
                {(roomForBoth ? (['chart', 'table', 'both'] as const) : (['chart', 'table'] as const)).map(v => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
                    className={`rounded-md px-3 py-1 text-[0.8125rem] font-medium transition-colors ${view === v ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                    {t(`view.${v}`)}
                  </button>
                ))}
              </div>
              {view !== 'table' && (
                <label className="flex items-center gap-2 text-sm">
                  <span className="hidden text-muted-foreground sm:inline">{t('export.size')}</span>
                  <select className="field h-8 w-auto py-0 pr-7" aria-label={t('export.size')} value={format} onChange={e => setFormat(e.target.value as typeof format)}>
                    {FORMATS.map(f => <option key={f} value={f}>{f === 'free' ? t('view.free') : t(`export.sizes.${f}`)}</option>)}
                  </select>
                </label>
              )}
              {view !== 'table' && single && visible.length > 1 && (
                <label className="flex min-w-0 items-center gap-2 text-sm">
                  <span className="hidden text-muted-foreground sm:inline">{t('view.oneSeries')}</span>
                  <select className="field h-8 w-auto max-w-40 py-0 pr-7" aria-label={t('view.oneSeries')} value={main.id} onChange={e => setConfig({ seriesId: e.target.value })}>
                    {visible.map(ds => <option key={ds.id} value={ds.id}>{ds.name}</option>)}
                  </select>
                </label>
              )}
              {filtered && (
                <p className="text-sm text-muted-foreground">
                  {t('data.filtered', { shown: shown.labels.length.toLocaleString(locale), total: data.labels.length.toLocaleString(locale) })}{' '}
                  <button type="button" className="text-primary underline underline-offset-4" onClick={() => setFilter(NO_FILTER)}>{t('data.clearFilter')}</button>
                </p>
              )}
              {live && (
                <p className="text-sm text-muted-foreground">
                  {t('web.live')} <button type="button" className="text-primary underline underline-offset-4" onClick={() => setLive(null)}>{t('web.stop')}</button>
                </p>
              )}
            </div>

            <div className="flex min-h-0 flex-1 gap-4">
              {view !== 'table' && (
                <div className="flex min-h-0 min-w-0 flex-[3] flex-col overflow-hidden rounded-xl border bg-card shadow-sheet">
                  <div data-chart-container className={`min-h-0 flex-1 ${format === 'free' ? 'p-3 sm:p-6 lg:p-8' : 'bg-secondary/60 p-3 lg:p-5'}`}>
                    <ErrorBoundary key={config.type}><ChartStage data={shown} config={config} format={format} onText={setConfig} onColor={setColor} /></ErrorBoundary>
                  </div>
                  <ChartFigures data={shown} series={figures} config={config} swatches={!single} />
                </div>
              )}
              {view !== 'chart' && (
                <div className="min-h-0 min-w-0 flex-[2] rounded-xl border bg-card p-3 shadow-sheet lg:p-4">
                  <DataTable key={project.id} data={data} onChange={setData} />
                </div>
              )}
            </div>
          </main>

          <Tabs asChild value={tab} onValueChange={setTab}><aside aria-label={t('panels.label')} className="flex min-h-0 w-full flex-1 flex-col border-t bg-card lg:order-1 lg:w-[19.5rem] lg:flex-none lg:border-r lg:border-t-0">
            <TabsList className="h-12 shrink-0 justify-start gap-6 rounded-none border-b bg-transparent p-0 px-4 lg:px-5">
              <TabsTrigger className={panelTab} value="type">{t('panels.type')}</TabsTrigger>
              <TabsTrigger className={panelTab} value="style">{t('panels.style')}</TabsTrigger>
              <TabsTrigger className={panelTab} value="data">{t('panels.data')}</TabsTrigger>
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3 lg:px-5">
              <TabsContent value="type"><ChartTypeSelector data={shown} config={config} onSelect={type => setConfig({ type })} /></TabsContent>
              <TabsContent value="style"><StylePanel key={project.id} data={data} config={config} onChange={setConfig} more={moreStyle} onMore={setMoreStyle} /></TabsContent>
              <TabsContent value="data">
                <DataPanel key={project.id} data={data} config={config} filter={filter} onChange={setData} onFilter={setFilter} onReplace={() => replaceInput.current?.click()} />
                <Button variant="link" size="sm" className="mt-4 px-0" onClick={() => setView('table')}>{t('data.editTable')}</Button>
              </TabsContent>
            </div>
          </aside></Tabs>
          <input ref={replaceInput} type="file" className="hidden" tabIndex={-1} aria-hidden="true" accept=".csv,.tsv,.txt,.xlsx,.xls,.ods,.json"
            onChange={e => { if (e.target.files?.[0]) importFile(e.target.files[0]); e.target.value = ''; }} />
        </div>
      )}

      <Suspense fallback={null}>
        {pending && <ImportDialog source={pending} canUpdate={active} onConfirm={finishImport} onClose={() => { setPending(null); if (!active) setLive(null); }} />}
        {dialog === 'export' && <ExportDialog data={shown} config={config} size={format === 'free' ? 'slide' : format} onSize={setFormat} onClose={close} />}
        {dialog === 'projects' && <ProjectsDialog currentId={project.id} onOpen={p => switchTo(p)} onClose={close} />}
        {dialog === 'gallery' && <GalleryDialog hasChart={active} onExample={openExample} onStyle={style => { setConfig(style); close(); }} onClose={close} />}
        {dialog === 'web' && <WebImportDialog onLoaded={(source, next) => { setLive(next); importSource(source); }} onClose={close} />}
        {dialog === 'versions' && (
          <VersionHistory versions={versions} onDelete={deleteVersion} onClose={close}
            onRestore={id => { const version = restoreVersion(id); if (version) { set(version); close(); toast.success(t('versions.restored')); } }} />
        )}
        {dialog === 'shortcuts' && <KeyboardShortcutsDialog commands={commands} onClose={close} />}
        {dialog === 'feedback' && <FeedbackDialog onClose={close} />}
        {dialog === 'accessibility' && <AccessibilitySettings onClose={close} />}
        {dialog === 'commands' && <CommandPalette commands={commands} onClose={close} />}
      </Suspense>
    </div>
  );
}
