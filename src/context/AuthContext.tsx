import { useState, useEffect, type ReactNode } from 'react';
import {
  loginUser,
  registerUser,
  logoutUser,
  getMe,
} from '../api/auth';
import { AuthContext } from './authContextDef';
import type { LoginPayload, RegisterPayload } from '@/types/auth';
import type { UserProfile } from '@/types/user';

// Ranije se token čuvao u localStorage pod ovim ključem; sada je u HttpOnly cookieju.
const LEGACY_TOKEN_KEY = 'mm_token';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Stari token iz localStorage više ne služi ničemu, pa ga brišemo.
    localStorage.removeItem(LEGACY_TOKEN_KEY);

    // JavaScript ne vidi HttpOnly cookie, pa se sesija provjerava pitanjem backendu.
    const initAuth = async () => {
      try {
        const res = await getMe();
        setUser(res.success && res.user ? res.user : null);
      } catch {
        // 401 znači da korisnik nije prijavljen (ili je sesija istekla)
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (data: LoginPayload): Promise<UserProfile> => {
    const res = await loginUser(data);
    if (res.user) setUser(res.user);
    return res.user;
  };

  const register = async (data: RegisterPayload): Promise<UserProfile> => {
    const res = await registerUser(data);
    if (res.user) setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // I ako backend nije dostupan, korisnik se u aplikaciji odjavljuje.
    }
    setUser(null);
  };

  // Poziva se nakon izmjene profila da UI odmah prikaže nove podatke
  const updateUser = (updated: UserProfile) => {
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};