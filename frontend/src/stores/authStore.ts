// SPDX-License-Identifier: AGPL-3.0-only

import { create } from 'zustand';
import { authAPI, companyAPI } from '../services/api';
import type { User, Company } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  companies: Array<{ company: Company; role: string }>;
  currentCompanyId: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isCheckingAuth: boolean;
  register: (data: { name: string; email: string; account: string; password: string }) => Promise<void>;
  login: (data: { account: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  loadCompanies: () => Promise<void>;
  setCurrentCompany: (companyId: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  companies: [],
  currentCompanyId: null,
  isLoading: false,
  isAuthenticated: false,
  isCheckingAuth: true,

  register: async (data) => {
    set({ isLoading: true });
    try {
      const response = await authAPI.register(data);
      const { user } = response.data;

      // Registration doesn't return tokens - user must login
      set({ user, isLoading: false });
    } catch (error) {
      console.error('Registration failed:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  login: async (data) => {
    set({ isLoading: true });
    try {
      const response = await authAPI.login(data);
      const { user, accessToken, refreshToken } = response.data;

      // Store tokens
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });

      // Fetch user's companies after login
      try {
        const companiesResponse = await companyAPI.getAll();
        const companies = companiesResponse.data;
        const currentCompanyId = companies.length > 0 ? companies[0].company.id : null;

        set({ companies, currentCompanyId });
      } catch (error) {
        console.error('Failed to fetch companies:', error);
        // Don't fail login if companies fetch fails
        set({ companies: [], currentCompanyId: null });
      }
    } catch (error) {
      console.error('Login failed:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await authAPI.logout(refreshToken);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local storage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');

      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        companies: [],
        currentCompanyId: null,
        isAuthenticated: false,
      });
    }
  },

  checkAuth: async () => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const userStr = localStorage.getItem('user');

    if (accessToken && refreshToken && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isCheckingAuth: false,
        });

        // Load companies after auth check
        try {
          const companiesResponse = await companyAPI.getAll();
          const companies = companiesResponse.data;
          const currentCompanyId = companies.length > 0 ? companies[0].company.id : null;

          set({ companies, currentCompanyId });
        } catch (error) {
          console.error('Failed to fetch companies:', error);
          set({ companies: [], currentCompanyId: null });
        }
      } catch (e) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isCheckingAuth: false,
        });
      }
    } else {
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isCheckingAuth: false,
      });
    }
  },

  loadCompanies: async () => {
    try {
      const companiesResponse = await companyAPI.getAll();
      const companies = companiesResponse.data;
      const currentCompanyId = companies.length > 0 ? companies[0].company.id : null;

      set({ companies, currentCompanyId });
    } catch (error) {
      console.error('Failed to fetch companies:', error);
      set({ companies: [], currentCompanyId: null });
    }
  },

  setCurrentCompany: (companyId: string) => {
    set({ currentCompanyId: companyId });
  },
}));
