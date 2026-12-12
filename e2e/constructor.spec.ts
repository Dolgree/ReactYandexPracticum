// ============================================================
// ИМПОРТЫ
// ============================================================
// test — раннер тестов Playwright.
// expect — ассерты, заточенные под браузер (toBeVisible, toBeEnabled и т.д.).
import { test, expect } from '@playwright/test';

// Тестовые данные (ингредиенты, юзер, заказ) — обычные JS-объекты
// в форме ответов сервера. Вынесены в отдельный файл, чтобы
// переиспользовать в других спеках.
import { mockIngredients, mockUser, mockOrder } from './fixtures';

// Кастомный хелпер для drag-and-drop. Playwright не умеет
// «из коробки» работать с react-dnd HTML5Backend: нужен
// DataTransfer с данными + серия drag-событий.
import { dragAndDrop } from './helpers';


// ============================================================
// ХУК beforeEach — выполняется перед КАЖДЫМ тестом
// ============================================================
// { page } — фикстура Playwright. Автоматически создаётся
// для каждого теста, изолирована (свой браузер, свой localStorage).
test.beforeEach(async ({ page }) => {

  // ----------------------------------------------------------
  // БЛОК 1: МОКИ СЕТИ ЧЕРЕЗ page.route()
  // ----------------------------------------------------------
  // page.route(pattern, handler) перехватывает fetch/XHR-запросы
  // к URL, подходящему под pattern. Возвращаем любой ответ БЕЗ
  // обращения к реальному серверу.
  //
  // Зачем это нужно:
  //   1. Детерминизм — сервер может ответить по-разному,
  //      мок всегда возвращает одно и то же.
  //   2. Скорость — реальный бэкенд Практикума эмулирует
  //      «готовку» заказа 15 секунд. Мок отвечает за 0.4 сек.
  //   3. Изоляция — тест не зависит от состояния реального сервера.

  // Мок GET /api/ingredients → отдаём фиксированный список.
  // route.fulfill({ json }) — HTTP 200 с JSON-телом.
  await page.route('**/api/ingredients', (route) =>
    route.fulfill({ json: mockIngredients })
  );

  // Мок GET /api/auth/user → возвращаем пользователя.
  // Это КЛЮЧЕВОЙ момент: в App.tsx на старте вызывается
  // useGetUserQuery. Получив user, onQueryStarted кладёт его
  // в Redux → компоненты считают пользователя авторизованным.
  // Так мы «обманываем» приложение, не проходя через /login.
  await page.route('**/api/auth/user', (route) =>
    route.fulfill({ json: mockUser })
  );

  // Мок POST /api/orders → эмулируем создание заказа
  // с искусственной задержкой, чтобы тест успел поймать
  // состояние лоадера «Оформляем заказ…».
  //
  // Если метод POST:
  //   - ждём 400ms (setTimeout в Promise),
  //   - возвращаем mockOrder ({ success: true, order: { number: 12345 }}).
  //
  // Если метод НЕ POST (например, GET /api/orders для ленты):
  //   - возвращаем пустую ленту (защита от похода в реальный сеть).
  await page.route('**/api/orders', async (route) => {
    if (route.request().method() === 'POST') {
      await new Promise((r) => setTimeout(r, 400));
      await route.fulfill({ json: mockOrder });
    } else {
      await route.fulfill({ json: { success: true, orders: [] } });
    }
  });

  // ----------------------------------------------------------
  // БЛОК 2: «ИМИТАЦИЯ ЛОГИНА» ЧЕРЕЗ addInitScript
  // ----------------------------------------------------------
  // page.addInitScript(fn) регистрирует функцию, которая
  // выполняется в контексте страницы ПЕРЕД загрузкой скриптов
  // приложения.
  //
  // Порядок жизненного цикла:
  //   1. page.goto('/') запускает навигацию.
  //   2. Браузер создаёт пустой document.
  //   3. addInitScript выполняется (кладёт токены в localStorage).
  //   4. Загружается main.tsx, React, Redux, App.
  //   5. App.tsx видит токены → useGetUserQuery → получает mockUser.
  //
  // Если бы мы делали localStorage.setItem ПОСЛЕ goto, было бы
  // поздно — приложение уже решило бы, что пользователь не
  // авторизован, и редиректнуло на /login.
  await page.addInitScript(() => {
    localStorage.setItem('accessToken', 'Bearer test-token');
    localStorage.setItem('refreshToken', 'test-refresh');
  });
});


// ============================================================
// ТЕСТ 1: полный пользовательский сценарий
// ============================================================
test('конструктор: перетаскивание → сборка → создание заказа → модалка', async ({ page }) => {

  // ----------------------------------------------------------
  // ОЖИДАНИЕ ЗАГРУЗКИ ДАННЫХ
  // ----------------------------------------------------------
  // page.waitForResponse(url) — Promise, который резолвится,
  // когда придёт ответ на запрос по паттерну.
  //
  // ВАЖНО: создаём «ловушки» ДО page.goto(). Если сделать
  // наоборот (goto → waitForResponse), можно «проспать» быстрый
  // ответ мока.
  const ingredientsLoaded = page.waitForResponse('**/api/ingredients');
  const userLoaded = page.waitForResponse('**/api/auth/user');

  // page.goto(url) — открыть страницу в браузере.
  // baseURL из playwright.config.ts подставится автоматически.
  // Хеш '/#/' — потому что в проекте HashRouter.
  await page.goto('/#/');

  // Promise.all ждёт ВСЕ промисы параллельно. Быстрее, чем
  // await ingredientsLoaded; await userLoaded последовательно.
  await Promise.all([ingredientsLoaded, userLoaded]);

  // ----------------------------------------------------------
  // ЛОКАТОРЫ КАРТОЧЕК — getByRole('listitem')
  // ----------------------------------------------------------
  // ⚠️ ИСТОРИЧЕСКАЯ ОШИБКА (исправлена):
  // Раньше было page.locator('[class*="ingredient"]'), но такой
  // селектор матчится на ВСЕ элементы, где в class есть
  // 'ingredient': <section class="burger_ingredients">,
  // <ul class="ingredient_list">, <li class="ingredient_card">.
  // .first() брал <section> — а dragstart с <section> react-dnd
  // не слушает (useDrag висит на <li>). Drop молча игнорировался.
  //
  // Решение: getByRole('listitem') находит именно <li> —
  // семантически точный локатор.
  // .filter({ hasText: 'Test Bun' }) — оставить только карточку
  // с нужным текстом.
  // .first() — берём первую (в списке одна булка).
  const bunCard = page.getByRole('listitem').filter({ hasText: 'Test Bun' }).first();
  const mainCard = page.getByRole('listitem').filter({ hasText: 'Test Main' }).first();
  const sauceCard = page.getByRole('listitem').filter({ hasText: 'Test Sauce' }).first();

  // toBeVisible — ассерт с авто-ретраем (5 сек по умолчанию).
  await expect(bunCard).toBeVisible();
  await expect(mainCard).toBeVisible();
  await expect(sauceCard).toBeVisible();

  // ----------------------------------------------------------
  // ЛОКАТОРЫ ЗОН DROP
  // ----------------------------------------------------------
  // constructorSection — вся секция конструктора (принимает булку).
  // fillingsZone — внутренний контейнер списка (принимает начинки).
  // .first() — на случай, если классов несколько (страховка).
  const constructorSection = page.locator('[class*="burger_constructor"]').first();
  const fillingsZone = page.locator('[class*="fillings_wrapper"]').first();

  // Проверяем, что конструктор пуст (видна заглушка).
  await expect(page.getByText(/Перетащите начинки и соусы сюда/i)).toBeVisible();

  // ----------------------------------------------------------
  // DnD: ПЕРЕТАСКИВАНИЕ БУЛКИ
  // ----------------------------------------------------------
  // dragAndDrop — кастомный хелпер (см. helpers.ts).
  // Внутри: DataTransfer с setData + серия dragstart/dragover/drop.
  // Без setData react-dnd HTML5Backend игнорирует drop.
  await dragAndDrop(page, bunCard, constructorSection);

  // После drop булка появляется сверху и снизу конструктора.
  // /.../i — регистронезависимая регулярка (в компоненте
  // текст «Test Bun (верх)»).
  await expect(page.getByText(/Test Bun \(верх\)/i)).toBeVisible();
  await expect(page.getByText(/Test Bun \(низ\)/i)).toBeVisible();

  // ----------------------------------------------------------
  // DnD: НАЧИНКА И СОУС
  // ----------------------------------------------------------
  // Начинки/соусы drop-аются в fillingsZone (не в constructorSection,
  // потому что у них разные canDrop в BurgerConstructor).
  await dragAndDrop(page, mainCard, fillingsZone);
  await dragAndDrop(page, sauceCard, fillingsZone);

  // ----------------------------------------------------------
  // ПРОВЕРКА ИТОГОВОЙ СТОИМОСТИ
  // ----------------------------------------------------------
  // Расчёт: 100 (булка) * 2 + 200 (начинка) + 50 (соус) = 450.
  // Булка × 2, потому что отображается сверху и снизу.
  await expect(page.getByText('450')).toBeVisible();

  // ----------------------------------------------------------
  // СОЗДАНИЕ ЗАКАЗА
  // ----------------------------------------------------------
  // getByRole('button', { name: ... }) — семантический локатор.
  // Надёжнее, чем getByText: если внутри кнопки несколько
  // <span>, getByRole всё равно её найдёт.
  const submitBtn = page.getByRole('button', { name: /Оформить заказ/i });

  // Кнопка должна стать enabled после добавления булки.
  await expect(submitBtn).toBeEnabled();

  // page.waitForRequest — «ловушка» на запрос.
  // Устанавливаем ДО клика, чтобы не проспать.
  const orderRequest = page.waitForRequest(
    (req) => req.url().endsWith('/orders') && req.method() === 'POST'
  );

  await submitBtn.click();

  // Ждём, пока запрос уйдёт. Это гарантирует, что клик дошёл
  // до обработчика и код начал создавать заказ.
  await orderRequest;

  // ----------------------------------------------------------
  // ПРОВЕРКА ЛОАДЕРА
  // ----------------------------------------------------------
  // Мок отвечает через 400ms — есть окно, чтобы поймать
  // состояние загрузки. toBeVisible ждёт до 5 сек.
  await expect(page.getByText(/Оформляем заказ/i)).toBeVisible();

  // ----------------------------------------------------------
  // ПРОВЕРКА МОДАЛКИ С НОМЕРОМ ЗАКАЗА
  // ----------------------------------------------------------
  // Ждём ответа мока (400ms + рендер). Таймаут 3 сек — с запасом.
  await expect(page.getByText('12345')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/идентификатор заказа/i)).toBeVisible();

  // ----------------------------------------------------------
  // ЗАКРЫТИЕ МОДАЛКИ
  // ----------------------------------------------------------
  // Кнопка закрытия имеет aria-label="Закрыть" — семантический
  // локатор, не зависит от того, какая внутри иконка.
  await page.getByRole('button', { name: 'Закрыть' }).click();

  // Модалка исчезла → текста нет.
  await expect(page.getByText(/идентификатор заказа/i)).not.toBeVisible();

  // ----------------------------------------------------------
  // ПРОВЕРКА ОЧИСТКИ КОНСТРУКТОРА
  // ----------------------------------------------------------
  // После успеха dispatch(clearConstructor()) чистит слайс.
  // Снова видна заглушка.
  await expect(page.getByText(/Перетащите начинки и соусы сюда/i)).toBeVisible();
});


// ============================================================
// ТЕСТ 2: disabled-состояние кнопки без булки
// ============================================================
test('конструктор: без булки кнопка "Оформить заказ" заблокирована', async ({ page }) => {
  await page.goto('/#/');

  // Ждём, пока ингредиенты отрисуются — иначе кнопка может
  // быть disabled по причине «ещё грузимся», а не «нет булки».
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Test Bun' }).first()
  ).toBeVisible();

  // toBeDisabled — проверяет атрибут disabled у кнопки
  // (или aria-disabled у кастомных компонентов).
  await expect(
    page.getByRole('button', { name: /Оформить заказ/i })
  ).toBeDisabled();
});


// ============================================================
// ТЕСТ 3: неавторизованный пользователь не может создать заказ
// ============================================================
// ВАЖНО: этот тест «перебивает» beforeEach.
// beforeEach положил токены в localStorage → этот тест их
// УДАЛЯЕТ через addInitScript (порядок регистрации скриптов
// сохраняется, последний побеждает).
test('конструктор: неавторизованный пользователь не отправляет заказ', async ({ page, context }) => {

  // context — BrowserContext. clearCookies — на случай, если
  // приложение где-то хранит токены в cookies.
  await context.clearCookies();

  // Удаляем токены из localStorage ДО загрузки приложения.
  await page.addInitScript(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  });

  // ----------------------------------------------------------
  // «ШПИОН» НА ЗАПРОСЫ
  // ----------------------------------------------------------
  // page.on('request', fn) — подписка на ЛЮБОЙ запрос со страницы.
  // В отличие от waitForRequest, не ждёт конкретный — просто
  // собирает факт: был он или нет.
  //
  // Флаг orderRequestFired = true, если уйдёт POST /orders.
  // В конце теста проверим, что остался false — это докажет,
  // что неавторизованный пользователь НЕ отправил заказ.
  let orderRequestFired = false;
  page.on('request', (req) => {
    if (req.url().endsWith('/orders') && req.method() === 'POST') {
      orderRequestFired = true;
    }
  });

  await page.goto('/#/');

  const bunCard = page.getByRole('listitem').filter({ hasText: 'Test Bun' }).first();
  await expect(bunCard).toBeVisible();

  // Собираем бургер. Без булки кнопка disabled — клик не сработает.
  const constructorSection = page.locator('[class*="burger_constructor"]').first();
  await dragAndDrop(page, bunCard, constructorSection);

  // После drop кнопка должна стать enabled — иначе клик упадёт.
  // Этот assert — диагностика: если DnD сломан, тест упадёт
  // здесь, а не на непонятном timeout клика.
  const submitBtn = page.getByRole('button', { name: /Оформить заказ/i });
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();

  // ----------------------------------------------------------
  // ПРОВЕРКА РЕДИРЕКТА
  // ----------------------------------------------------------
  // По логике handleOpenOrder: если !user → navigate('/login').
  // URL с HashRouter: '#/login'. Регулярка /#\/login/ —
  // экранированный слэш, чтобы точно матчилось.
  await expect(page).toHaveURL(/#\/login/);

  // И самое главное: POST /orders НЕ ушёл.
  // Это ключевое требование задания:
  // неавторизованный пользователь не отправляет заказ.
  expect(orderRequestFired).toBe(false);
});