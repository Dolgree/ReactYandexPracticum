import { describe, it, expect, beforeEach } from 'vitest';
import {
  burgerConstructorSlice,
  addIngredient,
  initialState,
  removeIngredient,
  moveIngredient,
  clearConstructor,
  selectIngredientCounts,
  selectTotalPrice,
} from './burger-constructor-slice';
import type { TIngredient } from '@utils/types';

const mockBun: TIngredient = {
  _id: 'bun-1',
  name: 'Test Bun',
  type: 'bun',
  proteins: 10,
  fat: 10,
  carbohydrates: 10,
  calories: 100,
  price: 100,
  image: 'bun.png',
  image_mobile: 'bun-mobile.png',
  image_large: 'bun-large.png',
  __v: 0,
};

const mockMain: TIngredient = {
  _id: 'main-1',
  name: 'Test Main',
  type: 'main',
  proteins: 20,
  fat: 20,
  carbohydrates: 20,
  calories: 200,
  price: 200,
  image: 'main.png',
  image_mobile: 'main-mobile.png',
  image_large: 'main-large.png',
  __v: 0,
};

const mockSauce: TIngredient = {
  _id: 'sauce-1',
  name: 'Test Sauce',
  type: 'sauce',
  proteins: 5,
  fat: 5,
  carbohydrates: 5,
  calories: 50,
  price: 50,
  image: 'sauce.png',
  image_mobile: 'sauce-mobile.png',
  image_large: 'sauce-large.png',
  __v: 0,
};

const { reducer } = burgerConstructorSlice;

const makeState = (state = initialState) => ({
  burgerConstructor: state,
});

describe('burgerConstructorSlice', () => {
  it('should return initial state for unknown action', () => {
    expect(reducer(undefined, { type: 'unknown' })).toEqual({
      bun: null,
      ingredients: [],
    });
  });

  describe('addIngredient', () => {
    it('should add bun to state', () => {
      const state = reducer(undefined, addIngredient(mockBun));
      expect(state.bun).toEqual({ ...mockBun, id: expect.any(String) });
      expect(state.ingredients).toEqual([]);
    });

    it('should replace existing bun when a new one is added', () => {
      const newBun: TIngredient = {
        ...mockBun,
        _id: 'bun-2',
        name: 'New Bun',
        price: 200,
      };
      let state = reducer(undefined, addIngredient(mockBun));
      state = reducer(state, addIngredient(newBun));
      expect(state.bun?._id).toBe('bun-2');
      expect(state.bun?.price).toBe(200);
    });

    it('should add main ingredient to ingredients array', () => {
      const state = reducer(undefined, addIngredient(mockMain));
      expect(state.bun).toBeNull();
      expect(state.ingredients).toHaveLength(1);
      expect(state.ingredients[0]).toEqual({
        ...mockMain,
        id: expect.any(String),
      });
    });

    it('should add sauce to ingredients array', () => {
      const state = reducer(undefined, addIngredient(mockSauce));
      expect(state.ingredients).toHaveLength(1);
      expect(state.ingredients[0]._id).toBe('sauce-1');
    });

    it('should generate unique ids for the same ingredient added twice', () => {
      let state = reducer(undefined, addIngredient(mockMain));
      state = reducer(state, addIngredient(mockMain));
      expect(state.ingredients).toHaveLength(2);
      expect(state.ingredients[0].id).not.toBe(state.ingredients[1].id);
    });

    it('should preserve insertion order for different ingredients', () => {
      let state = reducer(undefined, addIngredient(mockMain));
      state = reducer(state, addIngredient(mockSauce));
      expect(state.ingredients[0]._id).toBe('main-1');
      expect(state.ingredients[1]._id).toBe('sauce-1');
    });
  });

  describe('removeIngredient', () => {
    it('should remove ingredient by generated id', () => {
      let state = reducer(undefined, addIngredient(mockMain));
      const idToRemove = state.ingredients[0].id;
      state = reducer(state, addIngredient(mockSauce));
      state = reducer(state, removeIngredient(idToRemove));
      expect(state.ingredients).toHaveLength(1);
      expect(state.ingredients[0]._id).toBe('sauce-1');
    });

    it('should not change state if id is not found', () => {
      const state = reducer(undefined, addIngredient(mockMain));
      const next = reducer(state, removeIngredient('non-existent-id'));
      expect(next.ingredients).toHaveLength(1);
    });

    it('should not remove the bun (it is not in ingredients array)', () => {
      let state = reducer(undefined, addIngredient(mockBun));
      state = reducer(state, addIngredient(mockMain));
      state = reducer(state, removeIngredient(state.bun!._id));
      expect(state.bun).not.toBeNull();
    });
  });

  describe('moveIngredient', () => {
    let stateWithTwo: ReturnType<typeof reducer>;

    beforeEach(() => {
      stateWithTwo = reducer(undefined, addIngredient(mockMain));
      stateWithTwo = reducer(stateWithTwo, addIngredient(mockSauce));
    });

    it('should swap ingredients when moving forward', () => {
      const state = reducer(stateWithTwo, moveIngredient({ fromIndex: 0, toIndex: 1 }));
      expect(state.ingredients[0]._id).toBe('sauce-1');
      expect(state.ingredients[1]._id).toBe('main-1');
    });

    it('should swap ingredients when moving backward', () => {
      const state = reducer(stateWithTwo, moveIngredient({ fromIndex: 1, toIndex: 0 }));
      expect(state.ingredients[0]._id).toBe('sauce-1');
      expect(state.ingredients[1]._id).toBe('main-1');
    });

    it('should not change state when indices are equal', () => {
      const before = stateWithTwo.ingredients.map((i) => i._id);
      const state = reducer(stateWithTwo, moveIngredient({ fromIndex: 1, toIndex: 1 }));
      expect(state.ingredients.map((i) => i._id)).toEqual(before);
    });
  });

  describe('clearConstructor', () => {
    it('should reset state to initial', () => {
      let state = reducer(undefined, addIngredient(mockBun));
      state = reducer(state, addIngredient(mockMain));
      state = reducer(state, clearConstructor());
      expect(state).toEqual(initialState);
    });
  });
});

describe('burgerConstructor selectors', () => {
  const makeState = (state: ReturnType<typeof reducer>) => ({
    burgerConstructor: state,
  });

  describe('selectIngredientCounts', () => {
    it('should return empty object for empty state', () => {
      expect(selectIngredientCounts(makeState(initialState))).toEqual({});
    });

    it('should count bun as 2 (top and bottom)', () => {
      const state = reducer(undefined, addIngredient(mockBun));
      expect(selectIngredientCounts(makeState(state))).toEqual({ 'bun-1': 2 });
    });

    it('should count duplicates', () => {
      let state = reducer(undefined, addIngredient(mockMain));
      state = reducer(state, addIngredient(mockMain));
      expect(selectIngredientCounts(makeState(state))).toEqual({ 'main-1': 2 });
    });

    it('should combine bun and other ingredients', () => {
      let state = reducer(undefined, addIngredient(mockBun));
      state = reducer(state, addIngredient(mockMain));
      state = reducer(state, addIngredient(mockSauce));
      state = reducer(state, addIngredient(mockSauce));
      expect(selectIngredientCounts(makeState(state))).toEqual({
        'bun-1': 2,
        'main-1': 1,
        'sauce-1': 2,
      });
    });
  });

  describe('selectTotalPrice', () => {
    it('should return 0 for empty state', () => {
      const state = makeState(initialState);
      expect(selectTotalPrice(state)).toBe(0);
    });

    it('should count bun twice', () => {
      const state = reducer(undefined, addIngredient(mockBun));
      expect(selectTotalPrice(makeState(state))).toBe(200);
    });

    it('should sum bun (x2) + all ingredients', () => {
      let state = reducer(undefined, addIngredient(mockBun));
      state = reducer(state, addIngredient(mockMain));
      state = reducer(state, addIngredient(mockSauce));
      state = reducer(state, addIngredient(mockSauce));
      // 100*2 + 200 + 50 + 50 = 500
      expect(selectTotalPrice(makeState(state))).toBe(500);
    });
  });
});