import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { API_URL } from '@utils/constants';
import { setUser, clearUser } from './slices/user-slice';

import type {
  TIngredientsResponse,
  TOrderResponse,
  TAuthResponse,
  TUser,
  TRefreshResponse,
  TLogoutResponse,
  TPasswordResetResponse,
  TOrder,
  TOrdersResponse,
} from '@utils/types';

//базовый запрос
const baseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers) => {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      headers.set('authorization', accessToken);
    }
    return headers;
  },
});

// Обертка с логикой обновления токена
const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  // Если сервер вернул 401 или 403 (токен протух)
  if (result.error && (result.error.status === 401 || result.error.status === 403)) {
    const refreshToken = localStorage.getItem('refreshToken');
    
    if (refreshToken) {
      const refreshResult = await baseQuery(
        {
          url: '/auth/token',
          method: 'POST',
          body: { token: refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        const data = refreshResult.data as TRefreshResponse;
        // Сохраняем новые токены
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        
        // Повторяем исходный запрос
        result = await baseQuery(args, api, extraOptions);
      } else {
        // Если refresh не удался — чистим токены и стор
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        api.dispatch(clearUser());
      }
    }
  }

  return result;
};

export const ingredientsApi = createApi({
  reducerPath: 'ingredientsApi',
  baseQuery: baseQueryWithReauth, // Используем нашу обертку
  endpoints: (builder) => ({
    getIngredients: builder.query<TIngredientsResponse, void>({
      query: () => '/ingredients',
    }),
    createOrder: builder.mutation<TOrderResponse, { ingredients: string[] }>({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
    }),

    //эндпоинты для авторизации
    register: builder.mutation<TAuthResponse, { email: string; password: string; name: string }>({
      query: (body) => ({
        url: '/auth/register',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken);
          dispatch(setUser(data.user));
        } catch {
          // Ошибка обрабатывается в компоненте
        }
      },
    }),

    login: builder.mutation<TAuthResponse, { email: string; password: string }>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken);
          dispatch(setUser(data.user));
        } catch {
          // Ошибка обрабатывается в компоненте
        }
      },
    }),

    logout: builder.mutation<TLogoutResponse, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
        body: { token: localStorage.getItem('refreshToken') },
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          dispatch(clearUser());
        } catch {
          // Ошибка обрабатывается в компоненте
        }
      },
    }),

        //  Восстановление пароля
    forgotPassword: builder.mutation<TPasswordResetResponse, { email: string }>({
      query: (body) => ({
        url: '/password-reset',
        method: 'POST',
        body,
      }),
    }),

    resetPassword: builder.mutation<TPasswordResetResponse, { password: string; token: string }>({
      query: (body) => ({
        url: '/password-reset/reset',
        method: 'POST',
        body,
      }),
    }),

    getUser: builder.query<{ success: boolean; user: TUser }, void>({
      query: () => '/auth/user',
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user)); //  Сохраняем юзера в Redux
        } catch {
          dispatch(clearUser()); //  Если токен невалиден — чистим
        }
      },
    }),

    updateUser: builder.mutation<
      { success: boolean; user: TUser },
      { name: string; email: string; password: string }
    >({
      query: (body) => ({
        url: '/auth/user',
        method: 'PATCH',
        body,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user)); //  обновляем юзера в Redux
        } catch {
          // Ошибка обрабатывается в компоненте
        }
      },
    }),

    getOrders: builder.query<TOrdersResponse, void>({
  query: () => '/orders/all',
  async onCacheEntryAdded(
    arg,
    { updateCachedData, cacheDataLoaded, cacheEntryRemoved }
  ) {
    const ws = new WebSocket('wss://new-stellarburgers.education-services.ru/orders/all');

    try {
      // Ждем, пока загрузится первый кеш (через fetchBaseQuery)
      await cacheDataLoaded;

      const listener = (event: MessageEvent) => {
        const data: TOrdersResponse = JSON.parse(event.data);
        if (data.success) {
          // Полностью заменяем кеш новыми данными от сокета
          updateCachedData((draft) => {
            draft.orders = data.orders;
            draft.total = data.total;
            draft.totalToday = data.totalToday;
          });
        }
      };

      ws.addEventListener('message', listener);
    } catch {
      // Ошибка загрузки первого кеша (можно логировать)
    }

    // Когда компонент размонтируется — закрываем сокет
    await cacheEntryRemoved;
    ws.close();
  },
}),

// История заказов пользователя (только для авторизованных)
getUserOrders: builder.query<TOrdersResponse, void>({
  query: () => '/orders', // Этот query не используется, но нужен для типизации
  async onCacheEntryAdded(
    arg,
    { updateCachedData, cacheDataLoaded, cacheEntryRemoved, getState }
  ) {
    // Получаем токен из localStorage
    const accessToken = localStorage.getItem('accessToken')?.replace('Bearer ', '');
    if (!accessToken) return;

    const ws = new WebSocket(`wss://new-stellarburgers.education-services.ru/orders?token=${accessToken}`);

    try {
      await cacheDataLoaded;

      const listener = (event: MessageEvent) => {
        const data: TOrdersResponse | { success: false; message: string } = JSON.parse(event.data);
        
        // Обработка ошибки токена
        if ('message' in data && data.message === 'Invalid or missing token') {
          console.error('Токен невалиден, нужно обновить');
          // Здесь можно диспатчить logout или обновить токен
          return;
        }

        if ('orders' in data) {
          updateCachedData((draft) => {
            draft.orders = data.orders;
            draft.total = data.total;
            draft.totalToday = data.totalToday;
          });
        }
      };

      ws.addEventListener('message', listener);
    } catch {
      // ...
    }

    await cacheEntryRemoved;
    ws.close();
  },
}),

// Запрос одного заказа (если его нет в сокете)
getOrderById: builder.query<TOrder, string>({
  query: (id) => `/orders/${id}`,
  transformResponse: (response: any): TOrder => {
    // Поддерживаем разные форматы ответа
    if (Array.isArray(response?.orders) && response.orders[0]) {
      return response.orders[0];
    }
    if (response?.order) {
      return response.order;
    }
    return response;
  },
}),


  }),
});

export const {
  useGetIngredientsQuery,
  useCreateOrderMutation,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetUserQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useUpdateUserMutation,
  useGetOrdersQuery,
  useGetUserOrdersQuery,
  useGetOrderByIdQuery,
} = ingredientsApi;