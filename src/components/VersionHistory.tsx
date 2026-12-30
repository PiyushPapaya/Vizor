import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ProjectVersion } from '@/hooks/useAutosave';

interface VersionHistoryProps {
  versions: ProjectVersion[];
  onRestore: (versionId: string) => void;
  onDelete: (versionId: string) => void;
  onClose: () => void;
}

export default function VersionHistory({ versions, onRestore, onDelete, onClose }: VersionHistoryProps) {
  const { t, i18n } = useTranslation();
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('versions.title')}</DialogTitle>
          <DialogDescription>{t('versions.intro')}</DialogDescription>
        </DialogHeader>
        {versions.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{t('versions.empty')}</p>
        ) : (
          <ul className="divide-y border-y">
            {[...versions].reverse().map(version => {
              const when = new Date(version.timestamp).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'medium' });
              return (
                <li key={version.id} className="flex items-center gap-2 py-1.5 text-sm">
                  <span className="min-w-0 flex-1">
                    {when}
                    <span className="block text-xs text-muted-foreground">
                      {t(`chartTypes.${version.snapshot.config.type}`)}, {t('versions.rows', { count: version.snapshot.data.labels.length })}
                    </span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => onRestore(version.id)}>{t('versions.restore')}</Button>
                  <Button size="icon" variant="ghost" aria-label={t('versions.delete', { when })} onClick={() => onDelete(version.id)}><Trash2 /></Button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
