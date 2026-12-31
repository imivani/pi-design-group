import { chooseFilter } from './choose-project-filter';
import { test, expect } from '@playwright/test';
import { projects, projectPath } from '../src/data/projects';
import { projectDetails } from '../src/data/project-details';
import { mediaFilters } from '../src/data/project-media';

test('the film opens with the discipline and one introduction, without a second navigation row',async({page})=>{
  for(const [width,height] of [[320,568],[390,844],[568,320],[768,900],[1440,900],[3440,1440]]){
    await page.setViewportSize({width,height});
    await page.goto('/');
    const hero=page.locator('#hero');
    await expect(hero.locator('h1')).toHaveText('Landscape Architecture');
    await expect(hero.locator('.hero-intro p')).toContainText('Calgary');
    await expect(hero.locator('a,button,.hero-actions,.hero-tail,.hero-study,.hero-routes')).toHaveCount(0);
    await expect(hero.locator('.hero-intro p')).toBeInViewport({ratio:.99});
    await expect(hero.locator('h1')).toBeInViewport({ratio:.99});
    await expect(page.locator('#featured .selected-heading a')).toHaveAttribute('href','#projects');
    await expect(page.locator('.desktop-nav a[data-contact-link]')).toHaveAttribute('href','/contact/');
    // The opening film is steady inside its clipped frame, including the first paint.
    expect(await hero.evaluate(el=>document.documentElement.scrollWidth<=innerWidth
      && el.clientWidth<=innerWidth && Math.abs(el.clientHeight-innerHeight)<=1)).toBe(true);
    await expect(hero).toHaveCSS('overflow-x','clip');
  }
});

for(const path of ['/#projects','/projects/']) {
  test('each chosen medium uses the first matching image in every project on '+path,async({page})=>{
    await page.goto(path);
    await expect(page.locator('#project-media-trigger')).toHaveAccessibleName('Image Type');
    for(const {value,medium} of mediaFilters) {
      await chooseFilter(page,'media',value);
      const expected=projects.flatMap(project=>{
        const {gallery}=projectDetails(project);
        const hit=gallery.find(image=>image.medium===medium);
        return hit?[{id:project.id,kind:medium,caption:hit === gallery[0]?project.alt:hit.caption,href:projectPath(project)+'?media='+value}]:[];
      }).sort((a,b)=>a.id.localeCompare(b.id));
      const grid=page.locator('.archive-item:visible');
      await expect(grid).toHaveCount(expected.length);
      const actual=await grid.evaluateAll(tiles=>tiles.map(t=>({
        id:t.getAttribute('data-project')!, kind:t.getAttribute('data-kind'), caption:t.querySelector('img')!.alt, href:t.querySelector('a')!.getAttribute('href'),
      })).sort((a,b)=>a.id.localeCompare(b.id)));
      expect(actual).toEqual(expected);
      await expect(page.locator('#project-count')).toHaveText(expected.length+' projects');
    }
    await chooseFilter(page,'media','all');
    await expect(page.locator('.archive-item:visible')).toHaveCount(projects.length);
    await expect(page.locator('.archive-link').first()).toHaveAttribute('href','/crestmontwest/');
    await expect(page.locator('.archive-image img').first()).toHaveAttribute('srcset',/crestmont-west-800/);
  });

  test('control labels stay in their frame from small phones through desktop on '+path,async({page})=>{
    await page.goto(path);
    await page.setViewportSize({width:390,height:812});
    await chooseFilter(page,'category','single-homes');
    await chooseFilter(page,'media','renderings');
    for(const width of [320,359,360,365,375,380,389,390,414,580,581,767,768,1023,1024,1100,1230,1231,1440,1920]){
      await page.setViewportSize({width,height:815});
      const overflow=await page.locator('.archive-controls').evaluate(node=>node.scrollWidth-node.clientWidth);
      expect(overflow,String(width)).toBeLessThanOrEqual(1);
    }
    await expect(page.locator('#project-empty')).toBeVisible();
    await page.locator('#reset-projects').click();
    await expect(page.locator('#project-media')).toHaveValue('all');
    await expect(page.locator('#project-category')).toHaveValue('all');
    await expect(page.locator('.archive-item:visible')).toHaveCount(57);
  });
}

test('drawing opens on the same sheet, including the viewer, and the mobile index remembers it',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    const p=await context.newPage();
    await p.goto('/#projects');
    await chooseFilter(p,'category','multifamily',true);
    await chooseFilter(p,'media','drawings',true);
    await p.locator('#project-search').fill('Okotoks');
    await p.locator('button[data-view="index"]').tap();
    const card=p.locator('.archive-link[data-project-card="darcy"]');
    await card.tap();
    await expect(p).toHaveURL(/\/darcy\/\?media=drawings$/);
    const opening=p.locator('.primary-figure');
    await expect(opening.locator('img')).toHaveAttribute('src',/darcy\/3\.webp/);
    await expect(opening.locator('a')).toHaveAttribute('data-gallery-index','5');
    await expect(p.locator('#project-hero-count')).toHaveText('06 / 13');
    await opening.locator('a').tap();
    await expect(p.locator('#viewer-medium')).toHaveText('Drawing');
    await expect(p.locator('#viewer-count')).toHaveText('6 / 13');
    await p.locator('#viewer-close').tap();
    await p.locator('#project-hero-next').tap();
    await expect(p.locator('#project-hero-count')).toHaveText('07 / 13');
    await p.locator('.project-breadcrumb [data-back-projects]').tap();
    await expect(p.locator('#project-media')).toHaveValue('drawings');
    await expect(p.locator('#project-category')).toHaveValue('multifamily');
    await expect(p.locator('#project-search')).toHaveValue('Okotoks');
    await expect(p.locator('#project-collection')).toHaveAttribute('data-view','index');
    await expect(card).toBeFocused();
    await expect(card).toBeInViewport({ratio:.99});
  } finally {await context.close();}
});

test('switching formats quickly cannot leave a drawing on a photograph link or lose an image credit',async({page})=>{
  await page.goto('/projects/?category=commercial&media=drawings');
  const select=page.locator('#project-media');
  for (const value of ['photos','drawings','all','renderings']) await chooseFilter(page,'media',value);
  const seton=page.locator('.archive-link[data-project-card="seton-crossing"]');
  await expect(seton.locator('.archive-medium')).toContainText('RTM');
  await expect(seton.locator('img')).toHaveAttribute('src',/seton-crossing-1\.webp/);
  await expect(seton.locator('img')).not.toHaveAttribute('data-changing','');
  await seton.click();
  await expect(page.locator('.primary-figure .image-medium')).toContainText('RTM');
  await expect(page.locator('.primary-figure img')).toHaveAttribute('src',/seton-crossing\/1\.webp/);
  await page.goBack();
  await expect(select).toHaveValue('renderings');
  await chooseFilter(page,'media','photos');
  await expect(page.locator('.archive-item:visible')).toHaveCount(1);
  await expect(seton.locator('.archive-medium')).toBeHidden();
  await expect(seton.locator('img')).toHaveAttribute('srcset',/seton-crossing-800/);
});

test('reduced motion keeps the logo clear and the keyboard shortcut available',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const route of ['/services/','/services/multifamily/','/privacy/']) {
    await page.goto(route);
    const skip = page.locator('.skip-link');
    expect(await skip.evaluate(link=>link.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
  }
});

test('a film pause survives scrolling and returning, with real playback progress and keyboard control',async({page})=>{
  await page.goto('/');
  const button = page.locator('#video-toggle');
  const film = page.locator('#hero-video');
  const ring = button.locator('.film-progress');
  await expect(button).toHaveAccessibleName('Pause Background Film');
  await expect.poll(()=>ring.evaluate(el=>Number((el as SVGCircleElement).style.strokeDashoffset)||1)).toBeLessThan(1);
  for (const width of [320,360,375,380,390,428,768,810,900,1024,1440]) {
    await page.setViewportSize({width,height:width<768 ? 700 : 900});
    const btn=(await button.boundingBox())!;
    const logo=(await page.locator('.site-header .site-wordmark').boundingBox())!;
    const search=(await page.locator('.site-header .header-search').boundingBox())!;
    expect(btn.width).toBeGreaterThanOrEqual(44);
    expect(btn.height).toBeGreaterThanOrEqual(44);
    expect(btn.x+btn.width).toBeLessThanOrEqual(search.x);
    expect(logo.x+logo.width).toBeLessThanOrEqual(btn.x);
    expect(await page.locator('#site-header').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await button.focus();
  await page.keyboard.press('Space');
  await expect(film).toHaveJSProperty('paused',true);
  await expect(button).toHaveAccessibleName('Play Background Film');
  await page.locator('#projects').scrollIntoViewIfNeeded();
  await page.locator('#hero').scrollIntoViewIfNeeded();
  await expect(film).toHaveJSProperty('paused',true);
  await page.reload();
  await expect(button).toBeVisible();
  await expect(film).toHaveJSProperty('paused',true);
  await button.click();
  await expect(button).toHaveAccessibleName('Pause Background Film');
  await expect(film).toHaveJSProperty('paused',false);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(button).toBeHidden();
  await expect(film).toHaveJSProperty('paused',true);
});

for(const route of ['/projects/','/#projects']) {
  test('missing photos keep matching drawings one step away on '+route,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.goto(route);
    const category=page.locator('#project-category');
    const media=page.locator('#project-media');
    const search=page.locator('#project-search');
    const empty=page.locator('#project-empty');
    await chooseFilter(page,'category','industrial');
    await chooseFilter(page,'media','photos');
    await expect(empty).toContainText('No Photos in This Selection');
    await expect(empty).toContainText('4 projects match');
    await empty.getByRole('button',{name:'View 4 Projects'}).click();
    await expect(page.locator('.archive-item:visible')).toHaveCount(4);
    await expect(page.locator('#project-media-trigger')).toBeFocused();
    await expect(media).toHaveValue('all');
    await expect(category).toHaveValue('industrial');
    await search.fill('Stonegate');
    await chooseFilter(page,'media','photos');
    await expect(empty).toContainText('One project matches');
    await empty.getByRole('button',{name:'Show All Media'}).click();
    await expect(search).toHaveValue('Stonegate');
    await expect(page.locator('.archive-item:visible')).toHaveCount(1);
    const params=new URL(page.url()).searchParams;
    expect(params.has('media')).toBe(false);
    expect(params.get('category')).toBe('industrial');
    expect(params.get('q')).toBe('Stonegate');
    await search.fill('nope-test-xyz');
    await expect(empty).toContainText('No Matching Projects');
    await expect(empty.locator('#reset-media')).toBeHidden();
    await empty.getByRole('button',{name:'Show All Projects'}).click();
    await expect(page.locator('.archive-item:visible')).toHaveCount(57);
  });
}

test('a shared drawings link waits for the correct thumbnails even on slow connections',async({page})=>{
  let release!:()=>void;
  const held = new Promise<void>(resolve=>{release=resolve;});
  const thumbnails:string[]=[];
  page.on('request',r=>{if (r.resourceType()==='image') thumbnails.push(r.url());});
  await page.route('**/*',async route=>{
    if(route.request().resourceType()==='script') await held;
    await route.continue();
  });
  try{
    await page.goto('/projects/?media=drawings',{waitUntil:'commit'});
    await expect(page.locator('#project-collection')).toBeVisible();
    await expect(page.locator('.archive-item:visible')).toHaveCount(0);
    await expect(page.locator('#projects-title')).toBeVisible();
    release();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('.archive-item:visible')).toHaveCount(53);
    const thumb=page.locator('.archive-item:visible img').first();
    await expect(thumb).toHaveAttribute('src',/landscape-plan/);
    await thumb.evaluate((el:HTMLImageElement)=>el.decode());
    expect(thumbnails.filter(path=>/previews\/(crestmont-west|william-street|seton-crossing)-/.test(path))).toEqual([]);
  } finally {release();}
});
test('if filtering fails to load a shared URL still offers every project',async({page})=>{
  await page.route('**/*',route=>route.request().resourceType()==='script' ? route.abort() : route.continue());
  await page.goto('/projects/?media=drawings');
  await expect(page.locator('#projects')).not.toHaveAttribute('data-restoring','');
  await expect(page.locator('.archive-item:visible')).toHaveCount(57);
  await expect(page.locator('.archive-link').first()).toHaveAttribute('href','/crestmontwest/');
  await expect(page.locator('.archive-link img').first()).toBeInViewport();
});

test('View Full Size opens the chosen sheet and follows subsequent gallery changes',async({page})=>{
  await page.goto('/darcy/?media=drawings');
  const full=page.getByRole('button',{name:'View Full Size'});
  await full.click();
  await expect(page.locator('#viewer-count')).toHaveText('6 / 13');
  await expect(page.locator('#viewer-medium')).toHaveText('Drawing');
  await page.keyboard.press('Escape');
  await expect(full).toBeFocused();
  await page.locator('#project-hero-next').click();
  await expect(page.locator('#project-hero-count')).toHaveText('07 / 13');
  await full.click();
  await expect(page.locator('#viewer-count')).toHaveText('7 / 13');
});

test('small photographic records open in a full-width pair with one introduction',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const slug of ['pickel-residence','ryan-residence','darcy2']) {
    await page.goto('/'+slug+'/');
    const photos = page.locator('.project-hero-gallery .gallery-link');
    await expect(photos).toHaveCount(2);
    for(const width of [320,390,679,680,768,879,880,960,1152,1440,1920,2048,2800,3440]){
      await page.setViewportSize({width,height:900});
      const img=(await photos.first().boundingBox())!;
      const second=(await photos.last().boundingBox())!;
      const title=(await page.locator('#project-title').boundingBox())!;
      if(slug!=='darcy2') expect(Math.abs(img.width*.75-img.height),slug+' '+width).toBeLessThan(1);
      expect((await page.locator('.project-opening').boundingBox())!.width).toBeGreaterThan(width*.8);
      if (width<680) {
        expect(img.y+img.height).toBeLessThan(second.y);
        expect(img.width).toBeGreaterThan(width*.80);
      } else {
        expect(img.x+img.width).toBeLessThan(second.x);
        expect(img.width).toBeGreaterThan(width*(width>=2020?.29:.37));
      }
      if(width>=2020)expect(title.x+title.width).toBeLessThan(img.x);
      else expect(title.y+title.height).toBeLessThan(img.y);
      await expect(page.locator('.project-opening-note:visible,.project-intro>p:visible')).toHaveCount(1);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await photos.last().click();
    await expect(page.locator('#image-viewer')).toBeVisible();
    await expect(page.locator('#viewer-count')).toHaveText(slug==='ryan-residence'?'3 / 4':slug==='darcy2'?'2 / 6':'2 / 2');
    await page.keyboard.press('Escape');
    await expect(photos.last()).toBeFocused();
  }
});
