import type { TIngredient, TOrderStatus } from './types';

// Перевод статуса на русский
export const getStatusText = (status: TOrderStatus): string => {
  const map: Record<TOrderStatus, string> = {
    created: 'Создан',
    pending: 'Готовится',
    done: 'Выполнен',
  };
  return map[status] || 'Неизвестен';
};

// Подсчет стоимости заказа (булка × 2 + начинки)
export const getOrderPrice = (
  ingredientIds: string[],
  allIngredients: TIngredient[]
): number => {
  const counts: Record<string, number> = {};
  ingredientIds.forEach((id) => {
    counts[id] = (counts[id] ?? 0) + 1;
  });

  let total = 0;
  for (const id in counts) {
    const ingredient = allIngredients.find((i) => i._id === id);
    if (!ingredient) continue;
    // Если булка — она в заказе всегда *2
    const qty = ingredient.type === 'bun' ? 2 : counts[id];
    total += ingredient.price * qty;
  }
  return total;
};

// Форматирование даты
export const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Уникальные ингредиенты с количеством (для отрисовки списка в OrderInfo)
export const getIngredientsWithCount = (
  ingredientIds: string[],
  allIngredients: TIngredient[]
): Array<{ ingredient: TIngredient; count: number }> => {
  const counts: Record<string, number> = {};
  ingredientIds.forEach((id) => {
    counts[id] = (counts[id] ?? 0) + 1;
  });

  return Object.entries(counts)
    .map(([id, count]) => ({
      ingredient: allIngredients.find((i) => i._id === id),
      count,
    }))
    .filter((item): item is { ingredient: TIngredient; count: number } =>
      Boolean(item.ingredient)
    );
};