// Korisnik (učesnik ili admin) i njegovi lični podaci.

export interface UserProfile {
  uid: number;
  first_name: string;
  last_name: string;
  email: string;
  role: 'participant' | 'admin';
  country?: string;
  city?: string;
  gender?: Gender | null;
  birth_year?: number | null;
  location_sharing?: boolean;
  theme?: 'light' | 'dark' | 'system';
  language?: 'bs' | 'en';
}

export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
