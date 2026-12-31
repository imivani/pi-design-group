import { test, expect } from '@playwright/test';

test('switching comparison projects by keyboard preserves the divider and selected link',async({page})=>{
  await page.goto('/approach/');
  const range=page.getByRole('slider');
  await range.press('ArrowRight');
  await expect(range).toHaveValue('43');
  const first=page.getByRole('button',{name:'Crestmont West',exact:true});
  await first.press('End');
  const last=page.getByRole('button',{name:'Seton Crossing',exact:true});
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-compare-note]:visible a')).toHaveAttribute('href','/seton/');
  await expect(range).toHaveValue('43');
  await last.press('Home');
  await expect(first).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-pair]:visible')).toHaveCount(1);
  await expect(page.locator('#compare-images')).not.toHaveAttribute('aria-busy','true');
});

test('dragging is direct and a view change can be interrupted without moving the stage',async({page})=>{
  await page.goto('/approach/');
  await expect(page.locator('html')).not.toHaveAttribute('data-page-entrance','active');
  const frame=page.locator('#compare-images');
  const box=(await frame.boundingBox())!;
  const y=box.y+box.height/2;
  await page.mouse.move(box.x+box.width*.42,y);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.73,y,{steps:12});
  await expect(page.getByRole('slider')).toHaveValue('73');
  await expect(frame).not.toHaveAttribute('data-moving','');
  await page.mouse.up();
  await page.locator('[data-show="plan"]').click();
  await expect(frame).toHaveAttribute('data-moving','');
  await page.locator('[data-show="built"]').click();
  await expect(frame).toHaveAttribute('data-view','built');
  await expect(frame).not.toHaveAttribute('data-moving','');
  expect((await frame.boundingBox())!.height).toBe(box.height);
  await page.getByRole('slider').press('End');
  await expect(page.locator('[data-show=plan]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-pair="0"] [data-layer="plan"] img')).toHaveCSS('filter','none');
});

test('slow images never overwrite a newer selection',async({page})=>{
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>release=resolve);
  await page.route(/\/darcy\/7\.webp|\/gallery-darcy-7\.webp/,async route=>{await gate;await route.continue()});
  try {
    await page.goto('/approach/',{waitUntil:'domcontentloaded'});
    await page.locator('[data-compare-tab="1"]').click();
    await expect(page.locator('#compare-images')).toHaveAttribute('aria-busy','true');
    await expect(page.locator('[data-compare-note]:visible a')).toHaveText('Crestmont West');
    await page.locator('[data-compare-tab="2"]').click();
    await expect(page.locator('[data-compare-note]:visible a')).toHaveText('Evanston');
    release();
    await expect.poll(()=>page.locator('[data-pair="1"] img').evaluateAll(images=>images.every(img=>(img as HTMLImageElement).naturalWidth>0))).toBe(true);
    await expect(page.locator('[data-compare-tab="2"]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('[data-pair]:visible')).toHaveCount(1);
  } finally { release(); }
});

test('a failed pair leaves the old project readable and retries on request',async({page})=>{
  let fail=true;
  await page.route(/\/darcy\/7\.webp|\/gallery-darcy-7\.webp/,route=>fail?route.abort():route.continue());
  await page.goto('/approach/');
  await page.locator('[data-compare-tab="1"]').click();
  await expect(page.locator('.compare-status')).toContainText('retry');
  await expect(page.locator('[data-compare-note]:visible a')).toHaveText('Crestmont West');
  fail=false;
  await page.locator('[data-compare-tab="1"]').click();
  await expect(page.locator('[data-compare-note]:visible a')).toHaveText('D’Arcy');
  await expect(page.locator('.compare-status')).toBeHidden();
});

for(const width of [320,390,768,1440]) test('process, disclosure reversal and all comparison controls fit at '+width,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/approach/');
  for (const i of [0,1,2,3]) {
    const tab=page.locator('[data-compare-tab="'+i+'"]');
    const bounds=(await tab.boundingBox())!;
    expect(bounds.width).toBeGreaterThanOrEqual(44);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    await tab.click();
    await expect(page.locator('[data-pair="'+i+'"]')).toHaveAttribute('data-active','true');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  const step=page.locator('#stage-3');
  await step.locator('summary').click();
  await expect(step).toHaveAttribute('data-expanded','true');
  await expect(page.locator('[data-step-image="2"]')).toHaveAttribute('data-active','true');
  await expect(page.locator('[data-step][open]')).toHaveCount(1);
  const faq=page.locator('.approach-question').last();
  for(let i=0;i<3;i++) await faq.locator('summary').dispatchEvent('click');
  await expect(faq).toHaveAttribute('data-expanded','true');
  await expect(faq.locator('p')).toHaveCSS('opacity','1');
  await expect.poll(()=>faq.locator('.approach-answer').evaluate(el=>el.clientHeight===el.scrollHeight && el.clientHeight>0)).toBe(true);
});

for (const choice of ['reduced','off']) test('the '+choice+' setting removes spatial motion across the archive, menu and plans',async({page})=>{
  await page.addInitScript(value=>localStorage.setItem('pi-motion',value),choice);
  await page.goto('/#projects');
  const first=page.locator('.archive-link').first();
  await first.hover();
  await expect(first.locator('img')).toHaveCSS('transform','none');
  await expect(page.locator('.archive-item[data-reveal-state="pending"]')).toHaveCount(0);
  await page.locator('[data-menu-trigger=projects]').hover();
  await page.locator('.project-menu-preview').first().hover();
  await expect(page.locator('.project-menu-preview img').first()).toHaveCSS('transform','none');
  await page.goto('/approach/');
  await page.locator('[data-show="built"]').click();
  await expect(page.locator('#compare-images')).not.toHaveAttribute('data-moving','');
  await page.locator('[data-compare-tab="2"]').click();
  await expect(page.locator('[data-compare-note]:visible a')).toHaveText('Evanston');
  if (choice==='off') expect(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)).toBe(0);
});
