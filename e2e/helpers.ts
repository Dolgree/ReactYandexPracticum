import type { Locator, Page } from '@playwright/test';

export const dragAndDrop = async (
  page: Page,
  source: Locator,
  target: Locator
): Promise<void> => {
  // DataTransfer с данными — без setData() react-dnd игнорирует drop
  const dataTransfer = await page.evaluateHandle(() => {
    const dt = new DataTransfer();
    dt.setData('text/plain', 'drag');
    return dt;
  });

  await source.dispatchEvent('dragstart', { dataTransfer });
  await target.dispatchEvent('dragenter', { dataTransfer });
  await target.dispatchEvent('dragover', { dataTransfer });
  await page.waitForTimeout(30);
  await target.dispatchEvent('dragover', { dataTransfer });
  await page.waitForTimeout(30);
  await target.dispatchEvent('drop', { dataTransfer });
  await source.dispatchEvent('dragend', { dataTransfer });
};