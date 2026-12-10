import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  sessionExpired: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
  expireSession: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      sessionExpired: false,
      setAuth: (token, user) => set({ token, user, sessionExpired: false }),
      logout: () => set({ token: null, user: null, sessionExpired: false }),
      expireSession: () => set({ token: null, user: null, sessionExpired: true }),
    }),
    {
      name: 'portfolio-auth',
      partialize: ({ token, user }) => ({ token, user }),
    },
  ),
);
