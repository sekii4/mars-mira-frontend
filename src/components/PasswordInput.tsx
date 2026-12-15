import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from 'cn';
import { Input } from '@/components/ui/input';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
  showLabel?: string;
  hideLabel?: string;
};

/**
 * Polje za lozinku s dugmetom "oko": korisnik u svakom trenutku može vidjeti šta je upisao.
 * Lozinka je skrivena dok je korisnik sam ne otkrije.
 */
export const PasswordInput = ({
  className,
  showLabel = 'Prikaži lozinku',
  hideLabel = 'Sakrij lozinku',
  disabled,
  ...props
}: PasswordInputProps) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={isVisible ? 'text' : 'password'}
        disabled={disabled}
        // Otkrivena lozinka se ne smije ispravljati ni pamtiti kao običan tekst.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn(className, 'pr-11')}
      />
      <button
        type="button"
        onClick={() => setIsVisible((v) => !v)}
        disabled={disabled}
        aria-label={isVisible ? hideLabel : showLabel}
        aria-pressed={isVisible}
        aria-controls={props.id}
        title={isVisible ? hideLabel : showLabel}
        className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isVisible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  );
};
