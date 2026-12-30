import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SelectField, ToggleField } from '@/components/fields';
import { ChartData } from '@/types/chart';
import { DecimalMark, Delimiter, ImportError, ImportOptions, ImportSource, interpret, readText } from '@/lib/table-import';

export type ImportMode = 'new' | 'update';

interface ImportDialogProps {
  source: ImportSource;
  /** There already is a chart: offer to swap only its numbers. */
  canUpdate: boolean;
  onConfirm: (data: ChartData, mode: ImportMode, options: ImportOptions, name: string) => void;
  onClose: () => void;
}

const PREVIEW_ROWS = 8;

export default function ImportDialog({ source: initial, canUpdate, onConfirm, onClose }: ImportDialogProps) {
  const { t, i18n } = useTranslation();
  const [source, setSource] = useState(initial);
  const [overrides, setOverrides] = useState<Partial<ImportOptions>>({});
  const locale = i18n.language;

  const { result, error } = useMemo(() => {
    try {
      return { result: interpret(source, overrides, locale, n => t('import.column', { n })), error: null };
    } catch (e) {
      return { result: null, error: t(`import.errors.${e instanceof ImportError ? e.code : 'unsupported'}`) };
    }
  }, [source, overrides, locale, t]);

  const columns = result?.columns ?? [];
  const options = result?.options;
  const report = result?.report;
  const warnings = report
    ? [
        report.unreadable.length > 0 && t('import.unreadable', {
          count: report.unreadable.length,
          examples: report.unreadable.slice(0, 3).map(u => `„${u.content}“ (${u.column})`).join(', '),
        }),
        report.missing > 0 && t('import.missing', { count: report.missing }),
        report.ambiguousDecimal && t('import.ambiguous'),
        report.textColumns.length > 0 && t('import.textColumns', { count: report.textColumns.length, names: report.textColumns.join(', ') }),
        report.skippedRows > 0 && t('import.skippedRows', { count: report.skippedRows }),
      ].filter(Boolean)
    : [];

  const confirm = (mode: ImportMode) => result && onConfirm(result.data, mode, result.options, source.name);

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('import.title')}</DialogTitle>
          <DialogDescription>
            {result
              ? t('import.summary', { rows: result.data.labels.length.toLocaleString(locale), count: result.data.datasets.length })
              : t('import.adjust')}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {source.sheets && source.sheets.length > 1 && (
            <SelectField label={t('import.sheet')} value={String(source.sheets.findIndex(s => s.rows === source.rows))}
              onChange={v => { setSource({ ...source, rows: source.sheets![Number(v)].rows }); setOverrides({}); }}
              options={source.sheets.map((s, i) => ({ value: String(i), label: s.name }))} />
          )}
          {source.text !== undefined && source.delimiter && (
            <SelectField label={t('import.delimiter')} value={source.delimiter}
              onChange={v => { setSource(readText(source.text!, source.name, v as Delimiter)); setOverrides({}); }}
              options={[
                { value: ';', label: t('import.semicolon') }, { value: ',', label: t('import.comma') },
                { value: '\t', label: t('import.tab') }, { value: '|', label: t('import.pipe') },
              ]} />
          )}
          {options && (
            <>
              <SelectField label={t('import.numbers')} value={options.decimal}
                onChange={v => setOverrides(o => ({ ...o, decimal: v as DecimalMark }))}
                options={[{ value: ',', label: '1.234,56' }, { value: '.', label: '1,234.56' }]} />
              <SelectField label={t('import.labels')} value={String(options.labelColumn)}
                onChange={v => setOverrides(o => ({ ...o, labelColumn: Number(v) }))}
                options={[...columns.map((c, i) => ({ value: String(i), label: c })), { value: '-1', label: t('import.numberRows') }]} />
              <div className="flex items-end">
                <ToggleField label={t('import.header')} checked={options.hasHeader}
                  onChange={hasHeader => setOverrides(o => ({ ...o, hasHeader }))} />
              </div>
            </>
          )}
        </div>

        {error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

        {warnings.length > 0 && (
          <ul className="space-y-1.5 rounded-md bg-muted p-3 text-sm">
            {warnings.map((w, i) => (
              <li key={i} className="flex gap-2">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                <span className="min-w-0 break-words">{w}</span>
              </li>
            ))}
          </ul>
        )}

        {result && (
          <div className="overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label={t('import.preview')}>
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">{options!.labelColumn >= 0 ? columns[options!.labelColumn] : t('import.row')}</th>
                  {result.data.datasets.map(ds => <th key={ds.id} scope="col" className="whitespace-nowrap px-3 py-2 text-right font-medium">{ds.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.data.labels.slice(0, PREVIEW_ROWS).map((label, row) => (
                  <tr key={row} className="border-t">
                    <th scope="row" className="max-w-52 truncate px-3 py-1.5 text-left font-normal">{label}</th>
                    {result.data.datasets.map(ds => (
                      <td key={ds.id} className="whitespace-nowrap px-3 py-1.5 text-right">
                        {ds.values[row] === null
                          ? <span className="text-warning">{t('import.gap')}</span>
                          : ds.values[row]!.toLocaleString(locale, { maximumFractionDigits: 6 })}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {result.data.labels.length > PREVIEW_ROWS && (
              <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">{t('import.more', { count: result.data.labels.length - PREVIEW_ROWS })}</p>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          {canUpdate && <Button variant="outline" disabled={!result} onClick={() => confirm('update')}>{t('import.update')}</Button>}
          <Button disabled={!result} onClick={() => confirm('new')}>{canUpdate ? t('import.asNew') : t('import.create')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
