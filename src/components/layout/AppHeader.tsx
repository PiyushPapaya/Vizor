import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Accessibility, BookmarkPlus, CircleHelp, Download, FolderOpen, Globe, History, Keyboard, Languages, LayoutGrid, MessageSquare,
  Moon, MoreVertical, Plus, Redo2, Share2, Sun, Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogoMark } from '@/components/Logo';
import { useOtherLanguage } from '@/components/LanguageSelector';
import { useTheme } from '@/hooks/useTheme';

export type HeaderDialog = 'export' | 'projects' | 'gallery' | 'versions' | 'web' | 'shortcuts' | 'feedback' | 'accessibility';

interface AppHeaderProps {
  name: string;
  hasChart: boolean;
  saved: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onRename: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onNew: () => void;
  onShare: () => void;
  onSaveStyle: () => void;
  onOpen: (dialog: HeaderDialog) => void;
}

export default function AppHeader(props: AppHeaderProps) {
  const { name, hasChart, saved, canUndo, canRedo, onRename, onUndo, onRedo, onNew, onShare, onSaveStyle, onOpen } = props;
  const { t } = useTranslation();
  const { resolved, toggleTheme } = useTheme();
  const other = useOtherLanguage();

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b bg-card px-2 sm:gap-2 sm:px-4">
      <Link to="/" aria-label={t('header.home')} className="flex shrink-0 items-center gap-2 rounded-md p-1">
        <LogoMark className="h-7 w-7" />
        <span className="hidden text-base font-semibold tracking-tight lg:block">Vizor</span>
      </Link>
      {hasChart && <span className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />}

      {hasChart ? (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input aria-label={t('header.projectName')} value={name} onChange={e => onRename(e.target.value)}
            className="h-8 w-full min-w-0 max-w-64 truncate rounded-md border border-transparent bg-transparent px-2 text-sm font-medium [field-sizing:content] hover:bg-accent sm:w-auto" />
          <span className="hidden whitespace-nowrap text-xs text-muted-foreground md:block" role="status">{t(saved ? 'header.saved' : 'header.saving')}</span>
        </div>
      ) : <div className="flex-1" />}

      <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={t('common.undo')} title={t('common.undo')} disabled={!canUndo} onClick={onUndo}><Undo2 /></Button>
      <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={t('common.redo')} title={t('common.redo')} disabled={!canRedo} onClick={onRedo}><Redo2 /></Button>
      {hasChart && <Button variant="ghost" size="sm" className="hidden md:inline-flex" onClick={onNew}><Plus aria-hidden="true" />{t('header.new')}</Button>}
      <Button variant="ghost" size="sm" className="hidden md:inline-flex" onClick={() => onOpen('projects')}><FolderOpen aria-hidden="true" />{t('header.projects')}</Button>
      {hasChart && (
        <>
          <Button variant="outline" size="sm" className="px-2.5" onClick={onShare} aria-label={t('header.share')}><Share2 aria-hidden="true" /><span className="hidden md:inline">{t('header.share')}</span></Button>
          <Button size="sm" onClick={() => onOpen('export')}><Download aria-hidden="true" />{t('header.export')}</Button>
        </>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t('header.more')}><MoreVertical /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60 [&_[role=menuitem]]:min-h-9 [&_[role=menuitem]]:gap-2.5 [&_svg]:size-4">
          <div className="md:hidden">
            {hasChart && <DropdownMenuItem onSelect={onNew}><Plus />{t('header.new')}</DropdownMenuItem>}
            <DropdownMenuItem onSelect={() => onOpen('projects')}><FolderOpen />{t('header.projects')}</DropdownMenuItem>
          </div>
          <div className="sm:hidden">
            <DropdownMenuItem disabled={!canUndo} onSelect={onUndo}><Undo2 />{t('common.undo')}</DropdownMenuItem>
            <DropdownMenuItem disabled={!canRedo} onSelect={onRedo}><Redo2 />{t('common.redo')}</DropdownMenuItem>
          </div>
          <DropdownMenuItem onSelect={() => onOpen('gallery')}><LayoutGrid />{t('gallery.title')}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onOpen('web')}><Globe />{t('web.title')}</DropdownMenuItem>
          {hasChart && (
            <>
              <DropdownMenuItem onSelect={onSaveStyle}><BookmarkPlus />{t('header.saveStyle')}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onOpen('versions')}><History />{t('versions.title')}</DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={toggleTheme}>{resolved === 'dark' ? <Sun /> : <Moon />}{t(resolved === 'dark' ? 'header.light' : 'header.dark')}</DropdownMenuItem>
          <DropdownMenuItem onSelect={other.select} lang={other.code}><Languages />{other.nativeName}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onOpen('accessibility')}><Accessibility />{t('accessibility.title')}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onOpen('shortcuts')}><Keyboard />{t('shortcuts.title')}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link to="/docs"><CircleHelp />{t('header.help')}</Link></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onOpen('feedback')}><MessageSquare />{t('feedback.title')}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
