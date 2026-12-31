import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const choice = (page:Page,id:string)=>page.locator('[data-detail-select="'+id+'"]');
const figure = (page:Page)=>page.locator('#path-scene [aria-hidden=false]');
const drawing = (page:Page)=>page.locator('[data-open-drawing]');
const dialog = (page:Page)=>page.locator('#detail-drawing-viewer');
async function ready(page:Page) {
  await page.goto('/');
  await page.locator('#why').scrollIntoViewIfNeeded();
  await expect(figure(page)).toHaveAttribute('data-place','edge');
  await expect(figure(page).locator('h3')).toHaveText('The Stone Edge');
}

test('each drawing point identifies a distinct built condition on the same site',async({page})=>{
  await ready(page);
  for(const [id,title,photo] of [['climber','The Playground','7'],['boulders','The Climbing Rocks','5'],['edge','The Stone Edge','4']]){
    await choice(page,id).click();
    await expect(figure(page).locator('h3')).toHaveText(title);
    await expect(figure(page).locator('img')).toHaveAttribute('src','/media/portfolio/crestmont-west/'+photo+'.webp');
    await expect(choice(page,id)).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('[data-detail-select][aria-pressed=true]')).toHaveCount(1);
    await expect(page.locator('.path-heading a')).toHaveAttribute('href','/crestmontwest/');
  }
});

test('returning to the current detail cancels an unfinished photo selection',async({page})=>{
  let release!:()=>void;
  const held = new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/portfolio/crestmont-west/7.webp',async route=>{await held;await route.continue().catch(()=>{});});
  try {
    await ready(page);
    await choice(page,'climber').click();
    await choice(page,'edge').click();
    release();
    await expect.poll(()=>page.locator('[data-place=climber] img').evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0);
    await expect(figure(page)).toHaveAttribute('data-place','edge');
  } finally {release();}
});

test('a missing photo preserves the selection and retries in place',async({page})=>{
  const pattern='**/portfolio/crestmont-west/7.webp';
  await page.route(pattern,route=>route.abort());
  await ready(page);
  await choice(page,'climber').click();
  await expect(page.locator('.path-actions [role=status]')).toContainText('unavailable');
  await expect(figure(page)).toHaveAttribute('data-place','edge');
  await page.unroute(pattern);
  await choice(page,'climber').click();
  await expect(figure(page)).toHaveAttribute('data-place','climber');
  await expect(figure(page).locator('img')).toHaveCSS('opacity','1');
});

test('drawing failure presents a recoverable message and restores focus',async({page})=>{
  const pattern='**/portfolio/crestmont-west/playground-plan.webp';
  await page.route(pattern,r=>r.abort());
  await ready(page);
  await drawing(page).click();
  await expect(page.locator('#detail-viewer-status')).toContainText('could not load');
  await expect(page.locator('#detail-viewer-zoom')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(drawing(page)).toBeFocused();
  await page.unroute(pattern);
  await drawing(page).click();
  await expect(page.locator('#detail-viewer-zoom')).toBeEnabled();
  await expect(page.locator('#detail-viewer-status')).toBeEmpty();
});

for(const width of [320,390,768,1440])test('plan and matching photographs are usable with zoom and keyboard at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:844});
  if(width<700)await page.addInitScript(()=>localStorage.setItem('pi-motion','off'));
  await ready(page);
  const bounds=(await page.locator('.path-strip').boundingBox())!;
  for(const button of await page.locator('[data-detail-select]').all()){
    const box=(await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(bounds.x);
    expect(box.x+box.width).toBeLessThanOrEqual(bounds.x+bounds.width);
  }
  await choice(page,'edge').focus();
  await page.keyboard.press('ArrowRight');
  await expect(choice(page,'boulders')).toBeFocused();
  await expect(figure(page).locator('h3')).toHaveText('The Climbing Rocks');
  await drawing(page).click();
  await expect(page.locator('#detail-viewer-close')).toBeFocused();
  await expect(page.locator('#detail-viewer-image')).toHaveCSS('object-fit','contain');
  await expect(page.locator('#detail-viewer-caption')).toContainText('two climbing rocks');
  const zoom=page.locator('#detail-viewer-zoom');
  await expect(zoom).toBeEnabled();
  expect(await dialog(page).evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  if(width===390 || width===1440){
    const audit = await new AxeBuilder({page}).include('#detail-drawing-viewer').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  }
  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed','true');
  expect(await page.locator('#detail-viewer-stage').evaluate(e=>e.scrollWidth>e.clientWidth && e.scrollLeft>0)).toBe(true);
  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed','false');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).not.toBeVisible();
  await expect(drawing(page)).toBeFocused();
  await expect(page.locator('html')).not.toHaveCSS('overflow','hidden');
});
