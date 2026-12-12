import { useNavigate, useLocation } from 'react-router-dom';
import { Preloader } from '@krgaa/react-developer-burger-ui-components';
import { OrderCard } from '@components/order-card/order-card';
import { useGetUserOrdersQuery } from '@services/api';

import styles from './profile-orders.module.css';

export const ProfileOrderPage = (): React.JSX.Element => {
  const { data, isLoading, isError } = useGetUserOrdersQuery();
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

  if (data.orders.length === 0) {
    return <p className="text text_type_main-medium mt-10">У вас пока нет заказов</p>;
  }

  return (
    <div className={`custom-scroll ${styles.orders}`}>
      {data.orders.map((order) => (
        <OrderCard
          key={order._id}
          order={order}
          showStatus
          onClick={() =>
            navigate(`/profile/orders/${order._id}`, {
              state: { backgroundLocation: location },
            })
          }
        />
      ))}
    </div>
  );
};