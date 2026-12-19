import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SERIES_SINGLE } from './statsColors';
import type { BarDatum } from '@/types/chart';

// Jednostavni grafovi za admin statistiku, bez dodatne biblioteke.
// Pravila: tanki stupci, zaobljeni samo na kraju podatka, 2px razmak između segmenata,
// tekst uvijek u bojama teksta teme (ne u boji serije), brojke vidljive uz svaki stupac.

/**
 * Vodoravni stupci: naziv i vrijednost u redu iznad, stupac punom širinom ispod.
 * Brojke su ispisane, pa graf služi i kao tabela.
 */
export const HorizontalBarList = ({
  data,
  max,
  emptyText = 'Nema podataka.',
  ariaLabel,
}: {
  data: BarDatum[];
  /** Ako nije zadano, najduži stupac je najveća vrijednost. */
  max?: number;
  emptyText?: string;
  ariaLabel: string;
}) => {
  const scaleMax = max ?? Math.max(0, ...data.map((d) => d.value));
  if (data.length === 0 || scaleMax === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <ul className="space-y-3.5" aria-label={ariaLabel}>
      {data.map((d) => {
        const pct = (d.value / scaleMax) * 100;
        return (
          <li key={d.key} className="space-y-1.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate font-medium text-foreground">{d.label}</span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{d.valueLabel ?? d.value}</span>
            </div>
            <span className="block h-2.5 rounded-r-[4px] bg-muted/70" aria-hidden="true">
              <span
                className={cn('block h-2.5 rounded-r-[4px] transition-[width] duration-500', d.colorClass ?? SERIES_SINGLE)}
                style={{ width: `${pct}%`, minWidth: d.value > 0 ? 3 : 0 }}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
};

/**
 * Uspravni stupci (npr. starosne grupe) s mrežom, osi i opisom na prelazak mišem.
 */
export const ColumnChart = ({
  data,
  ariaLabel,
  formatTooltip,
  emptyText = 'Nema podataka.',
}: {
  data: BarDatum[];
  ariaLabel: string;
  formatTooltip?: (d: BarDatum) => string;
  emptyText?: string;
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const rawMax = Math.max(0, ...data.map((d) => d.value));
  if (data.length === 0 || rawMax === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{emptyText}</p>;
  }

  // Zaokružena gornja granica osi i 4 linije mreže
  const step = Math.max(1, Math.ceil(rawMax / 4));
  const axisMax = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);

  return (
    <figure className="space-y-2" aria-label={ariaLabel}>
      <div className="relative h-56 pl-8">
        {/* Mreža i oznake osi Y */}
        {ticks.map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute inset-x-0 left-8 flex items-center"
            style={{ bottom: `${(t / axisMax) * 100}%` }}
            aria-hidden="true"
          >
            <span className="absolute -left-8 w-6 -translate-y-1/2 text-right text-[10px] tabular-nums text-muted-foreground">
              {t}
            </span>
            <span className={cn('h-px w-full', t === 0 ? 'bg-border' : 'bg-border/50')} />
          </div>
        ))}

        <div className="absolute inset-y-0 right-0 left-8 flex items-end justify-around gap-2 px-1">
          {data.map((d) => {
            const isHovered = hovered === d.key;
            return (
              <div
                key={d.key}
                className="relative flex h-full flex-1 items-end justify-center"
                onMouseEnter={() => setHovered(d.key)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(d.key)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                aria-label={formatTooltip ? formatTooltip(d) : `${String(d.label)}: ${d.value}`}
              >
                {isHovered && (
                  <div
                    role="tooltip"
                    className="absolute z-10 -translate-y-2 rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-popover-foreground shadow-md"
                    style={{ bottom: `${(d.value / axisMax) * 100}%` }}
                  >
                    {formatTooltip ? formatTooltip(d) : `${String(d.label)}: ${d.value}`}
                  </div>
                )}
                <div
                  className={cn(
                    'w-full max-w-10 rounded-t-[4px] transition-[height,opacity] duration-500',
                    d.colorClass ?? SERIES_SINGLE,
                    hovered && !isHovered && 'opacity-50'
                  )}
                  style={{ height: `${(d.value / axisMax) * 100}%`, minHeight: d.value > 0 ? 3 : 0 }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Oznake osi X */}
      <div className="flex justify-around gap-2 pl-9 pr-1" aria-hidden="true">
        {data.map((d) => (
          <span key={d.key} className="flex-1 text-center text-[11px] font-medium text-muted-foreground">
            {d.label}
          </span>
        ))}
      </div>

      {/* Tabela za čitače ekrana */}
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.label}</th>
              <td>{d.valueLabel ?? d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};

/** Jedan stupac 100% podijeljen na dijelove (npr. statusi), s legendom ispod. */
export const StackedBar = ({
  data,
  ariaLabel,
  legend,
}: {
  data: (BarDatum & { colorClass: string })[];
  ariaLabel: string;
  legend?: (d: BarDatum) => ReactNode;
}) => {
  const total = data.reduce((s, d) => s + d.value, 0);
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px] bg-muted/60" role="img" aria-label={ariaLabel}>
        {total > 0 &&
          data
            .filter((d) => d.value > 0)
            .map((d) => (
              <div
                key={d.key}
                className={cn('h-full transition-[width,opacity] duration-500', d.colorClass, hovered && hovered !== d.key && 'opacity-50')}
                style={{ width: `${(d.value / total) * 100}%` }}
                onMouseEnter={() => setHovered(d.key)}
                onMouseLeave={() => setHovered(null)}
                title={`${String(d.label)}: ${d.valueLabel ?? d.value}`}
              />
            ))}
      </div>
      <ul className="space-y-2">
        {data.map((d) => (
          <li
            key={d.key}
            className="flex items-center justify-between gap-3 text-sm"
            onMouseEnter={() => setHovered(d.key)}
            onMouseLeave={() => setHovered(null)}
          >
            <span className="flex items-center gap-2 font-medium text-foreground">
              <span className={cn('h-2.5 w-2.5 shrink-0 rounded-[3px]', d.colorClass)} aria-hidden="true" />
              {d.label}
            </span>
            <span className="flex items-center gap-3">
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">{d.valueLabel ?? d.value}</span>
              {legend?.(d)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
