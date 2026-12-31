import { test, expect, type Page } from '@playwright/test';
import { projects } from '../src/data/projects';

const nav = (page: Page) => page.locator('#desktop-navigation');
const overview = (page: Page) => page.locator('#project-menu-overview');
const cards = (page: Page) => overview(page).locator('.project-menu-preview:visible');
const category = (page: Page,id: string) => overview(page).locator('[data-project-category="'+id+'"]');

test('the pointer may stop in the gap before selecting a preview',async({page})=>{
  await page.goto('/projects/');
  const button=page.locator('[data-menu-trigger=projects]');
  await button.hover();
  await expect(nav(page)).toHaveCSS('opacity','1');
  const b=(await button.boundingBox())!;
  const panel=(await nav(page).boundingBox())!;
  await page.mouse.move(b.x+b.width/2,(b.y+b.height+panel.y)/2);
  await page.waitForTimeout(420); // Longer than the dismissal debounce.
  await expect(nav(page)).toHaveAttribute('data-open','true');
  await category(page,'commercial').hover();
  await expect(cards(page).nth(1)).toHaveAttribute('data-project-card','seton-mixed-use');
  await cards(page).nth(1).hover();
  await expect(cards(page).nth(1).locator('.menu-preview-action')).toHaveCSS('opacity','1');
  await expect(cards(page).nth(1).locator('img')).toHaveCSS('transform','matrix(1.055, 0, 0, 1.055, 0, 0)');
  await cards(page).nth(1).click();
  await expect(page.locator('h1')).toHaveText('Seton Mixed Use');
  await expect(page.locator('[data-primary-project]')).toHaveAttribute('data-primary-project','seton-mixed-use');
});

test('every menu category shows only its own projects and retains a stable frame',async({page})=>{
  await page.goto('/');
  await page.locator('[data-menu-trigger=projects]').click();
  await expect(nav(page)).toHaveCSS('opacity','1');
  // The 155 ms fade ends before the 220 ms slide. Measure the settled panel.
  await nav(page).evaluate(async el => {
    await Promise.allSettled(el.getAnimations().map(animation => animation.finished));
  });
  const first=await nav(page).boundingBox();
  for(const id of ['commercial','multifamily','industrial','single-homes','infrastructure','hospitality','all']){
    await category(page,id).hover();
    const area=overview(page).locator('.project-menu-previews');
    await expect(area).toHaveAttribute('data-category',id);
    const matching=projects.filter(project=>id==='all'||project.category===id);
    await expect(cards(page)).toHaveCount(Math.min(3,matching.length));
    for(const card of await cards(page).all()) {
      const slug=await card.getAttribute('data-project-card');
      const record=matching.find(p=>p.id===slug)!;
      expect(record).toBeDefined();
      await expect(card).toHaveAttribute('href','/'+record.path+'/');
      await expect(card.locator('.project-menu-preview__name')).toHaveText(record.name);
      await expect(card.locator('img')).toHaveAttribute('alt',record.alt);
    }
    expect(await nav(page).boundingBox()).toEqual(first);
  }
});

test('a late category preview cannot replace the link under a pointer',async({page})=>{
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>release=resolve);
  await page.route('**/media/previews/berkland-exchange-800.webp',async route=>{await gate;await route.continue()});
  await page.goto('/about/');
  await page.locator('[data-menu-trigger=projects]').click();
  const started=page.waitForRequest('**/media/previews/berkland-exchange-800.webp');
  await category(page,'industrial').hover();
  await started;
  await cards(page).first().hover();
  release();
  await expect(cards(page).first().locator('.menu-preview-action')).toHaveCSS('opacity','1');
  await expect(cards(page).first()).toHaveAttribute('href','/crestmontwest/');
});

test('hover opens the full index deliberately and Escape takes one step back',async({page})=>{
  await page.goto('/about/');
  await page.locator('[data-menu-trigger=projects]').hover();
  await page.locator('button[data-catalogue-open]').hover();
  await expect(page.locator('#project-menu-catalogue')).toHaveAttribute('aria-hidden','false');
  await expect(page.locator('[data-catalogue-project]')).toHaveCount(57);
  await page.keyboard.press('Escape');
  await expect(overview(page)).toHaveAttribute('aria-hidden','false');
  await expect(page.locator('button[data-catalogue-open]')).toBeFocused();
});

test('the homepage shows all projects and returns from a filtered selection to the right card',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#projects [data-project]')).toHaveCount(projects.length);
  await page.locator('.selected-heading a').click();
  await expect(page).toHaveURL(/\/#projects$/);
  await page.locator('[data-filter="industrial"]').click();
  await expect(page.locator('.archive-item:visible')).toHaveCount(4);
  const project=page.locator('[data-project="berkland-exchange"] a');
  await project.click();
  await expect(page.locator('h1')).toHaveText('Exchange at Stonegate');
  await page.locator('[data-back-projects]').first().click();
  await expect(page).toHaveURL(/\/?\?category=industrial#projects$/);
  await expect(project).toBeFocused();
  await expect(project).toBeInViewport({ratio:0.98});
});

test('a category chosen deep in the grid shows the first match beneath the controls',async({page})=>{
  await page.goto('/projects/');
  await page.locator('[data-project="single-homes"]').scrollIntoViewIfNeeded();
  await page.locator('[data-filter="commercial"]').click();
  const first=page.locator('.archive-item:visible').first();
  await expect(first).toHaveAttribute('data-project','seton-crossing');
  await expect(first).toBeInViewport({ratio:.98});
  const controls=(await page.locator('.archive-controls').boundingBox())!;
  expect((await first.boundingBox())!.y).toBeGreaterThanOrEqual(controls.y+controls.height);
});

test('opening a project never assigns a stretch transition to the departing thumbnail',async({page})=>{
  await page.goto('/projects/');
  const photo=page.locator('[data-project="crestmont-west"] img');
  await photo.hover();
  await expect(page.locator('[data-project="crestmont-west"] .archive-hover')).toHaveCSS('opacity','1');
  const handle=await photo.evaluateHandle(img=>{
    const link=img.closest('a')!;
    const check={name:''};
    document.addEventListener('click',event=>{
      if (!link.contains(event.target as Node)) return;
      check.name=getComputedStyle(img).viewTransitionName;
      event.preventDefault();
    },{once:true});
    return check;
  });
  await photo.click();
  expect(await handle.evaluate(check=>check.name)).toBe('none');
  await photo.click();
  await expect(page.locator('h1')).toHaveText('Crestmont West');
  await expect(page.locator('html')).toHaveAttribute('data-project-arrival','done');
});

test('new rows start only at the viewport and reveal with a short stagger',async({page})=>{
  await page.goto('/projects/');
  const row=page.locator('.archive-item').nth(18);
  await expect(row).toHaveAttribute('data-reveal-state','pending');
  const timings=await row.evaluate(async el=>{
    el.scrollIntoView({block:'center',behavior:'instant'});
    const siblings=[el,el.nextElementSibling!,el.nextElementSibling!.nextElementSibling!];
    for(let i=0;i<20;i++){
      if(siblings.every(e=>e.getAnimations().length>0)) break;
      await new Promise(r=>requestAnimationFrame(r));
    }
    return siblings.map(e=>{
      const animation=e.getAnimations()[0];
      const effect=animation?.effect as KeyframeEffect;
      return [effect?.getTiming().duration,effect?.getTiming().delay,effect?.getKeyframes()[0]?.opacity];
    });
  });
  expect(timings).toEqual([[480,0,'0'],[480,70,'0'],[480,115,'0']]);
  await expect(row).toHaveAttribute('data-reveal-state','done');
  await expect(row).toHaveCSS('opacity','1');
});

test('a new heading follows the composited cover fade and does not race the previous title', async ({page}) => {
  await page.addInitScript(() => {
    window.addEventListener('pagereveal', event => {
      const transition = (event as PageRevealEvent).viewTransition;
      if (!transition) return;
      void transition.ready.then(() => {
        const timing = document.getAnimations().flatMap(animation => {
          if (!(animation instanceof CSSAnimation) || !animation.effect) return [];
          const {duration, delay} = animation.effect.getTiming();
          return [{name:animation.animationName, duration:Number(duration), delay}];
        });
        sessionStorage.setItem('pi-heading-test', JSON.stringify({path:location.pathname,timing}));
      }).catch(() => {});
    });
  });
  const captured = async (path:string) => {
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('pi-heading-test') || '{}').path
    )).toBe(path);
    return await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('pi-heading-test')!).timing
    ) as {name:string;duration:number;delay:number}[];
  };
  await page.goto('/seton/');
  await page.locator('[data-menu-trigger="projects"]').hover();
  await overview(page).locator('[data-project-card="crestmont-west"]').click();
  await expect(page.locator('#project-title')).toHaveText('Crestmont West');
  const project = await captured('/crestmontwest/');
  const outgoing = project.find(entry => entry.name === 'pi-leave')!;
  const title = project.find(entry => entry.name === 'pi-project-intro-arrive')!;
  // The photograph, scrim and site header must dissolve together. Capturing
  // a second photo would hide the scrim until the transition finished.
  const cover = project.find(entry => entry.name === 'pi-enter')!;
  expect(project.some(entry => entry.name === 'pi-project-photo-arrive')).toBe(false);
  expect(outgoing.duration).toBeGreaterThan(0);
  expect(cover.duration).toBe(outgoing.duration);
  expect(cover.delay).toBe(outgoing.delay);
  expect(title.delay).toBeGreaterThan(cover.delay + cover.duration / 2);
  expect(title.delay + title.duration).toBeLessThan(600);
  await expect(page.locator('html')).toHaveAttribute('data-project-arrival','done');
  await page.locator('.desktop-nav a[href="/approach/"]').click();
  await expect(page.locator('#approach-title')).toHaveText('Our Approach');
  const approach = await captured('/approach/');
  const previous = approach.find(entry => entry.name === 'pi-leave')!;
  const titles = approach.filter(entry => entry.name === 'pi-page-arrive');
  expect(titles.length).toBeGreaterThan(0);
  expect(Math.min(...titles.map(t => t.delay))).toBeGreaterThanOrEqual(previous.delay + previous.duration);
});
