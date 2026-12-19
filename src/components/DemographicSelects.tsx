import { GENDER_OPTIONS, getBirthYearOptions } from '@/lib/demographics';
import { cn } from '@/lib/utils';

// Nativni <select>, kao CountrySelect: na mobitelu otvara sistemski birač.
const selectClass = (hasValue: boolean, className?: string) =>
  cn(
    'w-full min-w-0 rounded-xl border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] cursor-pointer',
    'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
    'dark:bg-input/30',
    !hasValue && 'text-muted-foreground',
    className
  );

interface SelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  language?: 'bs' | 'en';
}

export const GenderSelect = ({ id, value, onChange, required, className, language = 'bs' }: SelectProps) => (
  <select id={id} required={required} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass(Boolean(value), className)}>
    <option value="" disabled>
      {language === 'bs' ? 'Odaberite' : 'Select'}
    </option>
    {GENDER_OPTIONS.map((o) => (
      <option key={o.value} value={o.value} className="text-foreground">
        {o[language]}
      </option>
    ))}
  </select>
);

export const BirthYearSelect = ({ id, value, onChange, required, className, language = 'bs' }: SelectProps) => (
  <select id={id} required={required} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass(Boolean(value), className)}>
    <option value="" disabled>
      {language === 'bs' ? 'Odaberite' : 'Select'}
    </option>
    {getBirthYearOptions().map((year) => (
      <option key={year} value={String(year)} className="text-foreground">
        {year}
      </option>
    ))}
  </select>
);
