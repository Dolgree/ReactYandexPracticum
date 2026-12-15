export const mockIngredients = {
  success: true,
  data: [
    {
      _id: 'bun-1',
      name: 'Test Bun',
      type: 'bun',
      proteins: 80, fat: 24, carbohydrates: 53, calories: 420, price: 100,
      image: 'https://example.com/bun.png',
      image_mobile: 'https://example.com/bun-mobile.png',
      image_large: 'https://example.com/bun-large.png',
      __v: 0,
    },
    {
      _id: 'main-1',
      name: 'Test Main',
      type: 'main',
      proteins: 42, fat: 14, carbohydrates: 24, calories: 424, price: 200,
      image: 'https://example.com/main.png',
      image_mobile: 'https://example.com/main-mobile.png',
      image_large: 'https://example.com/main-large.png',
      __v: 0,
    },
    {
      _id: 'sauce-1',
      name: 'Test Sauce',
      type: 'sauce',
      proteins: 30, fat: 20, carbohydrates: 40, calories: 30, price: 50,
      image: 'https://example.com/sauce.png',
      image_mobile: 'https://example.com/sauce-mobile.png',
      image_large: 'https://example.com/sauce-large.png',
      __v: 0,
    },
  ],
};

export const mockUser = {
  success: true,
  user: { email: 'test@test.com', name: 'Test User' },
};

export const mockOrder = {
  success: true,
  name: 'Test Burger',
  order: { number: 12345 },
};