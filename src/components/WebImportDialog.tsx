import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, SelectField, TextField } from '@/components/fields';
import { decodeText, ImportError, ImportSource, readExcel, readJSON, readText } from '@/lib/table-import';

export interface LiveSource {
  fetch: () => Promise<ImportSource>;
  seconds: number;
}

interface WebImportDialogProps {
  onLoaded: (source: ImportSource, live: LiveSource | null) => void;
  onClose: () => void;
}

type Kind = 'link' | 'sheets' | 'api' | 'airtable';

const request = async (url: string, init?: RequestInit) => {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(String(response.status));
  return response;
};

export default function WebImportDialog({ onLoaded, onClose }: WebImportDialogProps) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Kind>('link');
  const [form, setForm] = useState({ url: '', range: '', method: 'GET', headers: '', body: '', base: '', table: '', token: '' });
  const [refresh, setRefresh] = useState('0');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm(f => ({ ...f, [key]: value }));

  const loaders: Record<Kind, () => Promise<ImportSource>> = {
    link: async () => {
      const url = new URL(form.url.trim());
      const name = decodeURIComponent(url.pathname.split('/').pop() || url.hostname);
      const buffer = await (await request(url.href)).arrayBuffer();
      if (/\.(xlsx|xls|ods)$/i.test(name)) return readExcel(buffer, name);
      const text = decodeText(buffer);
      return /^\s*[[{]/.test(text) ? readJSON(text, name) : readText(text, name);
    },
    sheets: async () => {
      const id = /\/d\/([\w-]+)/.exec(form.url)?.[1] ?? form.url.trim();
      const gid = /[#?&]gid=(\d+)/.exec(form.url)?.[1];
      const query = new URLSearchParams({ tqx: 'out:csv', ...(gid ? { gid } : {}), ...(form.range.trim() ? { range: form.range.trim() } : {}) });
      const response = await request(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?${query}`);
      return readText(await response.text(), 'Google Sheets');
    },
    api: async () => {
      const headers = form.headers.trim() ? JSON.parse(form.headers) : {};
      const post = form.method === 'POST';
      const response = await request(form.url.trim(), { method: form.method, headers: post ? { 'Content-Type': 'application/json', ...headers } : headers, body: post ? form.body : undefined });
      return readJSON(await response.text(), new URL(form.url.trim()).hostname);
    },
    airtable: async () => {
      const records: { fields: unknown }[] = [];
      let offset = '';
      do {
        const response = await request(
          `https://api.airtable.com/v0/${encodeURIComponent(form.base.trim())}/${encodeURIComponent(form.table.trim())}${offset ? `?offset=${encodeURIComponent(offset)}` : ''}`,
          { headers: { Authorization: `Bearer ${form.token.trim()}` } }
        );
        const page = await response.json();
        records.push(...page.records);
        offset = page.offset ?? '';
      } while (offset && records.length < 5000);
      return readJSON(JSON.stringify(records.map(r => r.fields)), form.table.trim());
    },
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const load = loaders[kind];
      const source = await load();
      onLoaded(source, Number(refresh) > 0 ? { fetch: load, seconds: Number(refresh) } : null);
    } catch (e) {
      setError(e instanceof ImportError ? t(`import.errors.${e.code}`) : e instanceof SyntaxError ? t('web.badHeaders') : t('web.failed'));
    } finally {
      setBusy(false);
    }
  };
  const ready = kind === 'airtable' ? form.base && form.table && form.token : form.url.trim();

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('web.title')}</DialogTitle>
          <DialogDescription>{t(`web.intro.${kind}`)}</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); submit(); }}>
          <SelectField label={t('web.kind')} value={kind} onChange={v => { setKind(v as Kind); setError(''); }}
            options={(['link', 'sheets', 'api', 'airtable'] as Kind[]).map(k => ({ value: k, label: t(`web.kinds.${k}`) }))} />
          {kind !== 'airtable' && <TextField label={t('web.url')} value={form.url} onChange={set('url')} placeholder="https://" />}
          {kind === 'sheets' && <TextField label={t('web.range')} value={form.range} onChange={set('range')} placeholder="A1:D20" />}
          {kind === 'api' && (
            <>
              <SelectField label={t('web.method')} value={form.method} onChange={set('method')} options={[{ value: 'GET', label: 'GET' }, { value: 'POST', label: 'POST' }]} />
              <Field label={t('web.headers')}>{id => <textarea id={id} rows={2} className="field" value={form.headers} placeholder={'{"Accept": "application/json"}'} onChange={e => set('headers')(e.target.value)} />}</Field>
              {form.method === 'POST' && <Field label={t('web.body')}>{id => <textarea id={id} rows={3} className="field" value={form.body} onChange={e => set('body')(e.target.value)} />}</Field>}
            </>
          )}
          {kind === 'airtable' && (
            <>
              <TextField label={t('web.base')} value={form.base} onChange={set('base')} placeholder="app…" />
              <TextField label={t('web.table')} value={form.table} onChange={set('table')} />
              <Field label={t('web.token')} hint={t('web.tokenHint')}>
                {id => <input id={id} type="password" autoComplete="off" className="field" value={form.token} onChange={e => set('token')(e.target.value)} />}
              </Field>
            </>
          )}
          <SelectField label={t('web.refresh')} value={refresh} onChange={setRefresh}
            options={['0', '30', '60', '300', '900'].map(s => ({ value: s, label: t(`web.every.${s}`) }))} />
          {error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={!ready || busy}>{busy ? t('web.loading') : t('web.load')}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
