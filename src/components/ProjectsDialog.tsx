import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Project } from '@/types/chart';
import { deleteProject, exportProjectToFile, getProjects, saveProject } from '@/lib/project-storage';

interface ProjectsDialogProps {
  currentId: string;
  onOpen: (project: Project) => void;
  onClose: () => void;
}

export default function ProjectsDialog({ currentId, onOpen, onClose }: ProjectsDialogProps) {
  const { t, i18n } = useTranslation();
  const [projects, setProjects] = useState(getProjects);
  const [query, setQuery] = useState('');
  const shown = projects
    .filter(p => p.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const remove = (project: Project) => {
    deleteProject(project.id);
    setProjects(getProjects());
    toast(t('projects.deleted', { name: project.name }), {
      action: { label: t('common.undo'), onClick: () => { saveProject(project); setProjects(getProjects()); } },
    });
  };

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('projects.title')}</DialogTitle>
          <DialogDescription>{t('projects.intro')}</DialogDescription>
        </DialogHeader>
        {projects.length > 5 && (
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input type="search" className="field pl-9" aria-label={t('projects.search')} placeholder={t('projects.search')} value={query} onChange={e => setQuery(e.target.value)} />
          </div>
        )}
        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{t(projects.length ? 'projects.noMatch' : 'projects.empty')}</p>
        ) : (
          <ul className="divide-y border-y">
            {shown.map(project => (
              <li key={project.id} className="flex items-center gap-1">
                <button type="button" onClick={() => onOpen(project)} className="min-w-0 flex-1 py-2.5 text-left hover:text-primary">
                  <span className="block truncate text-sm font-medium">{project.name}{project.id === currentId && <span className="font-normal text-muted-foreground"> ({t('projects.current')})</span>}</span>
                  <span className="text-xs text-muted-foreground">
                    {t(`chartTypes.${project.config.type}`)}, {new Date(project.updatedAt).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </button>
                <Button variant="ghost" size="icon" aria-label={t('projects.download', { name: project.name })} onClick={() => exportProjectToFile(project)}><Download /></Button>
                <Button variant="ghost" size="icon" aria-label={t('projects.delete', { name: project.name })} disabled={project.id === currentId} onClick={() => remove(project)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
