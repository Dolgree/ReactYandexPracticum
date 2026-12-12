import type { Locator, Page } from '@playwright/test';

/**
 * Playwright умеет симулировать настоящий HTML5 drag-and-drop через dragTo.
 * Но react-dnd слушает события на "внутреннем" элементе карточки,
 * поэтому для надёжности используем page.dragAndDrop с указанием позиции.
 */
export const dragAndDrop = async (
  page: Page,
  source: Locator,
  target: Locator
) => {
  await source.dragTo(target, {
    force: true,
    targetPosition: { x: 50, y: 50 },
  });
};