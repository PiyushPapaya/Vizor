import { useTranslation } from 'react-i18next';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getShortcutLabel } from '@/hooks/useKeyboardShortcuts';

export interface AppCommand {
  id: string;
  label: string;
  run: () => void;
  shortcut?: { key: string; ctrl?: boolean; shift?: boolean };
}

export default function CommandPalette({ commands, onClose }: { commands: AppCommand[]; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="top-[12dvh] translate-y-0 p-0 sm:p-0 [&>button]:hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('commands.title')}</DialogTitle>
          <DialogDescription>{t('commands.search')}</DialogDescription>
        </DialogHeader>
        <Command>
          <CommandInput placeholder={t('commands.search')} />
          <CommandList className="max-h-[50dvh]">
            <CommandEmpty>{t('commands.none')}</CommandEmpty>
            {commands.map(c => (
              <CommandItem key={c.id} value={c.label} onSelect={() => { onClose(); c.run(); }} className="justify-between py-2.5">
                {c.label}
                {c.shortcut && <kbd className="text-xs text-muted-foreground">{getShortcutLabel(c.shortcut)}</kbd>}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
