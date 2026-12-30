import { Project, DEFAULT_CHART_CONFIG, NEW_CHART_STYLE } from '@/types/chart';
import { generateId, MAX_CELLS } from './table-import';
import { safeConfig, safeData } from './safe-chart';
import { safeSetItem } from './safe-storage';

const STORAGE_KEY = 'dataviz_projects';

export const getProjects = (): Project[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
};

export const saveProject = (project: Project): void => {
  const projects = getProjects();
  const existingIndex = projects.findIndex(p => p.id === project.id);
  
  project.updatedAt = new Date().toISOString();
  
  if (existingIndex >= 0) {
    projects[existingIndex] = project;
  } else {
    projects.push(project);
  }

  safeSetItem(STORAGE_KEY, JSON.stringify(projects));
};

export const deleteProject = (id: string): void => {
  const projects = getProjects().filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
};

export const getProject = (id: string): Project | undefined => {
  return getProjects().find(p => p.id === id);
};

export const createNewProject = (name: string = 'Untitled Project'): Project => {
  const id = generateId();
  return {
    id,
    name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    data: {
      labels: [],
      datasets: [],
    },
    config: {
      ...DEFAULT_CHART_CONFIG,
      ...NEW_CHART_STYLE,
      id,
      name,
    },
  };
};

export const exportProjectToFile = (project: Project): void => {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/\s+/g, '_')}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

/** A project saved to a file earlier, or null if the text is something else. */
export const parseProjectFile = (content: string): Project | null => {
  try {
    const project = JSON.parse(content);
    const data = safeData(project?.data?.labels, project?.data?.datasets, MAX_CELLS);
    if (!data || !project.config) return null;
    const now = new Date().toISOString();
    return {
      id: generateId(), // avoid replacing a stored project
      name: String(project.name ?? '').slice(0, 200),
      createdAt: now,
      updatedAt: now,
      data,
      config: safeConfig(project.config),
    };
  } catch {
    return null;
  }
};
