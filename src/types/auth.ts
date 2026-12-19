// Prijava, registracija i stanje prijave u aplikaciji.

import type { Gender, UserProfile } from './user';

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  country: string;
  city: string;
  gender: Gender;
  birth_year: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

// Token nije u odgovoru: backend ga postavlja kao HttpOnly cookie.
export interface AuthResponse {
  success: boolean;
  message: string;
  user: UserProfile;
}

export interface MeResponse {
  success: boolean;
  user: UserProfile;
}

export interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginPayload) => Promise<UserProfile>;
  register: (data: RegisterPayload) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateUser: (user: UserProfile) => void;
}
