import sources from './wide-images.json' with { type: 'json' };
import focalPoints from './covers.json' with { type: 'json' };

// Index by the original public URL so a change in gallery order cannot
// attach an unrelated camera file. Never send source paths to the client.
const wideFiles: Record<string, {file:string; width:number}> = sources;
const positions: Record<string, number[]> = focalPoints;
export function wideImage(src:string, base:string) {
  const file = wideFiles[src];
  return file && { src: base + 'media/wide/' + file.file, width: file.width };
}

// On portrait screens crop from the sides, on wide screens from the top
// and bottom. Percentages are object positions, not centre coordinates.
export function coverPosition(id:string) {
  const [x, y] = positions[id] || [50, 50];
  return `--cover-x:${x}%;--cover-y:${y}%`;
}
