import type { TOrder } from '@utils/types';
import styles from './orders-stats.module.css';

type TOrdersStatsProps = {
  orders: TOrder[];
  total: number;
  totalToday: number;
};

export const OrdersStats = ({
  orders,
  total,
  totalToday,
}: TOrdersStatsProps): React.JSX.Element => {
  // Готовые (done) и в работе (не done)
  const done = orders.filter((o) => o.status === 'done');
  const inProgress = orders.filter((o) => o.status !== 'done');

  // Функция для рендера колонок (не более 10 в каждой, не более 2 колонок)
  const renderColumns = (nums: number[]) => {
    const limited = nums.slice(0, 20); // max 20 (2 колонки по 10)
    const columns: number[][] = [];
    for (let i = 0; i < limited.length; i += 10) {
      columns.push(limited.slice(i, i + 10));
    }
    return columns;
  };

  const doneColumns = renderColumns(done.map((o) => o.number));
  const progressColumns = renderColumns(inProgress.map((o) => o.number));

  return (
    <div className={styles.container}>
      <div className={styles.statuses}>
        <div className={styles.status_column}>
          <p className="text text_type_main-medium mb-6">Готово:</p>
          <div className={styles.numbers}>
            {doneColumns.map((col, colIdx) => (
              <div key={colIdx} className={styles.number_column}>
                {col.map((num) => (
                  <p
                    key={num}
                    className="text text_type_digits-default"
                    style={{ color: '#00cccc' }}
                  >
                    {num}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.status_column}>
          <p className="text text_type_main-medium mb-6">В работе:</p>
          <div className={styles.numbers}>
            {progressColumns.map((col, colIdx) => (
              <div key={colIdx} className={styles.number_column}>
                {col.map((num) => (
                  <p key={num} className="text text_type_digits-default">
                    {num}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`${styles.total} mt-15`}>
        <p className="text text_type_main-medium">Выполнено за всё время:</p>
        <p className="text text_type_digits-large">{total}</p>
      </div>

      <div className={`${styles.total} mt-15`}>
        <p className="text text_type_main-medium">Выполнено за сегодня:</p>
        <p className="text text_type_digits-large">{totalToday}</p>
      </div>
    </div>
  );
};