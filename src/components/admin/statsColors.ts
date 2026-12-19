// Boje serija za admin grafove (svijetli i tamni režim, izabrani posebno).

/** Jedna serija: brend zelena. Tamni režim ima svoju nijansu, ne automatski obrnutu. */
export const SERIES_SINGLE = 'bg-emerald-600 dark:bg-emerald-500';

/**
 * Kategorije (npr. statusi): prva tri mjesta validirane palete, istim redom.
 * Prva tri mjesta prolaze provjeru za daltonizam i u svijetlom i u tamnom režimu.
 */
export const SERIES_CATEGORICAL = [
  'bg-[#257de0] dark:bg-[#338ced]',
  'bg-[#f47230] dark:bg-[#e76624]',
  'bg-[#00b894] dark:bg-[#00a888]',
];
