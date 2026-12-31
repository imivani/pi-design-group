// Validate the generated site in place. No deployment or third-party requests.
// node scripts/verify-build.mjs /pi-design-group/ [--layouts]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { projects } from '../src/data/projects.ts';
import { projectDetails } from '../src/data/project-details.ts';

const root = resolve('dist');
const base = process.argv.slice(2).find(arg=>arg.startsWith('/')) ?? process.env.SITE_BASE ?? '/';
const layouts = process.argv.includes('--layouts');
const origin = process.env.SITE_URL || (base === '/pi-design-group/' ? 'https://imivani.github.io' : 'https://pi-design-group.vercel.app');
assert.ok(base.endsWith('/') && base.startsWith('/'), 'Pass the public base path including its leading and trailing slashes');
const practiceDomain = origin === 'https://pidesigngroup.ca';
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.xml':'application/xml','.json':'application/json','.txt':'text/plain'};
const files = new Set();
const pages = new Map();
const failures = new Set();
const localLinks = new Set();
const gallery = projects.flatMap(p=>projectDetails(p).gallery);
const ids = new Set(projects.map(p=>p.id));
const expectedLinks = projects.map(p=>base+p.path+'/').sort();
const urlFromFile = file => base+file.replace(/(^|\/)index\.html$/,'$1');
const fileFromUrl = path => {
  if (!path.startsWith(base)) return null;
  const file = decodeURIComponent(path.slice(base.length));
  return !file || file.endsWith('/') ? file+'index.html' : file;
};
for (const entry of await readdir(root,{recursive:true,withFileTypes:true})) {
  if (!entry.isFile()) continue;
  const file = resolve(entry.parentPath,entry.name).slice(root.length+1).split(sep).join('/');
  files.add(file);
  if (!types[extname(file)] && file!=='.nojekyll' && !(practiceDomain && file==='CNAME')) failures.add('Unexpected public file '+file);
  if ((await stat(resolve(root,file))).size >= 100*1024*1024) failures.add('Oversize file '+file);
}
if (practiceDomain) {
  assert.equal(base,'/','The public domain serves the site from the root');
  assert.equal((await readFile(resolve(root,'CNAME'),'utf8')).trim(),new URL(origin).hostname);
  const alias = await readFile(resolve(root,'home/index.html'),'utf8');
  assert.match(alias, /<meta http-equiv="refresh" content="0;url=\/">/i);
  assert.ok(alias.includes('rel="canonical" href="' + origin + '/"'));
  assert.ok((await readFile(resolve(root,'contact/index.html'),'utf8')).includes('data-delivery="draft"'));
  assert.ok((await readFile(resolve(root,'privacy/index.html'),'utf8')).includes('hosted on GitHub Pages'));
}
assert.equal(ids.size,projects.length);
assert.equal(new Set(expectedLinks).size, projects.length);
for(const project of projects) assert.equal(projectDetails(project).gallery[0].src,project.image,project.id+' cover must match the opening image');
for(const image of gallery) assert.ok(files.has(image.src.slice(1)),image.src);
const server = createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,'http://localhost');
    const file = fileFromUrl(url.pathname);
    if ((!file || !files.has(file)) && files.has(fileFromUrl(url.pathname+'/'))) {
      res.writeHead(301,{'Location':url.pathname+'/'+url.search});res.end();return;
    }
    if (!file || !files.has(file)) throw Error('No page at this path');
    res.setHeader('Content-Type',types[extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control','max-age=300');
    res.end(await readFile(resolve(root,file)));
  } catch {res.writeHead(404);res.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const local = 'http://127.0.0.1:'+server.address().port;
const browser = await chromium.launch({channel:'chrome'});
const inspect = async () => {
  const tab = await browser.newPage();
  const markup = [...files].filter(file=>file.endsWith('.html'));
  const titles = new Set();
  for (const file of markup) {
    if (practiceDomain && file==='home/index.html') continue; // Validated separately as a redirect.
    const url = urlFromFile(file);
    const html = await readFile(resolve(root,file),'utf8');
    if (/(file:\/\/\/|[CG]:\\\\?(?:Users|2026 Projects)|RE[S]END_API_KEY|@vite\/client)/i.test(html)) failures.add(url+' contains development data');
    if (practiceDomain && /imivani\.github\.io|pi-design-group\.vercel\.app|\/_vercel\/insights\/script\.js|["']\/pi-design-group\//.test(html))
      failures.add(url+' references preview hosting');
    // DOMParser is deliberately inert. Inspect hidden and deferred images too.
    const info = await tab.evaluate(source=>{
      const d = new DOMParser().parseFromString(source,'text/html');
      const many = selector=>[...d.querySelectorAll(selector)];
      const ids = many('[id]').map(el=>el.id);
      const refs = many('[src],[href],[poster],[data-preview-src],[srcset]').flatMap(el=>{
        const links = ['href','src','poster','data-preview-src'].map(name=>el.getAttribute(name)).filter(Boolean);
        if(el.hasAttribute('srcset')) links.push(...el.getAttribute('srcset').split(',').map(entry=>entry.trim().split(/\s/)[0]));
        return links;
      });
      const meta = name=>d.querySelector(name)?.getAttribute('content');
      const schemas = many('script[type="application/ld+json"]').map(el=>JSON.parse(el.textContent));
      const targets = many('[aria-controls],[aria-labelledby],[aria-describedby]').flatMap(el=>
        ['aria-controls','aria-labelledby','aria-describedby'].flatMap(name=>el.getAttribute(name)?.split(/\s+/) ?? []));
      return {
        title:d.title, headings: many('h1').length, ids, refs, schemas:schemas.length,
        missing:targets.filter(id=>!ids.includes(id)), main:many('main').length,
        unlabeled:many('img:not([alt])').length,
        canonical:d.querySelector('link[rel=canonical]')?.getAttribute('href'),
        social:meta('meta[property="og:image"]'), description:meta('meta[name="description"]'), robots:meta('meta[name="robots"]'),
        archive:many('.archive-link').map(a=>a.getAttribute('href')).sort(),
        menu:many('[data-catalogue-project]').map(a=>a.getAttribute('href')).sort(),
        cover:d.querySelector('[data-primary-project]')?.getAttribute('data-primary-project')
      };
    },html);
    pages.set(url,info);
    if(!info.title || titles.has(info.title) || !info.description) failures.add(url+' missing or duplicated title, or missing description');
    titles.add(info.title);
    if (info.main!==1 || info.headings!==1) failures.add(url+' requires one main and one h1');
    if (info.ids.length!==new Set(info.ids).size) failures.add(url+' has duplicate ids '+info.ids.filter((id,i)=>info.ids.indexOf(id)!==i).join(' '));
    if (info.missing.length) failures.add(url+' missing control targets '+info.missing.join(' '));
    if (info.unlabeled) failures.add(url+' image missing alt text');
    if(file==='404.html') {
      if(!info.robots?.startsWith('noindex') || info.canonical) failures.add('404 must be excluded from search');
    } else if(info.canonical!==origin+url) failures.add(url+' wrong canonical '+info.canonical);
    if (url===base || url===base+'projects/') assert.deepEqual(info.archive,expectedLinks,url+' archive');
    assert.deepEqual(info.menu,expectedLinks,url+' project index');
    if(!info.social?.startsWith(origin+base)) failures.add(url+' invalid share image');
    if(info.social) info.refs.push(info.social);
  }
  for(const p of projects) if(pages.get(base+p.path+'/')?.cover!==p.id) failures.add(p.id+' wrong opening image');
  const sitemap = await readFile(resolve(root,'sitemap.xml'),'utf8');
  const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(routes.sort(),[...pages.keys()].filter(path=>path!==base+'404.html').map(path=>origin+path).sort(),'Sitemap matches published pages');
  assert.ok((await readFile(resolve(root,'robots.txt'),'utf8')).includes(origin+base+'sitemap.xml'));
  for (const [path,info] of pages) for (const source of info.refs) {
    const link = new URL(source,origin+path);
    if (link.origin!==origin || source.startsWith('data:')) continue;
    localLinks.add(link.pathname+link.search+link.hash);
    const file = fileFromUrl(link.pathname);
    if(!files.has(file) && !files.has(fileFromUrl(link.pathname+'/'))) failures.add('Broken local reference '+source+' on '+path);
    else if(link.hash) {
      const destination=pages.get(link.pathname) ?? pages.get(link.pathname+'/');
      if(!destination?.ids.includes(decodeURIComponent(link.hash.slice(1)))) failures.add('Missing anchor '+link.pathname+link.hash+' on '+path);
    }
  }
  await tab.close();
};
const newTab = async () => {
  const tab = await browser.newPage({viewport:{width:1440,height:960}});
  tab.on('pageerror',e=>failures.add(tab.url()+' '+e.message));
  tab.on('response',r=>{if(r.status()>=400) failures.add(r.status()+' '+r.url());});
  await tab.addInitScript(()=>localStorage.setItem('pi-motion','off'));
  return tab;
};
const exercise = async () => {
  const tab = await newTab();
  const goto = async relative=>{await tab.goto(local+base+relative);await tab.waitForSelector('#site-header[data-ready]');};
  await goto('');
  await tab.locator('[data-feature-step="1"]').click();
  await expect(tab.locator('[data-feature-scene][data-active=true]')).toHaveAttribute('href',base+'seton/');
  await expect(tab.locator('[data-feature-scene][data-active=true] img')).toHaveCount(2);
  await tab.locator('#services [data-service="commercial"]').click();
  await expect(tab.locator('#service-title')).toHaveText('Commercial Plazas');
  await tab.locator('.service-scope-details summary').click();
  await expect(tab.locator('.service-contents')).toBeVisible();
  await expect(tab.locator('.service-cta')).toHaveAttribute('href',base+'contact/?type=commercial');
  await tab.locator('#scope-title a').click();
  await expect(tab.locator('h1')).toHaveText('Seton Crossing');
  await tab.locator('.project-credits summary').click();
  await expect(tab.locator('.project-credits dt')).toHaveText(['Landscape Design','Architecture','Project Year']);
  await tab.locator('#plan-and-photo .study-tools .gallery-link').first().click();
  await expect(tab.locator('#image-viewer')).toBeVisible();
  await tab.getByRole('button',{name:'Zoom In',exact:true}).click();
  await expect(tab.locator('#image-viewer')).toHaveAttribute('data-zoomed','');
  await tab.keyboard.press('Escape');
  await expect(tab.locator('#image-viewer')).not.toBeVisible();
  await goto('');
  await tab.locator('[data-filter="commercial"]').click();
  await tab.locator('#project-search').fill('bassano');
  await expect(tab.locator('.archive-item:visible')).toHaveCount(1);
  await tab.locator('.archive-item:visible a').click();
  await expect(tab.locator('h1')).toHaveText('Bassano Plaza');
  await tab.locator('[data-back-projects]').last().click();
  await expect(tab.locator('[data-home-archive] #project-search')).toHaveValue('bassano');
  await goto('projects/');
  await expect(tab.locator('.archive-item:visible')).toHaveCount(projects.length);
  await tab.locator('[data-menu-trigger=projects]').click();
  await tab.locator('#project-menu-overview [data-project-category=hospitality]').hover();
  await expect(tab.locator('.project-menu-preview:visible')).toHaveCount(2);
  await tab.locator('.project-menu-preview:visible').first().click();
  await expect(tab.locator('h1')).toHaveText('Timber Peak Suites');
  await goto('approach/');
  for(let i=0;i<4;i++){
    await tab.locator('[data-compare-tab="'+i+'"]').click();
    await expect(tab.locator('[data-pair="'+i+'"]')).toHaveAttribute('data-active','true');
    await expect.poll(()=>tab.locator('[data-pair="'+i+'"] img').evaluateAll(images=>images.every(img=>img.complete && img.naturalWidth>0))).toBe(true);
  }
  await tab.locator('[data-show=plan]').click();
  await expect(tab.getByRole('slider')).toHaveValue('100');
  await goto('contact/?type=commercial&project=bassano-plaza');
  await expect(tab.locator('#inquiry-type')).toHaveValue('Commercial');
  await expect(tab.locator('#inquiry-photo-link')).toHaveJSProperty('href',local+base+'bassano-plaza/');
  if (base!=='/') await expect(tab.locator('#inquiry-form')).toHaveAttribute('data-delivery','draft');
  await tab.close();
};
const widths = [[320,700],[390,844],[768,1024],[1440,900],[1920,1080],[3440,1440]];
let layoutCount=0;
const checkLayouts = async() => {
  const urls = [...pages.keys()];
  async function task() {
    const tab = await newTab();
    while(urls.length) {
      const url=urls.shift();
      await tab.goto(local+url);
      await tab.waitForSelector('#site-header[data-ready]');
      for(const [width,height] of widths) {
        await tab.setViewportSize({width,height});
        const defects=await tab.evaluate(async()=>{
          await document.fonts.ready;
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const overflow=[];
          const screen=document.documentElement.clientWidth;
          if(document.documentElement.scrollWidth>screen+1) overflow.push('horizontal scrollbar '+document.documentElement.scrollWidth);
          const targets='main h1,main h2,main h3,main summary,main button,main .text-link,main figcaption,footer a,main .archive-link,header .site-wordmark';
          for(const el of document.querySelectorAll(targets)) {
            if (el.closest('[inert],[hidden],[aria-hidden=true],dialog:not([open]),.sr-only')) continue;
            const bounds=el.getBoundingClientRect();
            if (bounds.width<3||bounds.height<3) continue;
            if (bounds.right>screen+2||bounds.left< -2) overflow.push('outside '+el.tagName+' '+el.textContent.trim().slice(0,42));
            if(el.scrollWidth>el.clientWidth+3 && ['hidden','clip'].includes(getComputedStyle(el).overflowX)) overflow.push('clipped '+el.textContent.trim().slice(0,34));
          }
          const img=document.querySelector('[data-primary-project]');
          if (img) {
            // Resizing can trigger a new responsive source. Wait for its actual
            // decode instead of treating a pending request as a missing cover.
            try { await img.decode(); }
            catch { overflow.push('undecodable cover '+img.currentSrc); }
            if (!img.complete || !img.naturalWidth) overflow.push('missing project cover '+img.currentSrc);
          }
          return overflow;
        });
        layoutCount++;
        for (const defect of defects) failures.add(url+' @ '+width+' '+defect);
      }
    }
    await tab.close();
  }
  await Promise.all([task(),task(),task()]);
};
try {
  await inspect();
  console.log('Read '+pages.size+' pages and checked '+localLinks.size+' different local links and assets.');
  if(failures.size) console.log([...failures].slice(0,8));
  await exercise();
  if(layouts) await checkLayouts();
  console.log(JSON.stringify({base,projects:projects.length,images:gallery.length,pages:pages.size,files:files.size,layouts:layoutCount,failures:failures.size}));
  if(failures.size) throw Error([...failures].slice(0,30).join('\n'));
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
