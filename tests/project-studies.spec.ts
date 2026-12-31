import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { comparisons } from '../src/data/comparisons';
import { projectPath } from '../src/data/projects';

for (const study of comparisons) {
  test(study.project.name+' opens the correct comparison, drawing and photograph',async({page})=>{
    const path=projectPath(study.project);
    await page.goto(path);
    const anchor=page.getByRole('link',{name:'Compare Plan & Photo'});
    await expect(anchor).toBeInViewport();
    await anchor.click();
    await expect(page).toHaveURL(path+'#plan-and-photo');
    const comparison=page.locator('#plan-and-photo');
    const frame=comparison.locator('.compare-images');
    await expect(comparison).toBeFocused();
    await expect(frame).toBeInViewport({ratio:.98});
    await expect(comparison.getByRole('heading')).toHaveText(study.title);
    await expect(frame.locator('[data-layer="built"] img')).toHaveAttribute('src',study.built.src);
    await expect(frame.locator('[data-layer="plan"] img')).toHaveAttribute('src',study.plan.src);
    const slider=page.getByRole('slider');
    await slider.focus();
    await slider.press('Home');
    await expect(frame).toHaveAttribute('data-view','built');
    await slider.press('End');
    await expect(frame).toHaveAttribute('data-view','plan');
    await comparison.getByRole('button',{name:'Compare',exact:true}).click();
    await expect(slider).toHaveValue('42');
    for(const [name,index,src] of [
      ['Full Drawing',study.drawingIndex,study.plan.src],['Full Photo',study.photoIndex,study.built.src]
    ] as const){
      const link=comparison.getByRole('link',{name});
      await expect(link).toHaveAttribute('data-gallery-index',String(index));
      await expect(link).toHaveAttribute('href',src);
      await link.click();
      await expect(page.locator('#viewer-image')).toHaveAttribute('src',src);
      await page.keyboard.press('Escape');
      await expect(page.locator('#image-viewer')).toBeHidden();
      await expect(link).toBeFocused();
    }
    const audit=await new AxeBuilder({page}).include('#plan-and-photo').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
  });
}

test('the plan, photo, controls and zoom links fit at intermediate and compact widths',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/evanston/#plan-and-photo');
  for (const width of [320,360,390,568,700,767,768,900,959,960,1100,1440,1700]) {
    await page.setViewportSize({width,height:844});
    const stage=page.locator('#compare-images');
    const bar=page.locator('.compare-view');
    await stage.scrollIntoViewIfNeeded();
    for (const mode of ['built','split','plan','split']){
      await bar.locator('[data-show="'+mode+'"]').click();
      await expect(stage).not.toHaveAttribute('data-moving','');
      const result=await stage.evaluate(el=>{
        const box=el.getBoundingClientRect();
        const photo=el.querySelector('[data-layer=built] img')!.getBoundingClientRect();
        const tools=document.querySelector('.study-tools')!.getBoundingClientRect();
        const control=document.querySelector('.compare-view')!.getBoundingClientRect();
        const width=box.width * (el.getAttribute('data-view')==='built'?1:.58);
        return {
          covers:photo.left<=box.right-width+1 && photo.right>=box.right-1 && photo.top<=box.top+1 && photo.bottom>=box.bottom-1,
          overlap:tools.left<control.right && tools.right>control.left && tools.top<control.bottom && tools.bottom>control.top,
          clipped:document.documentElement.scrollWidth>innerWidth,
        };
      });
      expect(result,mode+' '+width).toEqual({covers:true,overlap:false,clipped:false});
    }
  }
});

test('all full-size images can still be reached when scripts are disabled',async({browser,baseURL})=>{
  const ctx=await browser.newContext({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
  try{
    const page=await ctx.newPage();
    for(const pair of comparisons){
      await page.goto(projectPath(pair.project));
      const gallery=JSON.parse((await page.locator('#project-gallery-data').textContent())!);
      const hrefs=await page.locator('a.gallery-link').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
      expect(hrefs.sort()).toEqual(gallery.map((g:{src:string})=>g.src).sort());
      await expect(page.locator('.study-tools a').first()).toBeVisible();
      await expect(page.locator('.compare-range')).not.toBeVisible();
    }
  }finally{await ctx.close();}
});
