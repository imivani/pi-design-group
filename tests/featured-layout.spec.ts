import { test, expect } from '@playwright/test';

for (const width of [320,390,768,1100,1440,1920]) {
  test('featured controls and photo stay fixed as the name changes at ' + width + 'px', async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    const stage = page.locator('#selected-stage');
    await stage.scrollIntoViewIfNeeded();
    const next = stage.locator('[data-feature-step="1"]');
    const initial = (await next.boundingBox())!;
    const frame = (await stage.locator('[data-active=true] .selected-photo').boundingBox())!;
    expect(initial.width).toBeGreaterThanOrEqual(44);
    expect(initial.height).toBeGreaterThanOrEqual(44);
    expect(initial.x + initial.width).toBeLessThanOrEqual(width);
    for (const name of ['Seton Crossing','D’Arcy','Crestmont West']) {
      await next.click();
      const scene = stage.locator('[data-active=true]');
      await expect(scene.locator('h3')).toHaveText(name);
      await expect(scene).toHaveCSS('opacity','1');
      expect(await next.boundingBox()).toEqual(initial);
      expect(await scene.locator('.selected-photo').boundingBox()).toEqual(frame);
      const overlaps = await stage.evaluate(root => {
        const button = root.querySelector('.selected-controls')!.getBoundingClientRect();
        const range = document.createRange();
        return [...root.querySelectorAll('[data-active=true] h3,[data-active=true] p')].some(label => {
          range.selectNodeContents(label);
          return [...range.getClientRects()].some(r=>r.width && r.top<button.bottom && r.bottom>button.top && r.right>button.left && r.left<button.right);
        });
      });
      expect(overlaps).toBe(false);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  });
}
