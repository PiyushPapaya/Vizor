import { useEffect, useRef, useCallback, useState } from 'react';
import { Project } from '@/types/chart';
import { isQuotaError } from '@/lib/safe-storage';
import { getProject } from '@/lib/project-storage';
import i18n from '@/lib/i18n';
import { toast } from 'sonner';

const AUTOSAVE_INTERVAL = 5000; // 5 seconds
const VERSION_STORAGE_KEY = 'dataviz_versions';
const MAX_VERSIONS = 20;

export interface ProjectVersion {
  id: string;
  projectId: string;
  timestamp: string;
  name: string;
  snapshot: Project;
}

export function useAutosave(
  project: Project,
  onSave: (project: Project) => void,
  enabled: boolean = true
) {
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [dirty, setDirty] = useState(false);
  const lastSnapshotRef = useRef<string>('');
  const snapshotOfRef = useRef<string>('');
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const unsavedRef = useRef<(() => void) | null>(null);

  // Load versions on mount
  useEffect(() => {
    const stored = localStorage.getItem(VERSION_STORAGE_KEY);
    if (stored) {
      try {
        const allVersions = JSON.parse(stored) as ProjectVersion[];
        setVersions(allVersions.filter(v => v.projectId === project.id));
      } catch {
        setVersions([]);
      }
    }
  }, [project.id]);

  // Create a snapshot string for comparison
  const createSnapshot = useCallback((p: Project): string => {
    return JSON.stringify({ name: p.name, data: p.data, config: p.config });
  }, []);

  // Save a new version
  const saveVersion = useCallback((p: Project, isManual: boolean = false) => {
    const version: ProjectVersion = {
      id: Math.random().toString(36).substring(2, 9),
      projectId: p.id,
      timestamp: new Date().toISOString(),
      name: isManual ? 'manual' : 'auto',
      snapshot: JSON.parse(JSON.stringify(p)), // Deep clone
    };

    // Get all versions
    const stored = localStorage.getItem(VERSION_STORAGE_KEY);
    let allVersions: ProjectVersion[] = [];
    if (stored) {
      try {
        allVersions = JSON.parse(stored);
      } catch {
        allVersions = [];
      }
    }

    // Add new version and keep only recent ones for this project
    const otherVersions = allVersions.filter(v => v.projectId !== p.id);
    const projectVersions = allVersions
      .filter(v => v.projectId === p.id)
      .slice(-(MAX_VERSIONS - 1));
    
    // Persist, trimming the oldest versions if we hit the storage quota.
    // Version snapshots are the largest thing we store (a deep clone of the
    // whole project), so a big dataset can overflow the ~5MB localStorage cap.
    let toStore = [...otherVersions, ...projectVersions, version];
    let persisted = false;
    while (toStore.length > 0) {
      try {
        localStorage.setItem(VERSION_STORAGE_KEY, JSON.stringify(toStore));
        persisted = true;
        break;
      } catch (error) {
        if (isQuotaError(error) && toStore.length > 1) {
          toStore = toStore.slice(1); // drop the oldest version and retry
          continue;
        }
        break;
      }
    }

    if (!persisted) {
      toast.error(i18n.t('errors.storageFull'));
    }

    // Reflect what actually got persisted for the current project.
    setVersions(toStore.filter((v) => v.projectId === p.id));

    return version;
  }, []);

  // Auto-save effect
  useEffect(() => {
    if (!enabled) return;

    const currentSnapshot = createSnapshot(project);

    // A project that was just opened is already stored the way it is.
    if (snapshotOfRef.current !== project.id) {
      snapshotOfRef.current = project.id;
      const stored = getProject(project.id);
      lastSnapshotRef.current = stored ? createSnapshot(stored) : '';
    }

    // Check if there are changes
    if (currentSnapshot === lastSnapshotRef.current) {
      unsavedRef.current = null;
      setDirty(false);
      return;
    }
    setDirty(true);

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    const save = () => {
      // Save project
      onSave({ ...project, updatedAt: new Date().toISOString() });
      
      // Create version
      saveVersion(project, false);
      
      // Update snapshot
      lastSnapshotRef.current = currentSnapshot;
      unsavedRef.current = null;
      setDirty(false);
    };
    unsavedRef.current = () => onSave({ ...project, updatedAt: new Date().toISOString() });
    saveTimeoutRef.current = setTimeout(save, AUTOSAVE_INTERVAL);

    // Closing the tab within the interval must not lose the last change.
    const saveNow = () => {
      if (document.visibilityState === 'hidden' && lastSnapshotRef.current !== currentSnapshot) save();
    };
    document.addEventListener('visibilitychange', saveNow);

    return () => {
      document.removeEventListener('visibilitychange', saveNow);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [project, enabled, onSave, createSnapshot, saveVersion]);

  // Leaving for another page of the site must not lose the last change either.
  useEffect(() => () => unsavedRef.current?.(), []);

  // Manual save
  const manualSave = useCallback(() => {
    onSave({ ...project, updatedAt: new Date().toISOString() });
    saveVersion(project, true);
    lastSnapshotRef.current = createSnapshot(project);
    unsavedRef.current = null;
    setDirty(false);
  }, [project, onSave, saveVersion, createSnapshot]);

  // Restore version
  const restoreVersion = useCallback((versionId: string): Project | null => {
    const version = versions.find(v => v.id === versionId);
    if (!version) return null;
    return version.snapshot;
  }, [versions]);

  // Delete version
  const deleteVersion = useCallback((versionId: string) => {
    const stored = localStorage.getItem(VERSION_STORAGE_KEY);
    if (stored) {
      try {
        const allVersions = JSON.parse(stored) as ProjectVersion[];
        const filtered = allVersions.filter(v => v.id !== versionId);
        localStorage.setItem(VERSION_STORAGE_KEY, JSON.stringify(filtered));
        setVersions(prev => prev.filter(v => v.id !== versionId));
      } catch {
        // Ignore
      }
    }
  }, []);

  // Clear all versions for project
  const clearVersions = useCallback(() => {
    const stored = localStorage.getItem(VERSION_STORAGE_KEY);
    if (stored) {
      try {
        const allVersions = JSON.parse(stored) as ProjectVersion[];
        const filtered = allVersions.filter(v => v.projectId !== project.id);
        localStorage.setItem(VERSION_STORAGE_KEY, JSON.stringify(filtered));
        setVersions([]);
      } catch {
        // Ignore
      }
    }
  }, [project.id]);

  return {
    versions,
    dirty,
    manualSave,
    restoreVersion,
    deleteVersion,
    clearVersions,
  };
}
