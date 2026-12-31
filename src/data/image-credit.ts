import type { Project } from './projects';

// The drawings identify the architect. They do not identify a separate visualisation studio.
export function renderingCredit(project: Project, plural = false): string {
  const label = plural ? 'Renderings' : 'Rendering';
  return project.credit ? `${label} · ${project.credit}` : label;
}

export function imageLabel(image: { medium: string; attribution?: string }): string {
  return image.medium === 'rendering' ? image.attribution || 'Rendering' : image.medium === 'drawing' ? 'Drawing' : '';
}
