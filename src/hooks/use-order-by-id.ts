import { useMemo } from 'react';
import {
  useGetOrdersQuery,
  useGetUserOrdersQuery,
  useGetOrderByIdQuery,
} from '@services/api';
import { useAppSelector } from '@hooks/use-redux';
import type { TOrder } from '@utils/types';

type TUseOrderByIdResult = {
  order: TOrder | null;
  isLoading: boolean;
  isError: boolean;
};

export const useOrderById = (id: string | undefined): TUseOrderByIdResult => {
  const user = useAppSelector((state) => state.user.user);

  // 1. Ищем в ленте (сокет)
  const { data: feedData } = useGetOrdersQuery();
  
  // 2. Ищем в истории пользователя (сокет) — только если авторизован
  const { data: userOrdersData } = useGetUserOrdersQuery(undefined, {
    skip: !user,
  });

  // 3. Ищем заказ в кеше сокетов
  const orderFromSocket = useMemo(() => {
    if (!id) return null;
    const fromFeed = feedData?.orders.find((o) => o._id === id);
    if (fromFeed) return fromFeed;
    const fromUser = userOrdersData?.orders.find((o) => o._id === id);
    if (fromUser) return fromUser;
    return null;
  }, [id, feedData, userOrdersData]);

  // 4. Запрашиваем с сервера, только если в сокете не нашли
  const {
    data: orderFromApi,
    isLoading: isApiLoading,
    isError: isApiError,
  } = useGetOrderByIdQuery(id!, {
    skip: !id || Boolean(orderFromSocket),
  });

  if (orderFromSocket) {
    return { order: orderFromSocket, isLoading: false, isError: false };
  }

  return {
    order: orderFromApi ?? null,
    isLoading: isApiLoading,
    isError: isApiError,
  };
};