import { useMemo } from 'react';
import { CurrencyIcon } from '@krgaa/react-developer-burger-ui-components';
import { useGetIngredientsQuery } from '@services/api';
import {
  getIngredientsWithCount,
  getOrderPrice,
  getStatusText,
  formatDate,
} from '@utils/order-utils';
import type { TOrder } from '@utils/types';

import styles from './order-info.module.css';

type TOrderInfoProps = {
  order: TOrder;
};

export const OrderInfo = ({ order }: TOrderInfoProps): React.JSX.Element => {
  const { data } = useGetIngredientsQuery();
  const allIngredients = data?.data ?? [];

  const items = useMemo(
    () => getIngredientsWithCount(order.ingredients, allIngredients),
    [order.ingredients, allIngredients]
  );

  const price = useMemo(
    () => getOrderPrice(order.ingredients, allIngredients),
    [order.ingredients, allIngredients]
  );

  return (
    <div className={styles.container}>
      <p className="text text_type_main-medium">{order.name || 'Заказ'}</p>
      <p className={`text text_type_main-default mt-2 ${styles.status}`}>
        {getStatusText(order.status)}
      </p>

      <p className="text text_type_main-medium mt-15">Состав:</p>
      <ul className={`custom-scroll ${styles.list} mt-6`}>
        {items.map(({ ingredient, count }) => (
          <li key={ingredient._id} className={styles.item}>
            <div className={styles.icon_wrapper}>
              <img
                src={ingredient.image_mobile}
                alt={ingredient.name}
                className={styles.icon}
              />
            </div>
            <p className="text text_type_main-default">{ingredient.name}</p>
            <div className={styles.item_price}>
              <span className="text text_type_digits-default">
                {count} x {ingredient.price}
              </span>
              <CurrencyIcon type="primary" />
            </div>
          </li>
        ))}
      </ul>

      <div className={`${styles.footer} mt-10`}>
        <span className="text text_type_main-default text_color_inactive">
          {formatDate(order.createdAt)}
        </span>
        <div className={styles.price}>
          <span className="text text_type_digits-default">{price}</span>
          <CurrencyIcon type="primary" />
        </div>
      </div>
    </div>
  );
};