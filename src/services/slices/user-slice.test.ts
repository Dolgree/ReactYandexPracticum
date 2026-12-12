import { describe, it, expect } from 'vitest';
import { userSlice, setUser, clearUser, setAuthChecked } from './user-slice';
import type { TUser } from '@utils/types';

const mockUser: TUser = {
  email: 'test@example.com',
  name: 'Test User',
};

const { reducer } = userSlice;

describe('userSlice', () => {
  it('should return initial state for unknown action', () => {
    expect(reducer(undefined, { type: 'unknown' })).toEqual({
      user: null,
      isAuthChecked: false,
    });
  });

  describe('setUser', () => {
    it('should set user and mark auth as checked', () => {
      const state = reducer(undefined, setUser(mockUser));
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthChecked).toBe(true);
    });

    it('should replace existing user', () => {
      const anotherUser: TUser = { email: 'other@example.com', name: 'Other' };
      let state = reducer(undefined, setUser(mockUser));
      state = reducer(state, setUser(anotherUser));
      expect(state.user).toEqual(anotherUser);
    });
  });

  describe('clearUser', () => {
    it('should clear user and mark auth as checked', () => {
      let state = reducer(undefined, setUser(mockUser));
      state = reducer(state, clearUser());
      expect(state.user).toBeNull();
      expect(state.isAuthChecked).toBe(true);
    });

    it('should work correctly when called on initial state', () => {
      const state = reducer(undefined, clearUser());
      expect(state.user).toBeNull();
      expect(state.isAuthChecked).toBe(true);
    });
  });

  describe('setAuthChecked', () => {
    it('should set auth checked to true', () => {
      const state = reducer(undefined, setAuthChecked(true));
      expect(state.isAuthChecked).toBe(true);
    });

    it('should set auth checked to false', () => {
      let state = reducer(undefined, setUser(mockUser));
      state = reducer(state, setAuthChecked(false));
      expect(state.isAuthChecked).toBe(false);
    });

    it('should not affect user data', () => {
      let state = reducer(undefined, setUser(mockUser));
      state = reducer(state, setAuthChecked(false));
      expect(state.user).toEqual(mockUser);
    });
  });
});