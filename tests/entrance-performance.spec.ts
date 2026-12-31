import {test,expect} from '@playwright/test';
for(const path of ['about','contact'])test(`${path} entrance starts before its module and never restarts`,async({page})=>{
 await page.addInitScript(()=>{(window as any).starts=[];document.addEventListener('animationstart',event=>{if(event.animationName==='pi-page-arrive')(window as any).starts.push({tag:(event.target as Element).tagName,at:performance.now(),opacity:getComputedStyle(event.target as Element).opacity,frames:((event.target as Element).getAnimations().find(a=>a instanceof CSSAnimation && a.animationName==='pi-page-arrive')?.effect as KeyframeEffect)?.getKeyframes().map(k=>k.opacity)});});});
 await page.route(`**/src/scripts/${path==='about'?'about':'contact-page'}.ts*`,async route=>{await new Promise(r=>setTimeout(r,2400));await route.continue();});
 await page.goto('/'+path);
 await expect.poll(()=>page.evaluate(()=>(window as any).starts.length)).toBe(path==='about'?3:2);
 const starts=await page.evaluate(()=>(window as any).starts);
 expect(starts.length).toBe(path==='about'?3:2);
 expect(starts.every((s:any)=>s.frames?.[0]==='0' && s.frames?.at(-1)==='1')).toBe(true);
 await expect(page.locator(path==='about'?'#about-title':'.inquiry-content')).toHaveCSS('opacity','1');
 await page.waitForTimeout(2600);expect(await page.evaluate(()=>(window as any).starts.length)).toBe(starts.length);
});
test('icons fit narrow screens and decorative backgrounds avoid live blur',async({page})=>{
 await page.setViewportSize({width:320,height:900});await page.goto('/');
 await expect(page.locator('.selected-controls button svg')).toHaveCount(2);
 await expect(page.locator('#services .service-page-link')).toHaveCount(3);
 await expect(page.locator('#services svg')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(page.locator('.selected-photo img').first()).toHaveCSS('filter','none');
 await expect(page.locator('#site-header')).toHaveCSS('backdrop-filter','none');
 const charcoal='rgb(24, 24, 26)';
 await expect(page.locator('#featured')).toHaveCSS('background-color',charcoal);
 await expect(page.locator('#hero')).toHaveCSS('background-color',charcoal);
 await expect(page.locator('.hero-media')).toHaveCSS('filter','none');
 await expect(page.locator('.hero-media')).toHaveCSS('transform','none');
 await expect(page.locator('#hero-video')).toHaveCSS('transition-duration','0s');
 expect(await page.locator('.hero-scrim').evaluate(el=>getComputedStyle(el).backgroundImage)).not.toContain(charcoal);
});

test('each screen downloads only the still matching its opening film frame',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const [width,filename] of [[390,'hero-phone-poster.webp'],[1440,'hero-poster.webp']] as const) {
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    const state = await page.locator('.hero-poster').evaluate(async (poster:HTMLImageElement)=>{
      await poster.decode();
      const video = document.querySelector<HTMLVideoElement>('#hero-video')!;
      return {
        file:new URL(poster.currentSrc).pathname.split('/').pop(),
        stillPosition:getComputedStyle(poster).objectPosition,
        filmPosition:getComputedStyle(video).objectPosition,
        posters:performance.getEntriesByType('resource').filter(item=>item.name.includes('-poster.webp')).length,
        ratio:poster.naturalWidth/poster.naturalHeight
      };
    });
    expect(state.file).toBe(filename);
    expect(state.posters).toBe(1);
    expect(state.ratio).toBeCloseTo(width<768?3/4:16/9,3);
    expect(state.stillPosition).toBe(state.filmPosition);
  }
});
