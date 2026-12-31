import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { projects } from '../src/data/projects.ts';
import { services } from '../src/data/services.ts';
import { chromium, expect as playwrightExpect } from '@playwright/test';

const expect = playwrightExpect.configure({ timeout: 20000 });

const supplied=process.argv[2];
assert(supplied,'Usage: node scripts/verify-live.mjs https://your-deployment.example/');
const target=new URL(supplied);
assert(['https:','http:'].includes(target.protocol),'Use an HTTP(S) website URL.');
assert(!target.username&&!target.password&&!target.search,'Use the public URL without credentials or query tokens.');
target.hash='';
if(!target.pathname.endsWith('/'))target.pathname+='/';
const base=target.pathname;
const normalPath=path=>path.replace(/\/$/,'')||'/';
const output='design/review';
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
const report={url:target.href,checks:{},mobile:[],errors};
let activePage;
const observe=(page,label)=>{
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>errors.push({page:label,error:error.message}));
  page.on('response',response=>{
    const url=new URL(response.url());
    if(url.origin===target.origin&&response.status()>=400)errors.push({page:label,status:response.status(),path:url.pathname});
  });
};
const readyImage=locator=>expect.poll(()=>locator.evaluate(image=>image.complete&&image.naturalWidth>0),{timeout:20000}).toBe(true);
const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const homeReady=page=>expect(page.locator('html')).toHaveAttribute('data-enhanced','true');
const progress=phase=>console.log(JSON.stringify({phase}));

try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
  await context.addInitScript(()=>{
    localStorage.setItem('pi-motion','system');
    window.liveHomeEntrances=[];
    document.addEventListener('pi:home-return',event=>window.liveHomeEntrances.push(event.detail.phase));
  });
  const page=activePage=await context.newPage();
  observe(page,'desktop');
  const response=await page.goto(target.href,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200,'The public homepage must be accessible without a login.');
  await homeReady(page);
  assert.equal(new URL(page.url()).origin,target.origin,'The URL redirected away from the website.');
  await expect(page.locator('#hero-title')).toBeVisible();
  await readyImage(page.locator('.hero-poster'));
  await expect.poll(()=>page.locator('#hero-video').evaluate(video=>video.readyState>=2&&!video.paused),{timeout:25000}).toBe(true);
  const videoURL=await page.locator('#hero-video').evaluate(video=>video.currentSrc||video.src||video.dataset.src);
  const videoResponse=await page.request.get(videoURL,{headers:{Range:'bytes=0-1023'}});
  assert([200,206].includes(videoResponse.status()),'The hero video asset must be available.');
  assert.match(videoResponse.headers()['content-type']||'',/^video\/mp4/);
  report.checks.homeVideo={playing:true,rangeSupported:videoResponse.status()===206};
  assert(await noOverflow(page),'Desktop homepage overflows horizontally.');
  await page.screenshot({path:`${output}/live-desktop-hero.png`});
  progress('Homepage and video passed');

  const links=await page.locator('#project-collection .archive-link').evaluateAll(elements=>elements.map(element=>({href:element.href,id:element.dataset.projectCard})));
  assert.equal(links.length,projects.length);
  assert.deepEqual(links.map(link=>link.id).sort(),projects.map(project=>project.id).sort());
  const projectById=new Map(projects.map(project=>[project.id,project]));
  assert.equal(new Set(links.map(link=>link.href)).size,projects.length);
  for(let offset=0;offset<links.length;offset+=4){
    await Promise.all(links.slice(offset,offset+4).map(async link=>{
      assert.equal(new URL(link.href).origin,target.origin);
      assert.equal(new URL(link.href).pathname,base+projectById.get(link.id).path+'/');
      const result=await page.request.get(link.href);
      assert.equal(result.status(),200,`Project route ${link.id} is unavailable.`);
      assert((await result.text()).includes(`data-project-id="${link.id}"`),`Project route ${link.id} returned the wrong page.`);
    }));
  }
  report.checks.projectRoutes=links.length;
  progress('All '+links.length+' project addresses passed');

  const homeCharcoal='rgb(24, 24, 26)';
  const stage=page.locator('#selected-stage');
  const current=stage.locator('[data-feature-scene][data-active="true"]');
  await stage.scrollIntoViewIfNeeded();
  await expect(page.locator('#featured')).toHaveCSS('background-color',homeCharcoal);
  await expect(page.locator('#hero')).toHaveCSS('background-color',homeCharcoal);
  await expect(current).toHaveAttribute('href',base+'crestmontwest/');
  await readyImage(current.locator('.selected-photo img'));
  await stage.locator('[data-feature-step="1"]').click();
  await expect(current).toHaveAttribute('href',base+'seton/');
  await readyImage(current.locator('.selected-photo img'));
  await stage.locator('[data-feature-step="-1"]').click();
  await expect(current).toHaveAttribute('href',base+'crestmontwest/');
  await expect(current).toHaveCSS('opacity','1');
  await page.locator('#featured').screenshot({path:`${output}/live-desktop-featured.png`});
  report.checks.featured={manualNavigation:true,neutralCharcoal:true};

  await page.locator('[data-menu-trigger=projects]').hover();
  const menu=page.locator('#project-menu-overview');
  await expect(page.locator('#desktop-navigation')).toHaveCSS('opacity','1');
  await menu.locator('[data-project-category=commercial]').hover();
  const preview=menu.locator('[data-project-card="seton-mixed-use"]:visible');
  await preview.hover();
  await readyImage(preview.locator('img'));
  await expect(preview.locator('.menu-preview-action')).toHaveCSS('opacity','1');
  await preview.click();
  await expect(page.locator('h1')).toHaveText('Seton Mixed Use');
  await expect(page.locator('[data-primary-project]')).toHaveAttribute('data-primary-project','seton-mixed-use');
  await readyImage(page.locator('#project-opening-image'));
  report.checks.projectMenu=true;

  await page.locator('#site-header [data-project-search]').click();
  await expect(page.locator('#site-search-dialog')).toBeVisible();
  await page.locator('#site-search-input').fill('D’Arcy');
  await expect(page.locator('[data-search-project="darcy"]')).toBeVisible();
  await page.locator('[data-search-project="darcy"]').click();
  await expect(page).toHaveURL(url=>normalPath(url.pathname)===normalPath(base+'darcy'));
  await expect(page.locator('#project-title')).toHaveText('D’Arcy');
  await expect(page.locator('html')).toHaveAttribute('data-project-arrival',/^(done|skipped)$/);
  await readyImage(page.locator('#project-opening-image'));
  await expect(page.locator('.project-specification')).toHaveCount(1);
  await expect(page.locator('.next-project')).toHaveCSS('background-color','rgb(43, 43, 45)');
  await page.locator('.next-project').scrollIntoViewIfNeeded();
  await page.locator('.next-project').screenshot({path:`${output}/live-desktop-next-project.png`});
  await page.locator('.next-project [data-back-projects]').click();
  await expect(page).toHaveURL(url=>normalPath(url.pathname)===normalPath(base+'projects/'));
  await expect(page.locator('#project-collection .archive-link')).toHaveCount(projects.length);
  await page.goto(new URL(base+'darcy/',target.origin).href,{waitUntil:'domcontentloaded'});
  await page.locator('#site-header .site-wordmark').click();
  await expect(page).toHaveURL(url=>normalPath(url.pathname)===normalPath(base)&&url.hash==='#hero');
  await expect(page.locator('html')).toHaveAttribute('data-home-return','done');
  const entrances=await page.evaluate(()=>window.liveHomeEntrances);
  assert.equal(entrances.length,1);
  assert(['native','fallback'].includes(entrances[0]));
  await expect(page.locator('.hero-copy')).toHaveCSS('opacity','1');
  report.checks.navigation={search:true,projectOpening:true,backToArchive:true,earlyLogoReturn:true,darkNextProject:true};
  await page.goto(new URL('approach/',target).href,{waitUntil:'domcontentloaded'});
  await expect(page.locator('#approach-title')).toHaveText('Our Approach');
  await page.locator('[data-compare-tab="3"]').click();
  const comparison=page.locator('#compare-images');
  await expect(page.locator('[data-compare-note]:visible a')).toHaveAttribute('href',base+'seton/');
  await page.locator('[data-show=plan]').click();
  await expect(comparison).toHaveAttribute('data-view','plan');
  await page.locator('[data-show=built]').click();
  await expect(comparison).toHaveAttribute('data-view','built');
  await expect(comparison).not.toHaveAttribute('data-moving','');
  await comparison.screenshot({path:`${output}/live-approach.png`});
  report.checks.approach=true;

  const serviceChecks=[];
  for (const service of services) {
    await page.goto(new URL('services/'+service.slug+'/',target).href,{waitUntil:'domcontentloaded'});
    await expect(page.locator('#service-title')).toHaveText(service.name);
    const project=projectById.get(service.study.project);
    await readyImage(page.locator('.service-hero-photo img'));
    await expect(page.locator('#scope-title a')).toHaveAttribute('href',base+project.path+'/');
    await page.locator('.service-scope-details summary').click();
    await expect(page.locator('.service-contents')).toBeVisible();
    await expect(page.locator('.service-cta')).toHaveAttribute('href',base+'contact/?type='+service.contactType);
    await expect(page.locator('.service-project')).toHaveCount(3);
    assert(await noOverflow(page),service.name+' overflows horizontally.');
    serviceChecks.push(service.name);
  }
  report.checks.services=serviceChecks;
  await page.locator('.service-cta').click();
  await expect(page.locator('#inquiry-form')).toBeVisible();
  if (target.hostname.endsWith('.github.io'))
    await expect(page.locator('#inquiry-form')).toHaveAttribute('data-delivery','draft');
  report.checks.inquiry=await page.locator('#inquiry-form').getAttribute('data-delivery');
  await page.setViewportSize({width:3440,height:1440});
  await page.goto(new URL('crestmontwest/',target).href,{waitUntil:'domcontentloaded'});
  await readyImage(page.locator('#project-opening-image'));
  await expect(page.locator('.cover-shade')).toHaveCSS('opacity','1');
  await expect(page.locator('#project-title')).toBeInViewport({ratio:.99});
  await expect(page.locator('.primary-figure .gallery-link')).toHaveCSS('width','3440px');
  assert(await noOverflow(page),'Ultrawide project overflows.');
  report.checks.ultrawide=true;
  await context.close();
  progress('Featured projects, hover, search, project navigation and comparison passed');

  for(const width of [390,320]){
    const mobile=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
    const phone=activePage=await mobile.newPage();
    observe(phone,`mobile-${width}`);
    await phone.goto(target.href,{waitUntil:'domcontentloaded'});
    await homeReady(phone);
    await expect(phone.locator('#hero-title')).toBeVisible();
    await readyImage(phone.locator('.hero-poster'));
    assert(await noOverflow(phone),`Homepage overflows at ${width}px.`);
    await phone.screenshot({path:`${output}/live-mobile-${width}-hero.png`});
    await expect(phone.locator('#project-collection .archive-link')).toHaveCount(projects.length);
    await phone.locator('#featured').scrollIntoViewIfNeeded();
    await readyImage(phone.locator('[data-feature-scene][data-active=true] .selected-photo img'));
    await phone.locator('#featured').screenshot({path:`${output}/live-mobile-${width}-featured.png`});
    await phone.locator('.mobile-menu-button').click();
    await expect(phone.locator('#mobile-navigation')).toBeVisible();
    await phone.locator('#mobile-navigation [data-project-search]').click();
    await expect(phone.locator('#site-search-dialog')).toBeVisible();
    await phone.locator('#site-search-input').fill('D’Arcy');
    await phone.locator('[data-search-project="darcy"]').click();
    await expect(phone.locator('#project-title')).toHaveText('D’Arcy');
    await expect(phone.locator('html')).toHaveAttribute('data-project-arrival',/^(done|skipped)$/);
    await readyImage(phone.locator('#project-opening-image'));
    assert(await noOverflow(phone),`Project page overflows at ${width}px.`);
    await phone.screenshot({path:`${output}/live-mobile-${width}-project.png`});
    report.mobile.push({width,overflow:false,search:true,project:true});
    await mobile.close();
  }
  assert.deepEqual(errors,[],'The browser reported errors or unavailable site assets.');
  report.passed=true;
  await fs.writeFile(`${output}/live-verification-report.json`,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
}catch(error){
  report.passed=false;
  report.failure=error.message;
  await fs.writeFile(`${output}/live-verification-report.json`,JSON.stringify(report,null,2));
  if(activePage&&!activePage.isClosed())await activePage.screenshot({path:`${output}/live-failure.png`}).catch(()=>{});
  throw error;
}finally{await browser.close();}
