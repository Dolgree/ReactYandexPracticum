export type TIngredient = {
  _id: string;
  name: string;
  type: 'bun' | 'main' | 'sauce';
  proteins: number;
  fat: number;
  carbohydrates: number;
  calories: number;
  price: number;
  image: string;
  image_large: string;
  image_mobile: string;
  __v: number;
};

export type TIngredientsResponse = {
  success: boolean;
  data: TIngredient[];
};

export type TOrderResponse = {
  name: string;
  order: {
    number: number;
  };
  success: boolean;
};

// Статусы заказа
export type TOrderStatus = 'created' | 'pending' | 'done';

// Заказ (как приходит с сервера)
export type TOrder = {
  ingredients: string[];
  _id: string;
  status: TOrderStatus;
  number: number;
  createdAt: string;
  updatedAt: string;
  name?: string; // Приходит в некоторых ответах
};

// Ответ от сокета для ленты и истории
export type TOrdersResponse = {
  success: boolean;
  orders: TOrder[];
  total: number;
  totalToday: number;
};

// Ответ для запроса одного заказа (GET /orders/{id})
export type TSingleOrderResponse = {
  success: boolean;
  orders: TOrder[]; // Сервер возвращает массив, даже если заказ один
};

// Типы для авторизации
export type TUser = {
  email: string;
  name: string;
};

export type TAuthResponse = {
  success: boolean;
  user: TUser;
  accessToken: string;
  refreshToken: string;
};

export type TRefreshResponse = {
  success: boolean;
  accessToken: string;
  refreshToken: string;
};

export type TLogoutResponse = {
  success: boolean;
  message: string;
};

export type TPasswordResetResponse = {
  success: boolean;
  message: string;
};