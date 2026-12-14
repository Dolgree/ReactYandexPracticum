import { test, expect } from '@playwright/test';
import { dragAndDrop } from './helpers';

// Имена ингредиентов и цены — из HAR (реальные данные с сервера Практикума).
// Будут использоваться во всех тестах.
const BUN_NAME = 'Краторная булка N-200i';
const BUN_PRICE = 1255;
const MAIN_NAME = 'Хрустящие минеральные кольца';
const MAIN_PRICE = 300;
const SAUCE_NAME = 'Соус Spicy-X';
const SAUCE_PRICE = 90;
// 1255*2 (булка) + 300 + 90 = 2900
const EXPECTED_TOTAL = BUN_PRICE * 2 + MAIN_PRICE + SAUCE_PRICE;

test.beforeEach(async ({ page }) => {
  // HAR воспроизводит ВСЕ /api/**-запросы из файла.
  await page.routeFromHAR('e2e/hars/api.har', {
    url: '**/api/**',
    notFound: 'abort',
  });

  // HAR не хранит задержки. Добавляем 400ms на POST /orders,
  // чтобы тест успел поймать состояние лоадера «Оформляем заказ…».
  // fallback() передаёт запрос следующему обработчику — HAR.
  await page.route('**/api/orders', async (route) => {
    if (route.request().method() === 'POST') {
      await new Promise((r) => setTimeout(r, 400));
    }
    await route.fallback();
  });

  // Авторизация через localStorage — без прохождения /login.
  await page.addInitScript(() => {
    localStorage.setItem('accessToken', 'Bearer test-token');
    localStorage.setItem('refreshToken', 'test-refresh');
  });
});

test('конструктор: перетаскивание → сборка → создание заказа → модалка', async ({ page }) => {
  const ingredientsLoaded = page.waitForResponse('**/api/ingredients');
  const userLoaded = page.waitForResponse('**/api/auth/user');

  await page.goto('/#/');
  await Promise.all([ingredientsLoaded, userLoaded]);

  // Карточки ингредиентов — реальные имена
  const bunCard = page.getByRole('listitem').filter({ hasText: BUN_NAME }).first();
  const mainCard = page.getByRole('listitem').filter({ hasText: MAIN_NAME }).first();
  const sauceCard = page.getByRole('listitem').filter({ hasText: SAUCE_NAME }).first();

  await expect(bunCard).toBeVisible();
  await expect(mainCard).toBeVisible();
  await expect(sauceCard).toBeVisible();

  const constructorSection = page.locator('[class*="burger_constructor"]').first();
  const fillingsZone = page.locator('[class*="fillings_wrapper"]').first();

  await expect(page.getByText(/Перетащите начинки и соусы сюда/i)).toBeVisible();

  // === DnD: булка ===
  await dragAndDrop(page, bunCard, constructorSection);
  await expect(page.getByText(new RegExp(`${BUN_NAME} \\(верх\\)`, 'i'))).toBeVisible();
  await expect(page.getByText(new RegExp(`${BUN_NAME} \\(низ\\)`, 'i'))).toBeVisible();

  // === DnD: начинка и соус ===
  await dragAndDrop(page, mainCard, fillingsZone);
  await dragAndDrop(page, sauceCard, fillingsZone);

  // Проверяем итоговую цену — косвенно доказывает, что всё добавилось
  await expect(page.getByText(String(EXPECTED_TOTAL))).toBeVisible();

  // === Создание заказа ===
  const submitBtn = page.getByRole('button', { name: /Оформить заказ/i });
  await expect(submitBtn).toBeEnabled();

  const orderRequest = page.waitForRequest(
    (req) => req.url().endsWith('/orders') && req.method() === 'POST'
  );
  await submitBtn.click();
  await orderRequest;

  // Лоадер виден (400ms от page.route-задержки + время рендера)
  await expect(page.getByText(/Оформляем заказ/i)).toBeVisible();

  // Модалка с заказом (номер любой — его из HAR, не проверяем конкретное число)
  await expect(page.getByText(/идентификатор заказа/i)).toBeVisible({ timeout: 5000 });
  await expect(page.locator('[class*="details"] p').first()).toContainText(/\d+/);

  // Закрытие модалки
  await page.getByRole('button', { name: 'Закрыть' }).click();
  await expect(page.getByText(/идентификатор заказа/i)).not.toBeVisible();

  // Конструктор очищен
  await expect(page.getByText(/Перетащите начинки и соусы сюда/i)).toBeVisible();
});

test('конструктор: без булки кнопка "Оформить заказ" заблокирована', async ({ page }) => {
  await page.goto('/#/');

  await expect(
    page.getByRole('listitem').filter({ hasText: BUN_NAME }).first()
  ).toBeVisible();

  await expect(
    page.getByRole('button', { name: /Оформить заказ/i })
  ).toBeDisabled();
});

test('конструктор: неавторизованный пользователь не отправляет заказ', async ({ page, context }) => {
  await context.clearCookies();

  // Удаляем токены — пользователь не авторизован
  await page.addInitScript(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  });

  let orderRequestFired = false;
  page.on('request', (req) => {
    if (req.url().endsWith('/orders') && req.method() === 'POST') {
      orderRequestFired = true;
    }
  });

  await page.goto('/#/');

  const bunCard = page.getByRole('listitem').filter({ hasText: BUN_NAME }).first();
  await expect(bunCard).toBeVisible();

  const constructorSection = page.locator('[class*="burger_constructor"]').first();
  await dragAndDrop(page, bunCard, constructorSection);

  const submitBtn = page.getByRole('button', { name: /Оформить заказ/i });
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();

  await expect(page).toHaveURL(/#\/login/);
  expect(orderRequestFired).toBe(false);
});