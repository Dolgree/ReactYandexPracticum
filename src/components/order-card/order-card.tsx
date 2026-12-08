import { useMemo } from 'react';
import { CurrencyIcon } from '@krgaa/react-developer-burger-ui-components';
import { useGetIngredientsQuery } from '@services/api';
import { getOrderPrice, formatDate } from '@utils/order-utils';
import type { TOrder } from '@utils/types';

import styles from './order-card.module.css';

type TOrderCardProps = {
  order: TOrder;
  onClick: () => void;
  showStatus?: boolean; // в истории заказов показываем статус
};

export const OrderCard = ({
  order,
  onClick,
  showStatus = false,
}: TOrderCardProps): React.JSX.Element => {
  const { data } = useGetIngredientsQuery();
  const allIngredients = data?.data ?? [];

  const price = useMemo(
    () => getOrderPrice(order.ingredients, allIngredients),
    [order.ingredients, allIngredients]
  );

  // Уникальные ингредиенты для отображения иконок
  const uniqueIngredients = useMemo(() => {
    const ids = Array.from(new Set(order.ingredients));
    return ids
      .map((id) => allIngredients.find((i) => i._id === id))
      .filter((i): i is NonNullable<typeof i> => Boolean(i));
  }, [order.ingredients, allIngredients]);

  const visibleIngredients = uniqueIngredients.slice(0, 6);
  const hiddenCount = uniqueIngredients.length - visibleIngredients.length;

  return (
    <div className={styles.card} onClick={onClick}>
      <div className={styles.header}>
        <span className="text text_type_digits-default">#{order.number}</span>
        <span className="text text_type_main-default text_color_inactive">
          {formatDate(order.createdAt)}
        </span>
      </div>

      <div className={styles.title}>
        <p className="text text_type_main-medium">{order.name || 'Заказ'}</p>
        {showStatus && (
          <p className="text text_type_main-default text_color_inactive mt-2">
            {/* Статус переводим через хелпер */}
            {order.status === 'done' ? 'Выполнен' : 'В работе'}
          </p>
        )}
      </div>

      <div className={styles.footer}>
        <div className={styles.icons}>
          {visibleIngredients.map((ing, index) => (
            <div
              key={ing._id}
              className={styles.icon_wrapper}
              style={{ zIndex: visibleIngredients.length - index }}
            >
              <img src={ing.image_mobile} alt={ing.name} className={styles.icon} />
            </div>
          ))}
          {hiddenCount > 0 && (
            <div className={`${styles.icon_wrapper} ${styles.icon_more}`}>
              <span className="text text_type_main-default">+{hiddenCount}</span>
            </div>
          )}
        </div>

        <div className={styles.price}>
          <span className="text text_type_digits-default">{price}</span>
          <CurrencyIcon type="primary" />
        </div>
      </div>
    </div>
  );
};