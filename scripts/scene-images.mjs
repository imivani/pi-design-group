import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { projects } from '../src/data/projects.ts';
import { projectDetails } from '../src/data/project-details.ts';
import { services } from '../src/data/services.ts';
import { comparisons } from '../src/data/comparisons.ts';
import { projectSequence } from '../src/data/project-sequence.ts';
import { detailPreview, detailWidth, scenePreview, sceneWidth } from '../src/data/scene-preview.ts';

const local = path => fileURLToPath(new URL('../public' + path, import.meta.url));
await mkdir(local('/media/previews/scenes'), {recursive:true});
const detailsOnly = process.argv.includes('--details-only');
const ids = new Set(process.argv.slice(2).filter(id=>id!=='--details-only'));
const selected = projects.filter(project => !ids.size || ids.has(project.id));
if (selected.length < ids.size) throw new Error('Unknown project ID');
const images = detailsOnly ? [] : selected.flatMap(project => projectDetails(project).gallery.slice(1)).filter(scenePreview);
if (new Set(images.map(scenePreview)).size !== images.length) throw new Error('Duplicate scene preview');
for (let start = 0; start < images.length; start += 4) {
  await Promise.all(images.slice(start,start+4).map(image =>
    sharp(local(image.src)).resize({width:sceneWidth,withoutEnlargement:true})
      .webp({quality:image.medium==='drawing'?87:80,effort:4})
      .toFile(local(scenePreview(image)))
  ));
}
const small = selected.flatMap(project => {
  const { gallery } = projectDetails(project);
  const pair = comparisons.find(item=>item.project.id===project.id);
  return projectSequence(project.id, gallery, pair).extras.map(item=>item.image);
});
if (new Set(small.map(detailPreview)).size !== small.length) throw new Error('Duplicate small study');
await mkdir(local('/media/previews/details'), {recursive:true});
for(const image of small) {
  await sharp(local(image.src)).resize({width:detailWidth,withoutEnlargement:true})
    .webp({quality:80,effort:4}).toFile(local(detailPreview(image)));
}
for (const service of services) {
  const project = selected.find(item => item.id === service.study.project);
  if (!project) continue;
  const image = projectDetails(project).gallery[service.study.detail];
  await sharp(local(image.src)).resize({width:384,withoutEnlargement:true})
    .webp({quality:80,effort:5}).toFile(local('/media/previews/'+project.id+'-service.webp'));
}
console.log('Created '+images.length+' gallery previews and '+small.length+' small studies.');
