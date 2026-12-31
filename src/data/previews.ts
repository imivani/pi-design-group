import type { Project } from './projects';

export const preview = (project: Project, width: 240 | 800 | 1280 = 800) =>
  import.meta.env.BASE_URL + 'media/previews/' + project.id + '-' + width + '.webp';

export const previewSet = (project: Project) => [800,1280].map(width =>
  preview(project, width as 800 | 1280) + ' ' + width + 'w').join(', ');
