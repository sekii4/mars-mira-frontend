// Države se čuvaju kao ISO 3166-1 alpha-2 kod (npr. "BA"), a ne kao slobodan tekst,
// da "BiH", "Bosna i Hercegovina" i "Bosnia" ne postanu tri različite države u statistici.
// Nazivi se generišu iz Intl.DisplayNames, pa ne treba ručno održavati prevode.

export const DOMESTIC_COUNTRY_CODE = 'BA';

const COUNTRY_CODES = [
  'AD', 'AE', 'AF', 'AG', 'AL', 'AM', 'AO', 'AR', 'AT', 'AU', 'AZ', 'BA', 'BB', 'BD', 'BE', 'BF',
  'BG', 'BH', 'BI', 'BJ', 'BN', 'BO', 'BR', 'BS', 'BT', 'BW', 'BY', 'BZ', 'CA', 'CD', 'CF', 'CG',
  'CH', 'CI', 'CL', 'CM', 'CN', 'CO', 'CR', 'CU', 'CV', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM', 'DO',
  'DZ', 'EC', 'EE', 'EG', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FM', 'FR', 'GA', 'GB', 'GD', 'GE', 'GH',
  'GM', 'GN', 'GQ', 'GR', 'GT', 'GW', 'GY', 'HK', 'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IL', 'IN',
  'IQ', 'IR', 'IS', 'IT', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW',
  'KZ', 'LA', 'LB', 'LC', 'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME',
  'MG', 'MH', 'MK', 'ML', 'MM', 'MN', 'MR', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA', 'NE',
  'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NZ', 'OM', 'PA', 'PE', 'PG', 'PH', 'PK', 'PL', 'PS', 'PT',
  'PW', 'PY', 'QA', 'RO', 'RS', 'RU', 'RW', 'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SI', 'SK', 'SL',
  'SM', 'SN', 'SO', 'SR', 'SS', 'ST', 'SV', 'SY', 'SZ', 'TD', 'TG', 'TH', 'TJ', 'TL', 'TM', 'TN',
  'TO', 'TR', 'TT', 'TV', 'TW', 'TZ', 'UA', 'UG', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VN', 'VU',
  'WS', 'XK', 'YE', 'ZA', 'ZM', 'ZW',
] as const;

const FALLBACK_NAMES: Record<string, string> = {
  BA: 'Bosna i Hercegovina',
  XK: 'Kosovo',
};

// Neki preglednici (npr. Chrome) "podržavaju" bs, ali vraćaju engleske nazive.
// Zato uzimamo prvi jezik koji stvarno daje lokalni naziv (Njemačka umjesto Germany).
const pickDisplayNames = (): Intl.DisplayNames | null => {
  try {
    for (const locale of ['bs', 'hr', 'sr-Latn']) {
      const dn = new Intl.DisplayNames([locale], { type: 'region' });
      if (dn.of('DE') !== 'Germany') return dn;
    }
    return new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    return null;
  }
};

const displayNames = pickDisplayNames();

const nameForCode = (code: string): string =>
  FALLBACK_NAMES[code] ?? displayNames?.of(code) ?? code;

export interface CountryOption {
  code: string;
  name: string;
}

// BiH je prva (najviše učesnika), ostale abecedno.
export const COUNTRY_OPTIONS: CountryOption[] = (() => {
  const rest = COUNTRY_CODES
    .filter((code) => code !== DOMESTIC_COUNTRY_CODE)
    .map((code) => ({ code, name: nameForCode(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'bs'));
  return [{ code: DOMESTIC_COUNTRY_CODE, name: nameForCode(DOMESTIC_COUNTRY_CODE) }, ...rest];
})();

const CODE_SET = new Set<string>(COUNTRY_CODES);

const normalize = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z]/g, '');

// Stari zapisi (slobodan tekst) koje znamo prepoznati.
const LEGACY_ALIASES: Record<string, string> = {
  bih: 'BA',
  bosnaihercegovina: 'BA',
  bosnaandhercegovina: 'BA',
  bosniaandherzegovina: 'BA',
  bosniaherzegovina: 'BA',
  bosnia: 'BA',
  bosna: 'BA',
  usa: 'US',
  sad: 'US',
  uk: 'GB',
};

/**
 * Pretvara spremljenu vrijednost (ISO kod ili stari slobodan tekst) u ISO kod.
 * Vraća '' ako se vrijednost ne može prepoznati.
 */
export const toCountryCode = (value: string | null | undefined): string => {
  if (!value) return '';
  const trimmed = value.trim();
  if (CODE_SET.has(trimmed.toUpperCase()) && trimmed.length === 2) return trimmed.toUpperCase();

  const key = normalize(trimmed);
  if (LEGACY_ALIASES[key]) return LEGACY_ALIASES[key];

  const match = COUNTRY_OPTIONS.find((c) => normalize(c.name) === key);
  if (match) return match.code;

  if (displayNames) {
    const en = new Intl.DisplayNames(['en'], { type: 'region' });
    const enMatch = COUNTRY_CODES.find((code) => normalize(en.of(code) ?? '') === key);
    if (enMatch) return enMatch;
  }
  return '';
};

/** Naziv države za prikaz; nepoznate stare vrijednosti prikazuje kakve jesu. */
export const getCountryName = (value: string | null | undefined): string => {
  if (!value) return '';
  const code = toCountryCode(value);
  return code ? nameForCode(code) : value;
};
