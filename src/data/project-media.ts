import type { ProjectImage } from './project-details';
import { imageLabel } from './image-credit.ts';
import { scenePreview } from './scene-preview.ts';

export const mediaFilters = [
  { value: 'photos', label: 'Photos', medium: 'photograph' },
  { value: 'drawings', label: 'Drawings', medium: 'drawing' },
  { value: 'renderings', label: 'Renderings', medium: 'rendering' },
] as const;

export type ArchivePreview = {
  value: string;
  medium: ProjectImage['medium'];
  src: string;
  caption: string;
  label: string;
};

// The directory and the project page always choose the same first image of
// each kind. Only local public assets and credits are sent to the browser.
export function mediaOptions(gallery: ProjectImage[], base: string) {
  const asset = (path: string) => base + path.replace(/^\//, '');
  return mediaFilters.flatMap(({value,medium}) => {
    const index = gallery.findIndex(image => image.medium === medium);
    if (index < 0) return [];
    const image = gallery[index];
    const label = imageLabel(image);
    const preview: ArchivePreview = {
      value, medium, src: asset(scenePreview(image) || image.src), caption: image.caption,
      label: medium === 'drawing' ? 'Landscape drawing' : label,
    };
    return [{
      index, value, medium, label, caption: image.caption, src: asset(image.src),
      width: image.width, height: image.height, preview,
    }];
  });
}
