import fs from 'node:fs/promises';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000},recordVideo:{dir:'design/review/recordings',size:{width:1440,height:1000}}});
await context.addInitScript(()=>localStorage.setItem('pi-motion','system'));
const page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
await page.goto('http://127.0.0.1:4321/crestmontwest');await page.waitForTimeout(600);
await page.locator('#project-hero-next').click();await page.waitForTimeout(600);
await page.locator('.primary-figure .gallery-link').click();await page.waitForTimeout(700);
await page.keyboard.press('Escape');await page.waitForTimeout(550);
await page.mouse.move(1400,500);await page.mouse.wheel(0,650);await page.waitForTimeout(700);
await page.locator('#plan-and-photo').scrollIntoViewIfNeeded();await page.waitForTimeout(650);
await page.locator('.compare-range').focus();
for(const key of ['PageUp','PageUp','PageUp','PageDown','PageDown','PageDown']) {
  await page.keyboard.press(key);await page.waitForTimeout(95);
}
await page.locator('.study-tools a').first().click();await page.waitForTimeout(700);
await page.keyboard.press('Escape');await page.waitForTimeout(550);
const reveals=await page.locator('[data-reveal]').evaluateAll(elements=>elements.map(element=>({group:element.className,state:element.dataset.revealState,opacity:getComputedStyle(element).opacity})));
await context.close();await page.video().saveAs('design/review/project-motion.webm');await browser.close();
await fs.writeFile('design/review/project-motion-review.json',JSON.stringify({date:new Date().toISOString(),errors,reveals},null,2));
console.log(JSON.stringify({errors,reveals}));
