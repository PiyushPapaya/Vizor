import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getShortcutLabel } from '@/hooks/useKeyboardShortcuts';
import type { AppCommand } from '@/components/CommandPalette';

export default function KeyboardShortcutsDialog({ commands, onClose }: { commands: AppCommand[]; onClose: () => void }) {
  const { t } = useTranslation();
  const rows = [
    ...commands.filter(c => c.shortcut).map(c => ({ label: c.label, keys: getShortcutLabel(c.shortcut!) })),
    { label: t('shortcuts.paste'), keys: getShortcutLabel({ key: 'v', ctrl: true }) },
    { label: t('shortcuts.cells'), keys: 'Enter, ↑, ↓' },
    { label: t('shortcuts.restoreCell'), keys: 'Esc' },
  ];
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('shortcuts.title')}</DialogTitle>
          <DialogDescription>{t('shortcuts.intro')}</DialogDescription>
        </DialogHeader>
        <dl className="divide-y border-y text-sm">
          {rows.map(row => (
            <div key={row.label} className="flex justify-between gap-4 py-2">
              <dt>{row.label}</dt>
              <dd><kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs">{row.keys}</kbd></dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
