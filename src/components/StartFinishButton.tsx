import { useEffect, useRef, useState } from 'react';
import {
  getParticipationStatus,
  startMarch,
  finishMarch,
  type MarchStatus,
} from '@/api/participation';
import { useGeolocation, type GeoFix } from '@/hooks/useGeolocation';
import { getApiErrorMessage } from '@/api/errors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Play, Square, CheckCircle2, Loader2, AlertCircle, Navigation, ShieldCheck, Users, Settings } from 'lucide-react';

interface StartFinishButtonProps {
  // Roditelj (RouteMapPage) ovim prati status i vlastitu GPS poziciju, da ih proslijedi na mapu.
  onStatusChange?: (status: MarchStatus) => void;
  onPositionChange?: (position: GeoFix | null) => void;
  onGpsErrorChange?: (error: string | null) => void;
}

const STATUS_LABEL: Record<MarchStatus, string> = {
  registered: 'Marš nije pokrenut',
  active: 'Marš je u toku',
  finished: 'Marš je završen',
};

export const StartFinishButton = ({ onStatusChange, onPositionChange, onGpsErrorChange }: StartFinishButtonProps) => {
  const [status, setStatus] = useState<MarchStatus>('registered');
  const [isLoading, setIsLoading] = useState(true);
  const [isEventRegistered, setIsEventRegistered] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  // Prije starta uvijek objašnjavamo ko vidi lokaciju; start se ionako radi jednom po događaju.
  const [isLocationNoticeOpen, setIsLocationNoticeOpen] = useState(false);
  const { user } = useAuth();
  const groupSharingOn = user?.location_sharing !== false;

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await getParticipationStatus();
        setStatus(res.status);
        setIsEventRegistered(Boolean(res.is_registered));
      } catch (err: unknown) {
        setErrorMessage(getApiErrorMessage(err, 'Nije moguće učitati status marša.'));
      } finally {
        setIsLoading(false);
      }
    };
    loadStatus();
  }, []);

  // Roditelja obavještavamo samo kad se status stvarno promijeni, ne na svaki novi callback.
  const onStatusChangeRef = useRef(onStatusChange);
  const onPositionChangeRef = useRef(onPositionChange);
  const onGpsErrorChangeRef = useRef(onGpsErrorChange);
  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
    onPositionChangeRef.current = onPositionChange;
    onGpsErrorChangeRef.current = onGpsErrorChange;
  });

  useEffect(() => {
    onStatusChangeRef.current?.(status);
  }, [status]);

  const { position, error: gpsError } = useGeolocation(status === 'active');

  useEffect(() => {
    onPositionChangeRef.current?.(position);
  }, [position]);

  useEffect(() => {
    onGpsErrorChangeRef.current?.(gpsError);
  }, [gpsError]);

  const handleStart = async () => {
    setIsLocationNoticeOpen(false);
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const res = await startMarch();
      setStatus(res.status);
      setIsEventRegistered(true);
    } catch (err: unknown) {
      setErrorMessage(getApiErrorMessage(err, 'Pokretanje marša nije uspjelo. Pokušajte ponovo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = async () => {
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const res = await finishMarch();
      setStatus(res.status);
    } catch (err: unknown) {
      setErrorMessage(getApiErrorMessage(err, 'Završetak marša nije uspio. Pokušajte ponovo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Učitavanje statusa...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {!isEventRegistered && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          Za pokretanje marša prvo se prijavite na događaj na <Link to="/dashboard" className="font-bold underline underline-offset-2">početnoj stranici</Link>.
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {isEventRegistered && <Badge
          className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
            status === 'active'
              ? 'bg-emerald-600 hover:bg-emerald-600 text-white'
              : status === 'finished'
              ? 'bg-amber-100 text-amber-800 border-amber-300'
              : 'bg-muted text-muted-foreground border-border'
          }`}
          variant={status === 'registered' ? 'outline' : 'default'}
        >
          {STATUS_LABEL[status]}
        </Badge>}

        {status === 'active' && (
          <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <Navigation className="h-3.5 w-3.5 animate-pulse" />
            {position ? 'GPS aktivan' : 'Traženje GPS signala...'}
          </span>
        )}

        {isEventRegistered && status === 'registered' && (
          <Button
            type="button"
            onClick={() => setIsLocationNoticeOpen(true)}
            disabled={isSubmitting}
            className="rounded-full cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 px-6 gap-2 shadow-sm shadow-emerald-600/25"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>Pokreni marš</span>
          </Button>
        )}

        {status === 'active' && (
          <Button
            type="button"
            onClick={handleFinish}
            disabled={isSubmitting}
            variant="outline"
            className="rounded-full cursor-pointer border-rose-200 text-rose-700 hover:bg-rose-50 font-bold h-10 px-6 gap-2"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
            <span>Završi marš</span>
          </Button>
        )}

        {status === 'finished' && (
          <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Čestitamo na završetku!
          </span>
        )}
      </div>

      {(errorMessage || gpsError) && (
        <div className="flex items-start gap-2 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{errorMessage || gpsError}</span>
        </div>
      )}

      <Dialog open={isLocationNoticeOpen} onOpenChange={setIsLocationNoticeOpen}>
        <DialogContent className="sm:max-w-md p-6 sm:p-8 rounded-3xl space-y-4">
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-xl sm:text-2xl font-black">Prije starta: ko vidi vašu lokaciju</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              Dok je marš u toku, aplikacija šalje vašu GPS lokaciju. Preglednik će vas pitati za dozvolu.
            </DialogDescription>
          </DialogHeader>

          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
              <span>
                <strong>Organizator</strong> vidi vašu lokaciju tokom marša, radi vaše sigurnosti (punktovi, hitna pomoć, GSS).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Users className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
              <span>
                <strong>Članovi vaše grupe</strong>{' '}
                {groupSharingOn
                  ? 'vide vašu lokaciju na mapi, jer je dijeljenje u grupi uključeno.'
                  : 'ne vide vašu lokaciju, jer je dijeljenje u grupi isključeno.'}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Square className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
              <span>Slanje lokacije prestaje kad pritisnete „Završi marš”. Lokacija se ne dijeli s trećim stranama.</span>
            </li>
          </ul>

          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4"
          >
            <Settings className="h-3.5 w-3.5" />
            Promijeni dijeljenje lokacije u postavkama
          </Link>

          <DialogFooter className="gap-2 sm:gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsLocationNoticeOpen(false)} className="rounded-full">
              Odustani
            </Button>
            <Button
              type="button"
              onClick={() => void handleStart()}
              disabled={isSubmitting}
              className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Razumijem, pokreni marš
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
