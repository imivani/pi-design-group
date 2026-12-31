import { test, expect } from '@playwright/test';
import { projects } from '../src/data/projects';
import { projectDetails } from '../src/data/project-details';
import { projectSequence } from '../src/data/project-sequence';
import { comparisons } from '../src/data/comparisons';

test('each image appears once across the opening, comparison, selected views and drawings',()=>{
  let count=0;
  for(const project of projects) {
    const {gallery}=projectDetails(project);
    const compare=comparisons.find(item=>item.project.id===project.id);
    const {panels,extras,drawings,closing,companion}=projectSequence(project.id,gallery,compare);
    const positions=[0,...(companion ? [companion.index] : []),...(compare ? [compare.drawingIndex,compare.photoIndex] : []),
      ...panels.flatMap(row=>row.figures.map(f=>f.index)),...extras.map(f=>f.index),...drawings.map(f=>f.index),
      ...(closing ? [closing.index] : [])];
    expect(positions.sort((a,b)=>a-b),project.id).toEqual(gallery.map((_,i)=>i));
    expect(drawings.every(f=>f.image.medium==='drawing')).toBe(true);
    count+=gallery.length;
  }
  expect(count).toBe(284);
});

test('the Crestmont West shade is in place before a slow cover is decoded and stays there',async({page})=>{
  let release!:()=>void;
  const gate=new Promise<void>(r=>{release=r});
  await page.route(/\/media\/(?:previews|wide|gallery)\/crestmont-west/,async route=>{
    await gate;await route.continue().catch(()=>{});
  });
  try {
    await page.goto('/crestmontwest/',{waitUntil:'domcontentloaded'});
    const shade=page.locator('.cover-shade');
    const photo=page.locator('#project-opening-image');
    const sample=()=>shade.evaluate(el=>{
      const cs=getComputedStyle(el);
      const frame=el.getBoundingClientRect();
      return {background:cs.backgroundImage,opacity:cs.opacity,rect:[frame.top,frame.left,frame.width,frame.height],
        above:Number(cs.zIndex)>0,animation:cs.animationName,
        transition:getComputedStyle(document.querySelector('#project-opening-image')!).viewTransitionName};
    });
    await expect(shade).toBeVisible();
    expect(await photo.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBe(0);
    const early=await sample();
    expect(early).toMatchObject({background:expect.stringContaining('linear-gradient'),opacity:'1',rect:[0,0,1440,1000],above:true,animation:'none',transition:'none'});
    await expect(page.locator('.project-hero-gallery')).toHaveAttribute('style',/data:image\/webp/);
    release();
    await photo.evaluate((img:HTMLImageElement)=>img.decode());
    await expect(photo).toHaveCSS('opacity','1');
    await expect(page.locator('html')).toHaveAttribute('data-project-arrival','done');
    expect(await sample()).toEqual(early);
  } finally {release()}
});

test('Seton gives the opening one introduction, with title-case credits on request',async({page})=>{
  await page.goto('/seton/');
  const panel=page.locator('#project-information');
  await expect(panel.locator('.project-intro p')).toHaveCount(1);
  await expect(panel.locator('summary')).toHaveText('Project Details');
  await expect(panel.locator('dt').first()).not.toBeVisible();
  await expect(panel.locator('a')).toHaveText('Discuss a Project');
  const cap=page.locator('.primary-figure [data-figure-caption]');
  expect(await cap.evaluate(el=>el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
  await panel.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(panel.locator('dt')).toHaveText(['Landscape Design','Architecture','Project Year']);
  await expect(panel.locator('dt').last()).toBeInViewport();
  await page.keyboard.press('Space');
  await expect(panel.locator('dt').first()).not.toBeVisible();
});

test('the opening frames the subject across portrait, landscape and ultrawide screens',async({page})=>{
  await page.goto('/darcy/');
  for(const [width,height] of [[390,844],[568,320],[768,1024],[1440,900],[3440,1440],[5120,1440]]) {
    await page.setViewportSize({width,height});
    const image=page.locator('.primary-figure .gallery-link');
    await expect.poll(()=>image.boundingBox()).toEqual({x:0,y:0,width,height});
    await expect(page.locator('#project-title')).toBeInViewport({ratio:.99});
    await expect(page.locator('#project-hero-next')).toBeInViewport({ratio:.99});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await expect.poll(()=>page.locator('#project-opening-image').evaluate((el:HTMLImageElement)=>el.currentSrc)).toContain('/media/wide/');
});

test('the credits and service scope open instantly with reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [path,selector] of [['/seton/','.project-credits'],['/services/commercial/','.service-scope-details']]) {
    await page.goto(path);
    const details=page.locator(selector);
    await details.locator('summary').click();
    await expect(details).toHaveAttribute('open','');
    expect(await details.evaluate(el=>getComputedStyle(el,'::details-content').transitionDuration)).toBe('0s');
  }
});

test('standalone photographs fill the intended space before and after loading',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const singles=projects.flatMap(project=>{
    const {gallery}=projectDetails(project);
    const compare=comparisons.find(item=>item.project.id===project.id);
    const insets=projectSequence(project.id,gallery,compare).panels.filter(row=>row.kind==='inset');
    return insets.map((row,index)=>({path:project.path,index,image:row.figures[0].image}));
  });
  expect(singles.some(item=>item.path==='redstone')).toBe(true);
  for(const {path,index,image} of singles) {
    await page.setViewportSize({width:1920,height:1080});
    await page.goto('/'+path+'/');
    const img=page.locator('.gallery-panel--inset img').nth(index);
    const before=(await img.boundingBox())!;
    expect(before.width,path).toBeGreaterThan(Math.min(image.width,940)*.93);
    await img.scrollIntoViewIfNeeded();
    await img.evaluate((node:HTMLImageElement)=>node.decode());
    expect((await img.boundingBox())!.width,path).toBeCloseTo(before.width,0);
    await page.setViewportSize({width:390,height:844});
    expect((await img.boundingBox())!.width,path).toBeGreaterThan(330);
  }
});
