import { create } from 'zustand';
import { authAPI } from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  account: string;
  created_at: string;
  updated_at: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isCheckingAuth: boolean;
  register: (data: { name: string; email: string; account: string; password: string }) => Promise<void>;
  login: (data: { account: string; password: string }) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,
  isCheckingAuth: true,

  register: async (data) => {
    set({ isLoading: true });
    try {
      const response = await authAPI.register(data);
      const { user, token } = response.data;

      localStorage.setItem('token', token || '');
      localStorage.setItem('user', JSON.stringify(user));

      set({ user, token, isAuthenticated: true });
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (data) => {
    set({ isLoading: true });
    try {
      const response = await authAPI.login(data);
      const { user, token } = response.data;

      localStorage.setItem('token', token || '');
      localStorage.setItem('user', JSON.stringify(user));

      set({ user, token, isAuthenticated: true });
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null, isAuthenticated: false });
  },

  checkAuth: () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ user, token, isAuthenticated: true, isCheckingAuth: false });
      } catch (e) {
        set({ user: null, token: null, isAuthenticated: false, isCheckingAuth: false });
      }
    } else {
      set({ user: null, token: null, isAuthenticated: false, isCheckingAuth: false });
    }
  },
}));
