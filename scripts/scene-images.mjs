import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { projects } from '../src/data/projects.ts';
import { projectDetails } from '../src/data/project-details.ts';
import { scenePreview, sceneWidth } from '../src/data/scene-preview.ts';

const local = path => fileURLToPath(new URL('../public' + path, import.meta.url));
await mkdir(local('/media/previews/scenes'), {recursive:true});
const ids = new Set(process.argv.slice(2));
const selected = projects.filter(project => !ids.size || ids.has(project.id));
if (selected.length < ids.size) throw new Error('Unknown project ID');
const images = selected.flatMap(project => projectDetails(project).gallery.slice(1)).filter(scenePreview);
if (new Set(images.map(scenePreview)).size !== images.length) throw new Error('Duplicate scene preview');
for (let start = 0; start < images.length; start += 4) {
  await Promise.all(images.slice(start,start+4).map(image =>
    sharp(local(image.src)).resize({width:sceneWidth,withoutEnlargement:true})
      .webp({quality:image.medium==='drawing'?87:80,effort:4})
      .toFile(local(scenePreview(image)))
  ));
}
console.log('Created '+images.length+' gallery previews.');
