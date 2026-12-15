# Сайт запущен на https://dolgree.github.io/ReactYandexPracticum/
# Ключевые концепции Playwright (шпаргалка для будущего)
Жизненный цикл теста
Этап							Что происходит
test.beforeEach					Выполняется перед каждым test(...)
page.goto('/')					Навигация
addInitScript					Выполняется ДО скриптов приложения (для localStorage/cookies)
page.route						Регистрируется до goto, действует на все запросы с этого момента
expect(locator).toBeVisible()	Ассерт с авто-ретраем (по умолчанию 5 сек)
# Локаторы
Локатор									Когда использовать
getByRole('button', { name: /.../ })	Лучший вариант — семантический, не зависит от вёрстки
getByText('...')						Текст в любом элементе
getByLabel('...')						Поле формы с <label> или aria-label
getByTestId('...')						Если нужен data-testid (не зависит от классов/текста)
locator('[class*="..."]')				Последний resort — хрупко, зависит от CSS Modules
