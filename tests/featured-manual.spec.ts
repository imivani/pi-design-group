import { test, expect, type Page } from '@playwright/test';

const stage = (page: Page) => page.locator('#selected-stage');
const active = (page: Page) => stage(page).locator('[data-active="true"]');
const next = (page: Page) => stage(page).locator('[data-feature-step="1"]');
const previous = (page: Page) => stage(page).locator('[data-feature-step="-1"]');
const setonImage = /\/media\/(previews\/seton-crossing-\d+|gallery\/seton-crossing\/usb-img_2443)\.webp/;
async function show(page: Page) {
  await page.goto('/');
  await stage(page).scrollIntoViewIfNeeded();
  await expect.poll(() => active(page).locator('.selected-photo img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
}
async function selected(page: Page, name: string, path: string, position: number) {
  const current = active(page);
  await expect(current.locator('h3')).toHaveText(name);
  await expect(current).toHaveAttribute('href',path);
  await expect(current).not.toHaveAttribute('inert','');
  await expect(stage(page).locator('[data-feature-scene][inert][aria-hidden=true]')).toHaveCount(2);
  await expect(stage(page).locator('[data-feature-index]')).toHaveText(String(position));
  await expect.poll(() => current.locator('.selected-photo img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
}

test('the visitor controls the pace even after a long dwell, hover or refocus', async ({page}) => {
  await page.clock.install();
  await show(page);
  await active(page).hover();
  await page.clock.fastForward(30000);
  await selected(page,'Crestmont West','/crestmontwest/',1);
  await next(page).click();
  await page.clock.fastForward(60000);
  await selected(page,'Seton Crossing','/seton/',2);
});

test('buttons change the photograph, name, position and target as a single unit', async ({page}) => {
  await show(page);
  await previous(page).click();
  await selected(page,'D’Arcy','/darcy/',3);
  await expect(page.locator('[data-feature-status]')).toHaveText('D’Arcy, project 3 of 3');
  await next(page).click();
  await selected(page,'Crestmont West','/crestmontwest/',1);
  await next(page).click();
  await selected(page,'Seton Crossing','/seton/',2);
  await active(page).locator('.selected-photo img').click();
  await expect(page).toHaveURL(/\/seton\/$/);
  await expect(page.locator('#project-title')).toHaveText('Seton Crossing');
});

test('arrow keys keep focus on the new scene and Enter opens the linked work', async ({page}) => {
  await show(page);
  await active(page).focus();
  await page.keyboard.press('ArrowLeft');
  await selected(page,'D’Arcy','/darcy/',3);
  await expect(active(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#project-title')).toHaveText('D’Arcy');
});

test('slow downloads cannot replace a later selection or steal focus', async ({page}) => {
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(setonImage, async route => { await held; await route.continue().catch(() => {}); });
  try {
    await show(page);
    await next(page).click();
    await expect(stage(page)).toHaveAttribute('aria-busy','true');
    await selected(page,'Crestmont West','/crestmontwest/',1);
    await next(page).click();
    await selected(page,'D’Arcy','/darcy/',3);
    release();
    await expect.poll(() => page.locator('#featured [data-project-card="seton-crossing"] .selected-photo img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await selected(page,'D’Arcy','/darcy/',3);
    await expect(next(page)).toBeFocused();
    await expect(stage(page)).not.toHaveAttribute('aria-busy','true');
  } finally { release(); }
});

test('a failed photograph keeps the last scene visible and retries on the next click', async ({page}) => {
  await page.route(setonImage, route => route.abort());
  await show(page);
  await next(page).click();
  await expect(page.locator('[data-feature-error]')).toBeVisible();
  await selected(page,'Crestmont West','/crestmontwest/',1);
  await page.unroute(setonImage);
  await next(page).click();
  await selected(page,'Seton Crossing','/seton/',2);
  await expect(active(page).locator('.selected-photo img')).toHaveCSS('opacity','1');
  await expect(page.locator('[data-feature-error]')).toBeHidden();
  await expect(active(page).locator('.media-unavailable')).toHaveCount(0);
});

for (const setting of ['reduced','off']) test(setting + ' motion removes sliding and preserves manual navigation', async ({page}) => {
  await page.addInitScript(value => localStorage.setItem('pi-motion',value),setting);
  await show(page);
  await next(page).click();
  await selected(page,'Seton Crossing','/seton/',2);
  await expect(stage(page).locator('[data-active=true] .selected-photo img')).toHaveCSS('transform','none');
  expect(await stage(page).evaluate(element => element.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)).toBe(0);
  await previous(page).click();
  await selected(page,'Crestmont West','/crestmontwest/',1);
});

test('touch swipe changes projects while a tap follows the project link', async ({browser,baseURL}) => {
  const context = await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const page = await context.newPage();
  try {
    await show(page);
    const box = (await active(page).locator('.selected-photo img').boundingBox())!;
    const client = await context.newCDPSession(page);
    const y = Math.round(box.y+box.height/2);
    const touch = (type:'touchStart'|'touchMove'|'touchEnd',x=0) => client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    const initialY = await page.evaluate(()=>scrollY);
    await touch('touchStart',296);
    for (const x of [270,240,212,160,105]) await touch('touchMove',x);
    await touch('touchEnd');
    await selected(page,'Seton Crossing','/seton/',2);
    await expect(page).toHaveURL(/:\d+\/$/);
    expect(await page.evaluate(()=>scrollY)).toBe(initialY);
    await touch('touchStart',195);
    await page.waitForTimeout(70);
    await touch('touchEnd');
    await expect(page.locator('h1')).toHaveText('Seton Crossing');
  } finally { await context.close(); }
});
