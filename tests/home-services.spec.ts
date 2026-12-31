import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { services, servicePath } from '../src/data/services';
import { projects, projectPath } from '../src/data/projects';

test('the homepage goes from The Practice to Services and the complete collection',async({page})=>{
  await page.goto('/');
  expect(await page.locator('main>section').evaluateAll(list=>list.map(el=>el.id))).toEqual([
    'hero','featured','about','services','projects','contact',
  ]);
  await expect(page.locator('.path-study,.service-selector,.hero-routes,.hero-study')).toHaveCount(0);
  await expect(page.locator('#projects .archive-item')).toHaveCount(projects.length);
  await expect(page.locator('#services-title a')).toHaveAttribute('href','/services/');
  await expect(page.locator('#practice-title')).toHaveText('The Practice');
});

test('all visible service names go straight to their own service on touch',async({browser,baseURL})=>{
  const phone=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  try {
    const page=await phone.newPage();
    for(const service of services) {
      await page.goto('/#services');
      const link=page.locator('#services [data-service="'+service.id+'"]');
      await expect(link).toHaveAccessibleName(service.name);
      await expect(link.locator('.service-view')).toHaveCSS('opacity','1');
      await expect(link.locator('.service-summary')).toHaveCSS('opacity','1');
      await expect(link).toHaveAccessibleDescription(service.menuCopy);
      await link.tap();
      await expect(page.locator('#service-title')).toHaveText(service.name);
      await expect(page).toHaveURL(new URL(servicePath(service),baseURL!).href);
    }
  } finally {await phone.close()}
});

test('a delayed service image cannot replace the next selection',async({page})=>{
  let resolve!:()=>void;
  const wait=new Promise<void>(r=>{resolve=r});
  await page.route(/(usb-img_2446|seton-crossing-service|seton-crossing-11)\.webp/,async route=>{await wait;await route.continue().catch(()=>{});});
  try {
    await page.goto('/#services',{waitUntil:'domcontentloaded'});
    const gallery=page.locator('#services .service-gallery');
    await gallery.locator('[data-service=commercial]').focus();
    await expect(gallery).toHaveAttribute('data-active','multifamily');
    await gallery.locator('[data-service=parks]').focus();
    await expect(gallery).toHaveAttribute('data-active','parks');
    resolve();
    await expect.poll(()=>gallery.locator('[data-service=commercial] img').evaluate((im:HTMLImageElement)=>im.naturalWidth)).toBeGreaterThan(0);
    await expect(gallery).toHaveAttribute('data-active','parks');
  } finally {resolve()}
});

for(const service of services) test(service.name+' connects a real project, its scope and a correctly addressed inquiry',async({page})=>{
  const study=projects.find(project=>project.id===service.study.project)!;
  await page.goto(servicePath(service));
  await expect(page.locator('#service-title')).toHaveText(service.name);
  await expect(page.locator('.service-hero-photo')).toHaveAttribute('href',projectPath(study));
  await expect(page.locator('#scope-title a')).toHaveAttribute('href',projectPath(study));
  await expect(page.locator('.service-story>p')).toHaveText(service.study.example);
  await expect(page.locator('.service-included,.service-focus,.service-scope li')).toHaveCount(0);
  await expect(page.locator('.service-scope-details')).not.toHaveAttribute('open','');
  await expect(page.locator('.service-cta')).toHaveAttribute('href','/contact/?type='+service.contactType);
  await expect(page.locator('.service-related .service-project')).toHaveCount(3);
  await expect(page.locator('.service-related [data-project-card="'+study.id+'"]')).toHaveCount(0);
  await expect(page.locator('.service-others a')).toHaveCount(2);
  for (const width of [320,390,768,1280,1920,3440]) {
    await page.setViewportSize({width,height:900});
    const summary=page.locator('.service-scope-details summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.service-scope-details')).toHaveAttribute('open','');
    await expect(page.locator('.service-contents')).toHaveText(/construction drawings/);
    const trigger=(await summary.boundingBox())!;
    const cta=(await page.locator('.service-cta').boundingBox())!;
    expect(trigger.x+trigger.width+5, 'gap at '+width).toBeLessThan(cta.x);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.keyboard.press('Space');
    await expect(page.locator('.service-scope-details')).not.toHaveAttribute('open','');
  }
});

test('the service example and disclosure remain accessible without scripts',async({page,browser,baseURL})=>{
  await page.goto('/services/commercial/');
  await page.locator('.service-scope-details summary').click();
  // Read the captions once all three photographs have finished fading into view.
  await page.locator('.service-project-grid').scrollIntoViewIfNeeded();
  for(const card of await page.locator('.service-project-grid li').all())await expect(card).toHaveCSS('opacity','1');
  const audit=await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(issue=>[issue.id,issue.nodes.map(node=>node.target)])).toEqual([]);
  const context=await browser.newContext({baseURL,javaScriptEnabled:false});
  try {
    const plain=await context.newPage();await plain.goto('/');
    await plain.locator('#services [data-service=commercial]').click();
    await expect(plain.locator('#service-title')).toHaveText('Commercial Plazas');
    // A cross-page fade temporarily routes clicks to the browser's snapshot.
    const toggle=plain.locator('.service-scope-details summary');
    await toggle.scrollIntoViewIfNeeded();
    await expect.poll(()=>toggle.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    })).toBe(true);
    await toggle.click();
    await expect(plain.locator('.service-contents')).toBeVisible();
    await expect(plain.locator('.service-contents a')).toHaveAttribute('href','/approach/');
  } finally {await context.close()}
});

test('the secondary photo and the wide view both open the same featured project',async({page})=>{
  await page.goto('/');
  await page.locator('#featured').scrollIntoViewIfNeeded();
  for (const id of ['crestmont-west','seton-crossing','darcy']) {
    const selected=page.locator('#featured [data-feature-scene][data-active=true]');
    await expect(selected).toHaveAttribute('data-project-card',id);
    const photos=selected.locator('img');
    await expect(photos).toHaveCount(2);
    await expect.poll(()=>photos.evaluateAll(imgs=>imgs.every(img=>img instanceof HTMLImageElement&&img.naturalWidth>0))).toBe(true);
    const pair=await photos.evaluateAll(imgs=>imgs.map(img=>img.closest('a')?.getAttribute('href')));
    expect(new Set(pair).size).toBe(1);
    const a=(await selected.locator('.selected-photo').boundingBox())!;
    const b=(await selected.locator('.selected-detail').boundingBox())!;
    expect(a.width/b.width).toBeGreaterThan(1.65);
    expect(a.y).toBeCloseTo(b.y);expect(a.height).toBeCloseTo(b.height);
    if(id!=='darcy') await page.locator('#featured [data-feature-step="1"]').click();
  }
  await page.locator('#featured [data-active=true] .selected-detail').click();
  await expect(page.locator('h1')).toHaveText('D’Arcy');
});

test('a short description follows the service under the pointer or keyboard focus without moving the image',async({page})=>{
  await page.goto('/#services');
  const gallery = page.locator('.service-gallery');
  const links = gallery.locator('[data-service]');
  const image = gallery.locator('.service-view').first();
  await expect(gallery).toHaveCSS('opacity','1');
  const top = await image.evaluate(el=>el.getBoundingClientRect().top + scrollY);
  for(const [index,service] of services.entries()){
    const link = links.nth(index);
    await link.locator('h3').hover();
    await expect(gallery).toHaveAttribute('data-active',service.id);
    await expect(link).toHaveAccessibleDescription(service.menuCopy);
    await expect(link.locator('.service-summary')).toHaveCSS('opacity','1');
    await expect(links.nth((index+1)%services.length).locator('.service-summary')).toHaveCSS('opacity','0');
    expect(await image.evaluate(el=>el.getBoundingClientRect().top + scrollY)).toBeCloseTo(top,0);
  }
  await page.mouse.move(2,2);
  await links.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(links.nth(1)).toBeFocused();
  await expect(links.nth(1).locator('.service-summary')).toHaveCSS('opacity','1');
  await expect(links.last().locator('.service-summary')).toHaveCSS('opacity','0');
});
