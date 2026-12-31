import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('selected experience distinguishes years, links, companion projects and unillustrated records',async({page})=>{
  await page.goto('/about/');
  await expect(page.locator('h1')).toHaveText('About Pi Design Group');
  const rows=page.locator('.experience-entry:visible');
  await expect(rows).toHaveCount(8);
  await expect(page.locator('.experience-entry')).toHaveCount(27);
  await page.locator('[data-experience-filter="Commercial"]').click();
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toContainText('2026');
  await expect(rows.filter({hasText:'Seton Crossing'}).locator('a')).toHaveAttribute('href','/seton/');
  for(const name of ['Multifamily','Hospitality','Institutional','Infrastructure']) await page.locator('[data-experience-filter="'+name+'"]').click();
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({hasText:'Seton Sanitary Lift Station'}).locator('a')).toHaveCount(0);
  await expect(rows.filter({hasText:'Sora'}).locator('a')).toHaveCount(1);
  await page.locator('[data-experience-filter="All"]').click();
  await page.locator('.experience-expand').click();
  await expect(rows).toHaveCount(27);
  await expect(rows.filter({hasText:'Summit 77'}).locator('a')).toHaveCount(2);
  await expect(rows.filter({hasText:'Colliery Parc'}).locator('a')).toHaveCount(1);
  await page.locator('.experience-expand').click();
  await expect(rows).toHaveCount(8);
});

test('leadership and keyboard expansion work with reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/about/');
  await expect(page.locator('.principal-bio').first()).toContainText('2004');
  await expect(page.locator('.principal-bio').last()).toContainText('40 years');
  await page.locator('.experience-expand').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.experience-expand')).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('.experience-link:focus')).toHaveCount(1);
  await expect(page.locator('[data-experience-status]')).toHaveText('27 of 27 records shown.');
});

test('about is accessible and fits phone, tablet and desktop',async({page})=>{
  await page.goto('/about/');
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:1000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
    for(const filter of await page.locator('[data-experience-filter]').all()) expect((await filter.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator('.experience-expand').click();
  await expect(page.locator('#experience-list')).toHaveCSS('opacity','1');
  await expect(page.locator('.experience-entry:visible').nth(8)).toHaveCSS('opacity','1');
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});

test('all experience and biographies remain visible without scripts',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,javaScriptEnabled:false});
  try {
    const page=await context.newPage();
    await page.goto('/about/');
    await expect(page.locator('.experience-entry:visible')).toHaveCount(27);
    await expect(page.locator('.principal-bio:visible')).toHaveCount(2);
    await expect(page.locator('.experience-filters')).toBeHidden();
    await expect(page.locator('.experience-expand')).toBeHidden();
  } finally { await context.close(); }
});

test('the two portraits use names and the route into the practice is direct',async({page})=>{
  await page.goto('/about/');
  const photos=page.locator('.principal-portrait img');
  await expect(photos).toHaveCount(2);
  await expect(photos.first()).toHaveAttribute('alt','Peter Imshenetskyy');
  await expect(photos.last()).toHaveAttribute('alt','Terry Klassen');
  await photos.last().scrollIntoViewIfNeeded();
  await expect.poll(()=>photos.evaluateAll(els=>els.every(e=>(e as HTMLImageElement).naturalWidth>0))).toBe(true);
  await page.locator('.about-intro-copy a').click();
  await expect(page).toHaveURL(/\/approach\/$/);
});

test('the profile photograph opens across the entire screen without a missing mobile source',async({page})=>{
  for(const [width,height] of [[390,844],[768,1024],[1099,900],[1100,900],[1440,900],[2800,1330]]){
    await page.setViewportSize({width,height});
    await page.goto('/about/');
    const photo=page.locator('.about-landscape img');
    await expect.poll(()=>photo.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
    const box=(await photo.boundingBox())!;
    expect(Math.abs(box.width-width)).toBeLessThan(1);
    expect(Math.abs(box.y-(await page.locator('#site-header').boundingBox())!.height)).toBeLessThanOrEqual(1);
    await expect(page.locator('#contact-title')).toHaveText('Discuss your next project with us');
    await expect(page.locator('.contact-invitation p')).toHaveCount(0);
  }
});
