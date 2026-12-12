import { useParams, useNavigate } from 'react-router-dom';
import { Modal } from '@components/modal/modal';
import { OrderInfo } from '@components/order-info/order-info';
import { Preloader } from '@krgaa/react-developer-burger-ui-components';
import { useOrderById } from '@hooks/use-order-by-id';

export const OrderModal = (): React.JSX.Element => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { order, isLoading, isError } = useOrderById(id);

  const handleClose = () => navigate(-1);

  // Пока грузится — показываем модалку с прелоадером
  if (isLoading) {
    return (
      <Modal onClose={handleClose}>
        <div style={{ padding: '60px' }}>
          <Preloader />
        </div>
      </Modal>
    );
  }

  if (isError || !order) {
    return (
      <Modal onClose={handleClose}>
        <p className="text text_type_main-medium">Заказ не найден</p>
      </Modal>
    );
  }

  return (
    <Modal onClose={handleClose}>
      <OrderInfo order={order} />
    </Modal>
  );
};