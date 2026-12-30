import { useEffect, useId, useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

/** Labelled form rows shared by the editor panels. */

export function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground">{label}</label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function TextField({ label, value, onChange, placeholder, hint }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {id => <input id={id} className="field" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </Field>
  );
}

/** Empty means "automatic". Keeps what is typed until it is a number. */
export function NumberField({ label, value, onChange, placeholder, min, max }: {
  label: string; value: number | undefined; onChange: (value: number | undefined) => void; placeholder?: string; min?: number; max?: number;
}) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  useEffect(() => {
    setText(current => {
      const typed = current.trim() === '' ? undefined : Number(current.replace(',', '.'));
      return typed === value ? current : value === undefined ? '' : String(value);
    });
  }, [value]);
  return (
    <Field label={label}>
      {id => (
        <input
          id={id}
          className="field"
          inputMode="decimal"
          value={text}
          placeholder={placeholder}
          onChange={e => {
            setText(e.target.value);
            if (e.target.value.trim() === '') return onChange(undefined);
            const next = Number(e.target.value.replace(',', '.'));
            if (Number.isFinite(next)) onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next)));
          }}
        />
      )}
    </Field>
  );
}

export function SelectField({ label, value, onChange, options, className, ...rest }: {
  label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[];
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'>) {
  return (
    <Field label={label}>
      {id => (
        <select id={id} className={cn('field pr-8', className)} value={value} onChange={e => onChange(e.target.value)} {...rest}>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

export function RangeField({ label, value, onChange, min, max, step = 1, unit = '' }: {
  label: string; value: number; onChange: (value: number) => void; min: number; max: number; step?: number; unit?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <label htmlFor={id} className="font-medium text-muted-foreground">{label}</label>
        <span className="tabular-nums">{value}{unit}</span>
      </div>
      <input id={id} type="range" className="h-6 w-full cursor-pointer" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))} />
    </div>
  );
}

export function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm">{label}</label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
