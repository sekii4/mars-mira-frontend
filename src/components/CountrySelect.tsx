import { COUNTRY_OPTIONS } from '@/lib/countries';
import { cn } from '@/lib/utils';

interface CountrySelectProps {
  id?: string;
  value: string;
  onChange: (code: string) => void;
  required?: boolean;
  className?: string;
  placeholder?: string;
  /** Prazna vrijednost je validan izbor (npr. "Sve države" u filteru). */
  allowEmpty?: boolean;
}

// Nativni <select>: na mobitelu otvara sistemski birač, a tipkanje skače na državu.
export const CountrySelect = ({
  id,
  value,
  onChange,
  required,
  className,
  placeholder = 'Odaberite državu',
  allowEmpty = false,
}: CountrySelectProps) => {
  const [domestic, ...others] = COUNTRY_OPTIONS;

  return (
    <select
      id={id}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'w-full min-w-0 rounded-xl border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] cursor-pointer',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'dark:bg-input/30',
        !value && !allowEmpty && 'text-muted-foreground',
        className
      )}
    >
      <option value="" disabled={!allowEmpty}>
        {placeholder}
      </option>
      <option value={domestic.code} className="text-foreground">
        {domestic.name}
      </option>
      <option disabled>──────────</option>
      {others.map((c) => (
        <option key={c.code} value={c.code} className="text-foreground">
          {c.name}
        </option>
      ))}
    </select>
  );
};
