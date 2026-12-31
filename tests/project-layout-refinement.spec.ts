import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { projects, projectPath } from '../src/data/projects';
import { experience } from '../src/data/practice';

// Year comes from the project record; photograph-led projects are shown as Built.
const extraFacts = (project: typeof projects[number]) => {
  const year = experience.find(item => item.project === project.id || item.companion === project.id)?.year;
  return year ? [['Project Year', String(year)]] : [];
};
const factCount = (id: string) => {
  const project = projects.find(item => item.id === id)!;
  return 1 + Number(!!project.credit && !project.role) + extraFacts(project).length;
};

test('all project routes show their verified facts once, directly after the opening', async ({ page, request }) => {
  test.setTimeout(90000);
  const pages = await Promise.all(projects.map(async project => ({
    project,
    response: await request.get(projectPath(project)),
  })));
  for (const { project, response } of pages) {
    expect(response.ok(), project.name).toBe(true);
    const information = await page.evaluate(html => {
      const document = new DOMParser().parseFromString(html, 'text/html');
      const section = document.querySelector('.project-specification')!;
      return {
        count: document.querySelectorAll('.project-specification').length,
        previous: section.previousElementSibling?.className,
        hasGallery: section.nextElementSibling?.id === 'gallery',
        openingCount: document.querySelectorAll('.project-hero-gallery .project-figure').length,
        heroFacts: [...document.querySelectorAll('.project-opening-facts dd')].map(e=>e.textContent),
        imageCount: JSON.parse(document.querySelector('#project-gallery-data')!.textContent!).length,
        title: section.querySelector('h2')?.textContent,
        facts: [...section.querySelectorAll('dl > div')].map(item => [
          item.querySelector('dt')?.textContent,
          item.querySelector('dd')?.textContent,
        ]),
        heroIdentity: document.querySelector('#project-opening-image')?.getAttribute('data-primary-project'),
      };
    }, await response.text());
    expect(information.count, project.name).toBe(1);
    expect(information.previous).toBe('project-opening frame');
    expect(information.openingCount,project.name).toBe(['pickel-residence','ryan-residence','arrive-at-darcy-ii'].includes(project.id) ? 2 : 1);
    expect(information.hasGallery,project.name).toBe(information.imageCount>information.openingCount);
    expect(information.heroFacts).toEqual([project.location,project.type].filter(Boolean));
    expect(information.title).toBe(project.type === 'Residential Collection' ? 'Collection Information' : 'Project Information');
    expect(information.facts, project.name).toEqual([
      [project.role || 'Landscape Design', 'Pi Design Group'],
      ...(project.credit && !project.role ? [['Architecture', project.credit.replace(/^Architecture by /, '')]] : []),
      ...extraFacts(project),
    ]);
    expect(information.heroIdentity).toBe(project.id);
  }
});

test('compact facts and the dark next-project section stay aligned and readable at every size', async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() => localStorage.setItem('pi-motion', 'off'));
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
    await page.goto('/crestmontwest');
    const facts = page.locator('.project-specification');
    const next = page.locator('.next-project');
    await expect(facts.locator('dl > div')).toHaveCount(factCount('crestmont-west'));
    const layout = await page.evaluate(() => {
      const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const facts = bounds('.project-specification');
      const opening = bounds('.project-opening');
      const next = bounds('.next-project');
      const inner = bounds('.next-project-inner');
      const rows = [...document.querySelectorAll('.project-specification dl > div')].map(item => item.getBoundingClientRect().top);
      return {
        factRows: new Set(rows).size,
        factsHeight: facts.height,
        directlyBelow: Math.abs(facts.top - opening.bottom) < 1,
        aligned: facts.left === opening.left && inner.left === opening.left && inner.width === opening.width,
        fullWidth: next.left === 0 && next.width === bounds('main').width,
        background: getComputedStyle(document.querySelector('.next-project')!).backgroundColor,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(layout).toMatchObject({factRows:factCount('crestmont-west'),directlyBelow:true,aligned:true,fullWidth:true,background:'rgb(43, 43, 45)',overflow:false});
    expect(layout.factsHeight).toBeLessThan(width === 1440 ? 340 : 570);
    await expect(next.getByRole('heading', { name: 'Arbour Lake' })).toBeAttached();
    await expect(next.locator('figcaption')).toHaveText('Rendering · Architecture by Gravity');
    const audit = await new AxeBuilder({ page }).include('.project-specification').include('.next-project').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(audit.violations.map(issue => ({ id: issue.id, nodes: issue.nodes.map(node => node.target) }))).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('projects with fewer credits, drawings, and residential collections retain their content and navigation', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pi-motion', 'off'));
  for (const [route, count] of [['/central', factCount('central')], ['/arbourlake', factCount('arbour-lake')], ['/rona', factCount('rona')], ['/homes', factCount('single-homes')]] as const) {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(route);
    await expect(page.locator('.project-specification dl > div')).toHaveCount(count);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('.primary-figure .gallery-link').click();
    await expect(page.locator('#image-viewer')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.primary-figure .gallery-link')).toBeFocused();
  }
  await expect(page.locator('#information-title')).toHaveText('Collection Information');
  await page.locator('.next-project-link').click();
  await expect(page.locator('#project-title')).toHaveText('Residential Gardens');
  await expect(page.locator('#information-title')).toHaveText('Collection Information');
});
