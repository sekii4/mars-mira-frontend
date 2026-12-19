// Profil i postavke učesnika.

import type { Gender, UserProfile } from './user';

export interface UpdateProfilePayload {
  first_name: string;
  last_name: string;
  country: string;
  city: string;
  // Neobavezno: nalozi napravljeni prije uvođenja ovih polja ih mogu dopuniti.
  gender?: Gender;
  birth_year?: number;
}

export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  user: UserProfile;
}

export interface ParticipantSettings {
  location_sharing: boolean;
  theme: 'light' | 'dark' | 'system';
  language: 'bs' | 'en';
}

export interface SettingsResponse {
  success: boolean;
  message?: string;
  settings: ParticipantSettings;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}
