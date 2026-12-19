// Podaci za grafove na admin statistici.

import type { ReactNode } from 'react';

export interface BarDatum {
  key: string;
  label: ReactNode;
  value: number;
  /** Tekst desno od stupca, npr. "12 · 40%". */
  valueLabel?: string;
  colorClass?: string;
}
