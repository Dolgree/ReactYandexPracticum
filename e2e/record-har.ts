import { test } from '@playwright/test';
import { dragAndDrop } from './helpers';

// Запуск: npx playwright test e2e/record-har.spec.ts --headed
// ⚠️ Один раз с РЕАЛЬНЫМИ креденшелами. Создай тестового юзера
// на сервере заранее (через UI или POST /auth/register).
// Записывает: /auth/login, /auth/user, /ingredients, /orders.

test('record api.har', async ({ page }) => {
  await page.routeFromHAR('e2e/hars/api.har', {
    url: '**/api/**',
    update: true,
  });

  // 1. Логинимся реальным пользователем
  await page.goto('/#/login');
  await page.fill('input[name=email]', 'fire_grifon@mail.ru');
  await page.fill('input[name=password]', 'testtest');
  await page.click('button:has-text("Войти")');

  // 2. Ждём ингредиенты (главная)
  await page.waitForSelector('text=Краторная булка N-200i', { timeout: 30_000 });

  // 3. Собираем бургер и оформляем заказ — это запишет POST /orders
  //    Реальный бэк ответит через 15 сек.
  const bun = page.getByRole('listitem').filter({ hasText: 'Краторная булка N-200i' }).first();
  const main = page.getByRole('listitem').filter({ hasText: 'Хрустящие минеральные кольца' }).first();
  const sauce = page.getByRole('listitem').filter({ hasText: 'Соус Spicy-X' }).first();

  const ctor = page.locator('[class*="burger_constructor"]').first();
  const fillings = page.locator('[class*="fillings_wrapper"]').first();

  await dragAndDrop(page, bun, ctor);
  await dragAndDrop(page, main, fillings);
  await dragAndDrop(page, sauce, fillings);

  await page.click('button:has-text("Оформить заказ")');

  // 4. Ждём модалку с заказом (15 сек)
  await page.waitForSelector('text=идентификатор заказа', { timeout: 30_000 });
});