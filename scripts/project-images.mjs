// Produce screen-size derivatives from approved public images only.
// The build already includes the results. Run again when a cover changes.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import records from '../src/data/project-list.json' with { type: 'json' };

const local = path => fileURLToPath(new URL('../public/' + path, import.meta.url));
for (const kind of ['previews', 'share']) await mkdir(local('media/' + kind), { recursive:true });
const ids = new Set(process.argv.slice(2));
const selection = records.filter(project => !ids.size || ids.has(project.id));
if (selection.length < ids.size) throw new Error('Unknown project ID');
for (const project of selection) {
  const original = sharp(local(project.image.slice(1)));
  for (const width of [240,800,1280]) {
    await original.clone().resize({width,withoutEnlargement:true})
      .webp({quality:project.imageKind==='drawing'?88:80,effort:4})
      .toFile(local('media/previews/' + project.id + '-' + width + '.webp'));
  }
  const drawing = project.imageKind==='drawing';
  await original.clone().resize(1200,630,{fit:drawing?'contain':'cover',position:'centre',background:'white'})
    .jpeg({quality:82,mozjpeg:true,progressive:true}).toFile(local('media/share/'+project.id+'.jpg'));
}
console.log('Created previews and sharing images for '+selection.length+' projects.');
