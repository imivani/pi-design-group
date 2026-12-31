import {test,expect} from '@playwright/test';
test('solid mobile menu closes safely during entry and motion preference changes',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 const menu=page.locator('#mobile-navigation');const trigger=page.locator('.mobile-menu-button');
 await trigger.click();await expect(menu).toBeVisible();
 expect(await menu.evaluate(e=>getComputedStyle(e).backdropFilter)).toBe('none');
 await page.locator('[data-mobile-close]').click();
 await page.evaluate(()=>document.documentElement.dataset.motion='off');
 await expect(menu).not.toBeVisible();await expect(trigger).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.style.overflow)).toBe('');
 await trigger.click();await page.locator('[data-mobile-disclosure="mobile-project-links"]').click();
 const link=page.locator('.mobile-project-shortcuts a').first();await expect(link).toBeVisible();
 expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(76);
 await link.click();await expect(page).toHaveURL(/\/crestmontwest\/$/);
});

test('phone search works in one tap without opening the menu', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.locator('.header-search').click();
  await expect(page.locator('#mobile-navigation')).not.toBeVisible();
  await expect(page.locator('#site-search-input')).toBeFocused();
  await page.locator('#site-search-input').fill('Summit 77');
  await expect(page.locator('[data-search-project]:visible')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('.header-search')).toBeFocused();
});
