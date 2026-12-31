import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('our approach switches between plan and built work and opens questions', async ({ page }) => {
  await page.goto('/approach/');
  await expect(page.locator('h1')).toHaveText('Our Approach');
  await expect(page.locator('#site-header')).toHaveAttribute('data-theme', 'light');
  const compare=page.locator('#compare-images');
  await expect(compare).toHaveAttribute('data-view','split');
  await page.getByRole('button',{name:'Plan',exact:true}).click();
  await expect(compare).toHaveAttribute('data-view','plan');
  await expect(page.getByRole('slider')).toHaveValue('100');
  await page.getByRole('button',{name:'Built',exact:true}).click();
  await expect(compare).toHaveAttribute('data-view','built');
  await expect(page.getByRole('slider')).toHaveValue('0');
  await page.getByRole('button',{name:'Compare',exact:true}).click();
  await page.getByRole('button',{name:'D’Arcy',exact:true}).click();
  await expect(page.locator('[data-compare-note]:visible h2')).toHaveText('The Planted Street Edge');
  await expect(page.locator('[data-compare-note]:visible a')).toHaveAttribute('href','/darcy/');
  await expect(page.locator('#process .process-copy a').first()).toHaveAttribute('href','/darcy/');
  await expect(page.locator('#process .process-services')).toHaveAttribute('href','/services/');
  await expect(page.locator('#process details,#process svg')).toHaveCount(0);
  const question = page.locator('.approach-question').first();
  await question.locator('summary').click();
  await expect(question).toHaveAttribute('open', '');
  await expect(question.locator('.approach-answer')).toBeVisible();
  await question.locator('summary').click();
  await expect(question).not.toHaveAttribute('open', '');
  const schema = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(schema.some(text => text.includes('"FAQPage"'))).toBe(true);
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(audit.violations.map(issue => ({ id: issue.id, nodes: issue.nodes.map(node => node.target) }))).toEqual([]);
});

test('menu, footer and breadcrumbs lead to the new pages', async ({ page }) => {
  await page.goto('/');
  await page.locator('.desktop-nav').getByRole('link', { name: 'Our Approach' }).click();
  await expect(page).toHaveURL(/\/approach\/$/);
  await page.goto('/services/commercial/');
  const trail = page.getByRole('navigation', { name: 'Breadcrumb' });
  await expect(trail).toContainText('Home');
  await expect(trail.locator('[aria-current="page"]')).toHaveText('Commercial Plazas');
  await trail.getByRole('link', { name: 'Services' }).click();
  await expect(page).toHaveURL(/\/services\/$/);
  await page.locator('.footer-privacy').click();
  await expect(page).toHaveURL(/\/privacy\/$/);
  await expect(page.locator('h1')).toHaveText('Privacy');
});

test('project pages offer similar work and the matching service', async ({ page }) => {
  await page.goto('/seton');
  const similar = page.locator('.project-similar');
  await expect(similar.getByRole('heading', { name: 'Related Projects' })).toBeVisible();
  await expect(similar.getByRole('link', { name: 'Commercial Plazas' })).toHaveAttribute('href', '/services/commercial/');
  await expect(similar.locator('.project-similar-grid li')).toHaveCount(3);
  await page.goto('/crestmontwest');
  await expect(page.locator('.project-similar-grid li')).toHaveCount(3);
  await expect(page.locator('.project-similar-head')).toContainText('Play & Open Spaces');
});


test('home offers the project archive, the team and a specific route for each service', async ({page})=>{
  await page.goto('/');
  await expect(page.locator('#featured .selected-heading a')).toHaveAttribute('href','#projects');
  await expect(page.locator('.studio-intro a')).toHaveAttribute('href','/about/');
  await expect(page.locator('.service-page-link')).toHaveCount(3);
  await expect(page.locator('.selected-stage [data-active=true]')).toHaveAttribute('href','/crestmontwest/');
  await expect(page.locator('#services + #projects')).toHaveCount(1);
  await page.locator('#services [data-service="parks"]').click();
  await expect(page).toHaveURL(/\/services\/play-open-spaces\/$/);
  await page.locator('.service-cta').click();
  await expect(page.locator('#inquiry-type')).toHaveValue('Play & Open Spaces');
});

test('a filtered archive and a project both lead to the matching inquiry type', async({page})=>{
  await page.goto('/projects/?category=commercial&q=bassano');
  await expect(page.locator('.archive-item:visible')).toHaveCount(1);
  await page.locator('.archive-item:visible a').click();
  await expect(page.locator('h1')).toHaveText('Bassano Plaza');
  await page.locator('.project-contact a').click();
  await expect(page.locator('#inquiry-type')).toHaveValue('Commercial');
  await expect(page.locator('#inquiry-photo-link')).toHaveAttribute('data-project-card','bassano-plaza');
  await expect(page.locator('#inquiry-photo-caption')).toContainText('Bassano Plaza');
  await expect(page.locator('#inquiry-photo')).toHaveAttribute('data-kind','drawing');
});

test('Peter’s portrait and direct contact details stay legible on Contact and Our Approach', async ({page})=>{
  for (const path of ['/contact/','/approach/']) {
    await page.goto(path);
    const profile = page.locator('.principal-contact');
    await expect(profile.locator('.contact-name')).toHaveText('Peter Imshenetskyy');
    await expect(profile.locator('a[href="mailto:peter@pidesigngroup.ca"]')).toBeVisible();
    await expect(profile.locator('a[href="tel:+14035104071"]')).toBeVisible();
    for (const width of [320,390,1024,1440,2800]) {
      await page.setViewportSize({width,height:900});
      await profile.scrollIntoViewIfNeeded();
      const size = await profile.evaluate(el=>{
        const rect = (sel:string)=>el.querySelector(sel)!.getBoundingClientRect();
        return {
          portrait: rect('.contact-portrait').width,
          name: parseFloat(getComputedStyle(el.querySelector('.contact-name')!).fontSize),
          address: parseFloat(getComputedStyle(el.querySelector('.inquiry-address a')!).fontSize),
          fits: el.scrollWidth<=el.clientWidth+1 && rect('.inquiry-address a').right<=innerWidth
        };
      });
      expect(size.fits).toBeTruthy();
      expect(size.portrait).toBeGreaterThanOrEqual(width>2000?200:width>=1024?110:86);
      expect(size.name).toBeGreaterThanOrEqual(width>2000?36:width>=1024?23:19);
      expect(size.address).toBeGreaterThanOrEqual(16);
    }
  }
});
