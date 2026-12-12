import { useParams } from 'react-router-dom';
import { Preloader } from '@krgaa/react-developer-burger-ui-components';
import { OrderInfo } from '@components/order-info/order-info';
import { useOrderById } from '@hooks/use-order-by-id';

import styles from './OrderPage.module.css';

export const OrderPage = (): React.JSX.Element => {
  const { id } = useParams<{ id: string }>();
  const { order, isLoading, isError } = useOrderById(id);

  if (isLoading) {
    return (
      <div className={styles.loader}>
        <Preloader />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className={styles.container}>
        <p className="text text_type_main-medium">Заказ не найден</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <p className="text text_type_main-medium mb-6">Информация о заказе</p>
      <OrderInfo order={order} />
    </div>
  );
};