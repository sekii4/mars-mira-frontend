import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import type { MarchStatus } from '@/api/participation';
import type { GroupChoice } from '@/components/GroupCard';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NextStepsCardProps {
  isEventRegistered: boolean | null;
  groupChoice: GroupChoice | null;
  marchStatus: MarchStatus | null;
}

type StepState = 'done' | 'current' | 'upcoming';

interface Step {
  title: string;
  description: string;
  state: StepState;
  note?: string;
  action?: { label: string; to: string };
}

export const NextStepsCard = ({ isEventRegistered, groupChoice, marchStatus }: NextStepsCardProps) => {
  const registered = Boolean(isEventRegistered);
  const groupDone = groupChoice === 'group' || groupChoice === 'solo';

  const steps: Step[] = [
    {
      title: 'Prijavite se na događaj',
      description: 'Potvrdite učešće na kartici iznad.',
      state: registered ? 'done' : 'current',
    },
    {
      title: 'Uđite u grupu ili hodajte sami',
      description: 'Grupa nije obavezna. Ako imate kod grupe, unesite ga; ako ne, odaberite „Putujem sam”.',
      note: groupChoice === 'group' ? 'U grupi ste' : groupChoice === 'solo' ? 'Putujete sami' : 'Opcionalno',
      state: !registered ? 'upcoming' : groupDone ? 'done' : 'current',
    },
    {
      title: 'Na dan marša pokrenite praćenje',
      description: 'Na mapi rute pritisnite „Pokreni marš” kad krenete. Prije toga ćemo objasniti ko vidi vašu lokaciju.',
      note: marchStatus === 'active' ? 'Marš je u toku' : undefined,
      state: marchStatus === 'finished' ? 'done' : registered && groupDone ? 'current' : 'upcoming',
      action: registered ? { label: marchStatus === 'active' ? 'Otvori mapu' : 'Pogledaj mapu', to: '/map' } : undefined,
    },
  ];

  const isLoading = isEventRegistered === null;

  return (
    <Card className="rounded-3xl p-5 sm:p-7 shadow-sm [--card-spacing:0] space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Šta slijedi</h2>
        <p className="text-sm text-muted-foreground">Tri koraka do starta Marša Mira.</p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {steps.map((step, index) => {
          const state = isLoading ? 'upcoming' : step.state;
          return (
            <li
              key={step.title}
              aria-current={state === 'current' ? 'step' : undefined}
              className={cn(
                'flex flex-col gap-3 rounded-2xl border p-4',
                state === 'current' && 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30',
                state === 'done' && 'border-border/70 bg-muted/40',
                state === 'upcoming' && 'border-dashed border-border'
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black',
                    state === 'done' && 'bg-emerald-600 text-white',
                    state === 'current' && 'bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500',
                    state === 'upcoming' && 'bg-muted text-muted-foreground'
                  )}
                >
                  {state === 'done' ? <CheckCircle2 className="h-4 w-4" aria-label="Završeno" /> : index + 1}
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-foreground leading-snug">{step.title}</div>
                  {step.note && (
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{step.note}</div>
                  )}
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
                </div>
              </div>
              {step.action && state !== 'upcoming' && (
                <Button asChild variant="outline" size="sm" className="self-start rounded-full gap-1 font-semibold">
                  <Link to={step.action.to}>
                    {step.action.label}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
};
