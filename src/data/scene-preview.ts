import type { ProjectImage } from './project-details';

// A single tablet-sized derivative covers a three-density phone and a
// two-density half-width column. Full drawings stay available on demand.
export const sceneWidth = 1152;
export function scenePreview(image: Pick<ProjectImage,'src'|'width'>) {
  if (image.width < 1350) return;
  const name = image.src.replace(/^\/media\//, '').replaceAll('/', '-');
  return '/media/previews/scenes/' + name;
}
