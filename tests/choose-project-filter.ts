import { expect, type Page } from '@playwright/test';

export async function chooseFilter(page: Page, type: 'category' | 'media', value: string, touch=false) {
  const source = page.locator('#project-' + type);
  const label = await source.locator(`option[value="${value}"]`).innerText();
  const trigger = page.locator('#project-' + type + '-trigger');
  if (touch) await trigger.tap(); else await trigger.click();
  const option = page.getByRole('option', {name:label, exact:true});
  if (touch) await option.tap(); else await option.click();
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(trigger).toHaveText(label);
  await expect(source).toHaveValue(value);
}
