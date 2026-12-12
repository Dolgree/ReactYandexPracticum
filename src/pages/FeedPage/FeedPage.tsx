import { useNavigate, useLocation } from 'react-router-dom';
import { Preloader } from '@krgaa/react-developer-burger-ui-components';
import { OrderCard } from '@components/order-card/order-card';
import { OrdersStats } from '@components/orders-stats/orders-stats';
import { useGetOrdersQuery } from '@services/api';

import styles from './feed.module.css';

export const FeedPage = (): React.JSX.Element => {
  const { data, isLoading, isError } = useGetOrdersQuery();
  const navigate = useNavigate();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className={styles.loader}>
        <Preloader />
      </div>
    );
  }

  if (isError || !data) {
    return <p className="text text_type_main-medium mt-10">Не удалось загрузить заказы</p>;
  }

  return (
    <div className={styles.container}>
      <h1 className="text text_type_main-large mt-10 mb-5">Лента заказов</h1>
      <div className={styles.content}>
        <div className={`custom-scroll ${styles.orders}`}>
          {data.orders.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              onClick={() =>
                navigate(`/feed/${order._id}`, {
                  state: { backgroundLocation: location },
                })
              }
            />
          ))}
        </div>
        <OrdersStats
          orders={data.orders}
          total={data.total}
          totalToday={data.totalToday}
        />
      </div>
    </div>
  );
};