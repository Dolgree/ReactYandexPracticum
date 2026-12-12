import { useCallback } from 'react';
import { useDrop } from 'react-dnd';
import { useNavigate, useLocation } from 'react-router-dom';

import {
  ConstructorElement,
  Button,
  CurrencyIcon,
   Preloader,
} from '@krgaa/react-developer-burger-ui-components';
import { Modal } from '@components/modal/modal';
import { OrderDetails } from '@components/order-details/order-details';
import { useModal } from '@hooks/use-modal';
import { useAppDispatch, useAppSelector } from '@hooks/use-redux';
import { useCreateOrderMutation } from '@services/api';
import {
  addIngredient,
  removeIngredient,
  moveIngredient,
  clearConstructor,
  selectTotalPrice,
} from '@services/slices/burger-constructor-slice';

import { FillingItem } from './filling-item';

import type { TIngredient } from '@utils/types';

import styles from './burger-constructor.module.css';

type TDragItem = {
  ingredient: TIngredient;
};

export const BurgerConstructor = (): React.JSX.Element => {
  const dispatch = useAppDispatch();
  const { bun, ingredients } = useAppSelector((state) => state.burgerConstructor);
  const totalPrice = useAppSelector(selectTotalPrice);
  const user = useAppSelector((state) => state.user.user);

  const navigate = useNavigate();
  const location = useLocation();

  const { isModalOpen, openModal, closeModal } = useModal();
   const [
    createOrder,
    {
      data: orderData,
      isLoading: isOrderLoading,
      isSuccess,
      reset,
    },
  ] = useCreateOrderMutation();

  // Зона для булок — принимает только bun
  const [{ isOverBun }, bunDropRef] = useDrop<
    TDragItem,
    void,
    { isOverBun: boolean }
  >({
    accept: 'ingredient',
    canDrop: (item) => item.ingredient.type === 'bun',
    drop: (item) => {
      dispatch(addIngredient(item.ingredient));
    },
    collect: (monitor) => ({
      isOverBun: monitor.isOver() && monitor.canDrop(),
    }),
  });

  // Зона для начинок — принимает всё, кроме bun
  const [{ isOverFilling }, fillingDropRef] = useDrop<
    TDragItem,
    void,
    { isOverFilling: boolean }
  >({
    accept: 'ingredient',
    canDrop: (item) => item.ingredient.type !== 'bun',
    drop: (item) => {
      dispatch(addIngredient(item.ingredient));
    },
    collect: (monitor) => ({
      isOverFilling: monitor.isOver() && monitor.canDrop(),
    }),
  });

  const setBunDropRef = useCallback(
    (node: HTMLElement | null) => {
      void bunDropRef(node);
    },
    [bunDropRef]
  );

  const setFillingDropRef = useCallback(
    (node: HTMLElement | null) => {
      void fillingDropRef(node);
    },
    [fillingDropRef]
  );

  const handleRemove = useCallback(
    (id: string) => {
      dispatch(removeIngredient(id));
    },
    [dispatch]
  );

  const handleMove = useCallback(
    (fromIndex: number, toIndex: number) => {
      dispatch(moveIngredient({ fromIndex, toIndex }));
    },
    [dispatch]
  );

  const handleOpenOrder = useCallback(async () => {
    if (!bun) return;

    // Если пользователь не авторизован — не отправляем заказ, а редиректим на логин
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    reset();
    openModal();

    const ids = [bun._id, ...ingredients.map((i) => i._id), bun._id];

    try {
      await createOrder({ ingredients: ids }).unwrap();
      dispatch(clearConstructor());
    } catch (err) {
      console.error('Ошибка создания заказа:', err);
      closeModal(); // 👈 при ошибке закрываем модалку
    }
  }, [
    bun,
    ingredients,
    user,
    navigate,
    location,
    createOrder,
    openModal,
    closeModal,
    reset,
    dispatch,
  ]);

  return (
    <section
      ref={setBunDropRef} //используем обертку
      className={`${styles.burger_constructor} pt-25 pl-4`}
    >
      {/* Верхняя булка */}
      {bun ? (
        <div className={`${styles.bun} ml-8`}>
          <ConstructorElement
            type="top"
            isLocked
            text={`${bun.name} (верх)`}
            thumbnail={bun.image_mobile}
            price={bun.price}
          />
        </div>
      ) : (
        <div
          className={`${styles.placeholder} ${styles.placeholder_top} ml-8 ${
            isOverBun ? styles.placeholder_active : ''
          }`}
        >
          <span className="text text_type_main-default text_color_inactive">
            Перетащите булку сюда
          </span>
        </div>
      )}

      {/* Начинки */}
      <div
        ref={setFillingDropRef} //используем обертку
        className={`custom-scroll ${styles.fillings_wrapper}`}
      >
        <ul className={styles.fillings}>
          {ingredients.length === 0 ? (
            <li
              className={`${styles.placeholder} ${
                isOverFilling ? styles.placeholder_active : ''
              }`}
            >
              <span className="text text_type_main-default text_color_inactive">
                Перетащите начинки и соусы сюда
              </span>
            </li>
          ) : (
            ingredients.map((item, index) => (
              <FillingItem
                key={item.id}
                ingredient={item}
                index={index}
                onRemove={handleRemove}
                onMove={handleMove}
              />
            ))
          )}
        </ul>
      </div>

      {/* Нижняя булка */}
      {bun ? (
        <div className={`${styles.bun} ml-8`}>
          <ConstructorElement
            type="bottom"
            isLocked
            text={`${bun.name} (низ)`}
            thumbnail={bun.image_mobile}
            price={bun.price}
          />
        </div>
      ) : (
        <div
          className={`${styles.placeholder} ${styles.placeholder_bottom} ml-8 ${
            isOverBun ? styles.placeholder_active : ''
          }`}
        >
          <span className="text text_type_main-default text_color_inactive">
            Перетащите булку сюда
          </span>
        </div>
      )}

      {/* Футер */}
      <div className={`${styles.footer} mt-10 mr-4`}>
        <span className={`${styles.total} text text_type_digits-medium mr-10`}>
          {totalPrice}
          <CurrencyIcon type="primary" />
        </span>
        <Button
          htmlType="button"
          type="primary"
          size="large"
          onClick={handleOpenOrder}
          disabled={!bun || isOrderLoading}
        >
          Оформить заказ
        </Button>
      </div>

      {isModalOpen && (
        <Modal onClose={closeModal}>
          {isOrderLoading ? (
            <div className={styles.order_loader}>
              <Preloader />
              <p className="text text_type_main-default mt-6">
                Оформляем заказ…
              </p>
              <p className="text text_type_main-default text_color_inactive mt-2">
                Обычно это занимает около 15 секунд
              </p>
            </div>
          ) : isSuccess && orderData ? (
            <OrderDetails orderNumber={orderData.order.number} />
          ) : null}
        </Modal>
      )}
    </section>
  );
};