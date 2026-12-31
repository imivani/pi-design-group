import { test, expect } from '@playwright/test';

test('rapid choices settle on the intended image, name and link with one active layer',async ({page})=>{
  await page.goto('/');
  const stage = page.locator('#selected-stage');
  await stage.scrollIntoViewIfNeeded();
  await stage.evaluate(target => {
    for (const step of [1,1,-1,-1,1,-1,1,1]) target.querySelector<HTMLButtonElement>('[data-feature-step="'+step+'"]')!.click();
  });
  const scene = stage.locator('[data-active=true]');
  await expect(scene).toHaveAttribute('href','/darcy/');
  await expect(scene.locator('h3')).toHaveText('D’Arcy');
  await expect(scene.locator('.selected-photo img')).toHaveAttribute('src',/gallery\/darcy\//);
  await expect.poll(()=>stage.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
  await expect(stage.locator('.selected-scene')).toHaveCount(3);
});

test('a mouse click that follows an intentional hover keeps a menu usable', async ({page})=>{
  await page.goto('/');
  const trigger = page.locator('[data-menu-trigger=projects]');
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded','false');
});

test('continuous borders align with the content frame and headings never use all-caps styling',async({page})=>{
  for(const width of [320,390,768,1440,1920]){
    await page.setViewportSize({width,height:1000});await page.goto('/');
    const frame=await page.evaluate(()=>{
      const body=getComputedStyle(document.body,'::before'),hero=document.querySelector('.hero-main')!.getBoundingClientRect(),section=document.querySelector('#services')!.getBoundingClientRect();
      const uppercase=[...document.querySelectorAll('h1,h2,h3,button,.site-wordmark')].filter(element=>getComputedStyle(element).textTransform==='uppercase').length;
      return {rule:parseFloat(body.width),hero:hero.width,section:section.width,overflow:document.documentElement.scrollWidth>innerWidth,uppercase};
    });
    expect(frame.rule).toBeCloseTo(frame.hero,0);expect(frame.hero).toBeCloseTo(frame.section,0);expect(frame.overflow).toBe(false);expect(frame.uppercase).toBe(0);
    await expect(page.locator('.hero .hero-intro p')).toBeInViewport();
  }
});
