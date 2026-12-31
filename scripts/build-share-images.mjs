// Builds the 1200 x 630 JPEG link-preview images in public/media/share.
// Run: node --experimental-strip-types scripts/build-share-images.mjs
// Previews show the page title beside the image, so these stay photograph-only.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { media } from '../src/data/projects.ts';
import './project-images.mjs';
import './scene-images.mjs';

const out = new URL('../public/media/share/', import.meta.url);
const source = path => fileURLToPath(new URL('../public' + path, import.meta.url));
await mkdir(out, { recursive: true });

const pages = [
  { name: 'home', src: media.heroPoster, position: 'centre' },
  { name: 'about', src: '/media/gallery/darcy/usb-img_2484.webp', position: 'centre' },
  { name: 'contact', src: '/media/gallery/crestmont-west/2.webp', position: 'centre' },
  // Service page slugs, matching src/data/services.ts.
  ...Object.entries({ multifamily: media.services.multifamily, commercial: media.services.commercial, 'play-open-spaces': media.services.parks })
    .map(([slug, src]) => ({ name: 'service-' + slug, src, position: 'centre' })),
];

for (const page of pages) {
  await sharp(source(page.src))
    .resize(1200, 630, { fit: 'cover', position: page.position })
    .jpeg({ quality: 78, mozjpeg: true, progressive: true })
    .toFile(fileURLToPath(new URL(page.name + '.jpg', out)));
}
console.log(`Wrote ${pages.length} share images to public/media/share/`);
