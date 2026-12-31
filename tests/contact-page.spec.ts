import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const form = (page:Page)=>page.locator('#inquiry-form');
const input = (page:Page,key:string)=>form(page).locator('[name="'+key+'"]');
const send = (page:Page)=>form(page).locator('button[type=submit]');
const draftAddress='mailto:peter@pidesigngroup.ca';
const sample='Please advise on planting, benches & shade for a courtyard.';
const address='example.test+contact@example.org';

test.beforeEach(async({page})=>{
  // All outbound paths are isolated, including the system mail handler and clipboard.
  await page.route('**/api/contact',route=>route.abort());
  await page.addInitScript(()=>{
    const review={mailto:'',copied:''};
    Object.assign(window,{review});
    document.addEventListener('click',event=>{
      const link=(event.target as Element).closest<HTMLAnchorElement>('a[href^="mailto:"]');
      if(link){event.preventDefault();review.mailto=link.href;}
    },true);
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{review.copied=value;}}});
  });
});

async function fill(page:Page,optional=false){
  await input(page,'name').fill('Alex Example');
  await input(page,'email').fill(address);
  await input(page,'location').fill('Calgary, AB');
  if(!await input(page,'projectType').inputValue())await input(page,'projectType').selectOption('Commercial');
  await input(page,'message').fill(sample);
  if(optional){
    await form(page).locator('summary').click();
    await input(page,'organization').fill('Example & Co.');
    await input(page,'stage').selectOption('Concept design');
    await input(page,'timeline').selectOption('Within 3 months');
  }
}

// Exercise the delivery branch on the same markup with a stubbed local endpoint.
// The separate production verifier checks the actual build flag on each host.
async function useDelivery(page:Page){
  await page.route('**/contact/?type=parks',async r=>{
    const res=await r.fetch();
    const html=(await res.text()).replace('data-delivery="draft"','data-delivery="direct"').replace('Open Email Draft','Send Inquiry');
    await r.fulfill({response:res,body:html});
  });
  await page.goto('/contact/?type=parks');
  await expect(form(page)).toHaveAttribute('data-delivery','direct');
  await expect(input(page,'projectType')).toHaveValue('Play & Open Spaces');
}

test('eight inquiry choices change the image, caption and destination and keep typed fields',async({page})=>{
  await page.goto('/contact/');
  await expect(form(page)).toBeVisible();
  await fill(page,true);
  const choices=await page.locator('#inquiry-media-data').evaluate(e=>JSON.parse(e.textContent!));
  expect(choices).toHaveLength(8);
  for (const choice of choices){
    await input(page,'projectType').selectOption(choice.label);
    await expect(page.locator('#inquiry-photo')).toHaveAttribute('src',choice.src);
    await expect(page.locator('#inquiry-photo-link')).toHaveAttribute('href',choice.href);
    await expect(page.locator('#inquiry-photo-caption')).toHaveText(choice.caption);
    await expect(page.locator('#inquiry-photo')).toHaveAttribute('data-kind',choice.kind);
  }
  await expect(page.locator('.inquiry-outgoing')).toHaveCount(0);
  await expect(input(page,'message')).toHaveValue(sample);
  await expect(input(page,'stage')).toHaveValue('Concept design');
});

test('draft mode hands off an encoded email and makes no delivery request or success claim',async({page})=>{
  let attempts=0;
  page.on('request',r=>{if(r.method()==='POST')attempts++});
  await page.goto('/contact/?type=parks');
  await expect(form(page)).toHaveAttribute('data-delivery','draft');
  await expect(send(page)).toHaveText('Open Email Draft');
  await fill(page,true);
  await send(page).click();
  await expect(page.locator('#inquiry-feedback')).toContainText('Draft prepared');
  await expect(page.locator('#inquiry-sent')).toBeHidden();
  const mail=new URL(await page.evaluate(()=>(window as any).review.mailto));
  expect(mail.protocol+mail.pathname).toBe(draftAddress);
  expect(mail.searchParams.get('subject')).toContain('Play & Open Spaces in Calgary, AB');
  const body=mail.searchParams.get('body');
  for(const str of [sample,'Example & Co.','Concept design','Within 3 months','Alex Example',address])expect(body).toContain(str);
  await page.locator('#inquiry-copy').click();
  expect(await page.evaluate(()=>(window as any).review.copied)).toBe(body);
  await input(page,'message').fill('A changed question');
  await expect(page.locator('#inquiry-prepared')).toBeHidden();
  await expect(page.locator('#inquiry-email-link')).toHaveAttribute('href',draftAddress);
  expect(attempts).toBe(0);
});

test('manual copying is possible when clipboard access is unavailable',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:null}));
  await page.goto('/contact/');
  await fill(page);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:null}));
  await page.locator('#inquiry-copy').click();
  const area=page.locator('#inquiry-copy-text');
  await expect(area).toBeFocused();
  await expect(area).toHaveValue(new RegExp('Alex Example'));
  expect(await area.evaluate((a:HTMLTextAreaElement)=>a.selectionEnd-a.selectionStart)).toBe((await area.inputValue()).length);
  await expect(page.locator('#inquiry-sent')).toBeHidden();
});

test('invalid and blank required fields prevent both submission and copying',async({page})=>{
  await page.goto('/contact/');
  await send(page).click();
  await expect(input(page,'name')).toBeFocused();
  await fill(page);
  await input(page,'message').fill('   ');
  await send(page).click();
  await expect(input(page,'message')).toBeFocused();
  await page.locator('#inquiry-copy').click();
  expect(await page.evaluate(()=>(window as any).review)).toEqual({mailto:'',copied:''});
  await input(page,'message').fill(sample);
  await page.locator('#inquiry-copy').click();
  await expect(page.locator('#inquiry-feedback')).toContainText('Message copied');
});

test('a broken preview is retried and cannot overwrite a later selection',async({page})=>{
  const image='**/previews/seton-crossing-1280.webp';
  await page.route(image,r=>r.abort());
  await page.goto('/contact/');
  await fill(page);
  await expect(page.locator('#inquiry-image-status')).toContainText('unavailable');
  await expect(page.locator('#inquiry-photo-link')).toHaveAttribute('data-project-card','crestmont-west');
  await expect(send(page)).toBeEnabled();
  await page.unroute(image);
  await input(page,'projectType').selectOption('Multifamily Communities');
  await expect(page.locator('#inquiry-image-status')).toBeEmpty();
  await input(page,'projectType').selectOption('Commercial');
  await expect(page.locator('#inquiry-photo-link')).toHaveAttribute('data-project-card','seton-crossing');
  await expect(input(page,'message')).toHaveValue(sample);
});

test('contact is usable by keyboard and fits small screens with optional fields open',async({page})=>{
  await page.goto('/contact/');
  await fill(page,true);
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
    await expect(page.locator('.inquiry-address a')).toHaveCount(2);
    const bounds=(await send(page).boundingBox())!;
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
  }
  await input(page,'email').focus();
  await page.keyboard.press('Tab');
  await expect(input(page,'projectType')).toBeFocused();
  const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
});

test('email, phone and native email form are present without JavaScript',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,javaScriptEnabled:false});
  try{
    const page=await context.newPage();
    await page.goto('/contact/');
    await expect(form(page)).toHaveAttribute('action',draftAddress);
    await expect(page.locator('.inquiry-address a[href^=mailto]')).toBeVisible();
    await expect(page.locator('.inquiry-address a[href^=tel]')).toBeVisible();
    await expect(page.locator('#inquiry-copy')).toBeHidden();
    await expect(send(page)).toHaveText('Open Email Draft');
  } finally{await context.close();}
});

test('direct delivery requires an explicit success, sends optional fields once and resets',async({page})=>{
  let release!:()=>void;
  const held=new Promise<void>(r=>{release=r;});
  const requests:any[]=[];
  await page.route('**/api/contact',async r=>{
    requests.push(r.request().postDataJSON());
    await held;
    await r.fulfill({json:{ok:true}});
  });
  try{
    await useDelivery(page);
    await fill(page,true);
    await send(page).click();
    await expect(send(page)).toBeDisabled();
    await expect(page.locator('#inquiry-fields')).toHaveAttribute('aria-busy','true');
    await form(page).dispatchEvent('submit');
    await expect(page.locator('#inquiry-sent')).toBeHidden();
    release();
    await expect(page.locator('#inquiry-sent-title')).toBeFocused();
    await expect(page.locator('#inquiry-sent-title')).toContainText('Alex');
    await expect(page.locator('#inquiry-sent-email')).toHaveText(address);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({projectType:'Play & Open Spaces',stage:'Concept design',timeline:'Within 3 months',organization:'Example & Co.',message:sample});
    await page.locator('#inquiry-again').click();
    await expect(input(page,'name')).toHaveValue('');
    await expect(input(page,'name')).toBeFocused();
    await expect(send(page)).toBeEnabled();
  } finally {release();}
});

for(const [status,body] of [[200,'<html>Catch-all homepage</html>'],[200,'{"ok":false}'],[503,'{}'],[500,'{"ok":true}'],[400,'{}']] as const) {
  test('preserve contact details after '+status+' '+body,async({page})=>{
    await page.route('**/api/contact',r=>r.fulfill({status,body,contentType:body.startsWith('{')?'application/json':'text/html'}));
    await useDelivery(page);
    await fill(page);
    await send(page).click();
    if(status===400)await expect(page.locator('#inquiry-error')).toBeVisible();
    else {
      await expect(page.locator('#inquiry-prepared')).toBeVisible();
      await expect(page.locator('#inquiry-email-link')).toHaveAttribute('href',/^mailto:peter@pidesigngroup\.ca\?subject=/);
    }
    await expect(input(page,'message')).toHaveValue(sample);
    await expect(send(page)).toBeEnabled();
    await expect(page.locator('#inquiry-sent')).toBeHidden();
    expect(await page.evaluate(()=>(window as any).review.mailto)).toBe('');
  });
}
