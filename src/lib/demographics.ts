// Spol i godište učesnika. Liste moraju odgovarati backendu (src/services/demographics.js).

import type { Gender } from '@/types/user';

export const GENDER_OPTIONS: { value: Gender; bs: string; en: string }[] = [
  { value: 'male', bs: 'Muško', en: 'Male' },
  { value: 'female', bs: 'Žensko', en: 'Female' },
  { value: 'other', bs: 'Ostalo', en: 'Other' },
  { value: 'prefer_not_to_say', bs: 'Ne želim navesti', en: 'Prefer not to say' },
];

export const getGenderLabel = (value: string | null | undefined, language: 'bs' | 'en' = 'bs'): string => {
  const option = GENDER_OPTIONS.find((o) => o.value === value);
  if (option) return option[language];
  return language === 'bs' ? 'Nije navedeno' : 'Not specified';
};

/** Najstarije prihvaćeno godište je ovoliko godina unazad od tekuće godine (isto kao na backendu). */
export const MAX_AGE_YEARS = 110;

/** Godišta od tekuće godine unazad, najnovija prva. */
export const getBirthYearOptions = (now = new Date().getFullYear()): number[] =>
  Array.from({ length: MAX_AGE_YEARS + 1 }, (_, i) => now - i);
