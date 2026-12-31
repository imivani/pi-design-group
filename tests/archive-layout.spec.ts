import { chooseFilter } from './choose-project-filter';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('a grid image responds to a pointer while the caption and neighbours stay fixed',async({page})=>{
  await page.goto('/projects/');
  const item=page.locator('[data-project="crestmont-west"]');
  const image=item.locator('.archive-image img');
  const title=item.locator('h2');
  const neighbour=page.locator('[data-project="william-street"]');
  await expect(item).toHaveAttribute('data-reveal-state','done');
  await expect(neighbour).toHaveAttribute('data-reveal-state','done');
  const before=await title.boundingBox();
  const side=await neighbour.boundingBox();
  await image.hover();
  await expect(image).toHaveCSS('transform','matrix(1.055, 0, 0, 1.055, 0, 0)');
  expect(await title.boundingBox()).toEqual(before);
  expect(await neighbour.boundingBox()).toEqual(side);
  await expect(item.locator('.archive-image')).toHaveCSS('overflow','hidden');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(image).toHaveCSS('transform','none');
  await image.click();
  await expect(page.locator('h1')).toHaveText('Crestmont West');
});

test('a drawing can be found and opened in one tap on a narrow phone', async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:320,height:760}});
  try{
    const page=await context.newPage();
    await page.goto('/projects/');
    await chooseFilter(page,'category','commercial',true);
    await page.locator('#project-search').fill('Bassano');
    const item=page.locator('.archive-item:visible');
    await expect(item).toHaveCount(1);
    await expect(item.locator('.archive-medium')).toHaveText('Landscape Drawing');
    await expect(item.locator('img')).toHaveCSS('object-fit','contain');
    await item.locator('a').tap();
    await expect(page.locator('h1')).toHaveText('Bassano Plaza');
    await expect(page.locator('.primary-figure img')).toHaveCSS('object-fit','contain');
    await expect(page.locator('#project-hero-next')).toHaveCount(0);
    await page.locator('.project-breadcrumb [data-gallery-index]').tap();
    await expect(page.locator('#image-viewer')).toBeVisible();
    await expect(page.locator('#viewer-medium')).toHaveText('Drawing');
    await page.locator('#viewer-close').tap();
    await page.locator('.project-breadcrumb [data-back-projects]').tap();
    await expect(page.locator('#project-category')).toHaveValue('commercial');
    await expect(page.locator('#project-search')).toHaveValue('Bassano');
  } finally {await context.close();}
});

test('at every layout size grid and index keep a visible, correctly labelled selection',async({page})=>{
  await page.goto('/projects/');
  for(const width of [320,390,680,768,1024,1100,1280,1440,1920]){
    await page.setViewportSize({width,height:900});
    const select=page.locator('#project-category');
    const filters=page.locator('.archive-filters');
    if(width<1024){
      await expect(page.locator('#project-category-trigger')).toBeVisible();
      await chooseFilter(page,'category','industrial');
    }else{
      await expect(filters).toBeVisible();
      await filters.locator('[data-filter="all"]').click();
      const target=filters.locator('[data-filter="industrial"]');
      await target.click();
      await expect.poll(async()=>{
        const a=(await target.boundingBox())!,b=(await filters.locator('.filter-indicator').boundingBox())!;
        return Math.max(Math.abs(a.x-b.x),Math.abs(a.width-b.width));
      }).toBeLessThan(1.5);
    }
    await expect(select).toHaveValue('industrial');
    await page.getByRole('button',{name:'Index',exact:true}).click();
    const list=page.locator('.archive-item:visible h2');
    const names=await list.allTextContents();
    expect(names.length).toBeGreaterThan(1);
    expect(names).toEqual([...names].sort((a,b)=>a.localeCompare(b)));
    for(const view of ['grid','index']){
      await page.locator('button[data-view="'+view+'"]').click();
      await expect(page.locator('#project-collection')).toHaveAttribute('data-view',view);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
    }
  }
  const result=await new AxeBuilder({page}).include('#projects').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});

test('full-width contact links and footer navigation fit small screens',async({page})=>{
  await page.goto('/');
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:850});
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('.contact-panel')).toHaveCSS('border-radius','0px');
    const contact=(await page.locator('.contact-panel').boundingBox())!;
    const links=page.locator('#contact a');
    await expect(links).toHaveCount(3);
    await expect(links.nth(1)).toHaveAttribute('href','mailto:peter@pidesigngroup.ca');
    await expect(links.nth(2)).toHaveAttribute('href','tel:+14035104071');
    for(const link of await links.all()){
      const box=(await link.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(contact.x);
      expect(box.x+box.width).toBeLessThanOrEqual(contact.x+contact.width+1);
    }
  }
  const result=await new AxeBuilder({page}).include('#contact').include('footer').analyze();
  expect(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  await page.locator('.footer-return').click();
  await expect(page.locator('#hero')).toBeInViewport();
});

test('menu filters track keyboard navigation, the URL, back, and cancellation', async ({page}) => {
  await page.goto('/projects/?media=drawings');
  const media = page.locator('#project-media-trigger');
  await expect(media).toHaveText('Drawings');
  await expect(page.locator('.archive-choice select:visible')).toHaveCount(0);
  await expect(page.locator('#project-count')).toHaveClass(/sr-only/);
  await media.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option',{name:'Drawings'})).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('option',{name:'Photos'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(media).toHaveText('Photos');
  await expect(media).toBeFocused();
  await expect(page).toHaveURL(/media=photos/);
  await page.keyboard.press('Space');
  await expect(page.getByRole('option',{name:'Photos'})).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('option',{name:'Renderings'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(media).toHaveText('Photos');
  await expect(media).toBeFocused();
  await page.locator('.archive-item:visible a').first().click();
  await expect(page.locator('#project-title')).toBeVisible();
  await page.goBack();
  await expect(media).toHaveText('Photos');
});

test('a missing menu bundle leaves a usable media filter', async({page})=>{
  await page.route('**/archive-select.tsx*',route=>route.abort());
  await page.goto('/projects/');
  const fallback=page.locator('#project-media');
  await expect(fallback).toBeVisible();
  await fallback.selectOption('photos');
  await expect(page).toHaveURL(/media=photos/);
  expect(await page.locator('.archive-item:visible').count()).toBeGreaterThan(0);
  await expect(page.locator('#project-media-trigger')).toHaveCount(0);
});
