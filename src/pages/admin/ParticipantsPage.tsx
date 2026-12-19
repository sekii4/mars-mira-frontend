import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  listParticipants,
  getParticipantDetail,
  resetParticipantPassword,
  listGroups,
} from '@/api/admin';
import { getApiErrorMessage } from '@/api/errors';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ArrowLeft, Search, Loader2, AlertCircle, Users, X, KeyRound, Copy, Check } from 'lucide-react';
import { getCountryName } from '@/lib/countries';
import { getGenderLabel } from '@/lib/demographics';
import { CountrySelect } from '@/components/CountrySelect';
import type { AdminGroup } from '@/types/adminGroup';
import type { AdminParticipant, AdminParticipantDetail } from '@/types/adminParticipant';
import type { MarchStatus } from '@/types/participation';

const STATUS_LABEL: Record<MarchStatus, string> = {
  registered: 'Registrovan',
  active: 'Aktivan',
  finished: 'Završio',
};

const StatusBadge = ({ status }: { status: MarchStatus }) => (
  <Badge
    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
      status === 'active'
        ? 'bg-emerald-600 hover:bg-emerald-600 text-white'
        : status === 'finished'
        ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100'
        : 'bg-muted text-muted-foreground border-border'
    }`}
    variant={status === 'registered' ? 'outline' : 'default'}
  >
    {STATUS_LABEL[status]}
  </Badge>
);

// Debounce pomoćna funkcija - čeka da korisnik prestane kucati prije novog zahtjeva
const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
};

export const ParticipantsPage = () => {
  const [searchParams] = useSearchParams();
  const [participants, setParticipants] = useState<AdminParticipant[]>([]);
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const initialDomestic = searchParams.get('is_domestic') === 'true'
    ? 'domestic'
    : searchParams.get('is_domestic') === 'false'
    ? 'foreign'
    : 'all';

  const initialStatus = (searchParams.get('status') as MarchStatus) || '';

  const [countryInput, setCountryInput] = useState('');
  const [cityInput, setCityInput] = useState('');
  // ?search= dolazi npr. s admin statistike (klik na najstarijeg/najmlađeg učesnika)
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState<MarchStatus | ''>(initialStatus);
  const [groupFilter, setGroupFilter] = useState<string>('');
  const [domesticFilter, setDomesticFilter] = useState<'all' | 'domestic' | 'foreign'>(initialDomestic);

  const country = countryInput;
  const city = useDebouncedValue(cityInput, 400);
  const search = useDebouncedValue(searchInput, 400);

  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminParticipantDetail | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [resetState, setResetState] = useState<
    { step: 'idle' } | { step: 'confirm' } | { step: 'loading' } | { step: 'done'; password: string } | { step: 'error'; message: string }
  >({ step: 'idle' });
  const [copiedPassword, setCopiedPassword] = useState(false);

  const handleResetPassword = async (uid: number) => {
    setResetState({ step: 'loading' });
    try {
      const res = await resetParticipantPassword(uid);
      setResetState({ step: 'done', password: res.temporary_password });
    } catch (err: unknown) {
      setResetState({ step: 'error', message: getApiErrorMessage(err, 'Reset lozinke nije uspio.') });
    }
  };

  const handleCopyPassword = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2000);
    } catch {
      // Lozinka je i dalje vidljiva na ekranu
    }
  };

  // Lista grupa - samo za padajući filter, učitava se jednom
  useEffect(() => {
    listGroups()
      .then((res) => setGroups(res.groups))
      .catch(() => {
        // Filter po grupi jednostavno ostaje prazan ako ovo ne uspije
      });
  }, []);

  useEffect(() => {
    const fetchParticipants = async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const res = await listParticipants({
          country: country || undefined,
          city: city || undefined,
          search: search || undefined,
          status: statusFilter || undefined,
          group_id: groupFilter ? Number(groupFilter) : undefined,
          is_domestic: domesticFilter === 'domestic' ? true : domesticFilter === 'foreign' ? false : undefined,
        });
        setParticipants(res.participants);
      } catch (err: unknown) {
        setErrorMessage(getApiErrorMessage(err, 'Nije moguće učitati listu učesnika.'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchParticipants();
  }, [country, city, search, statusFilter, groupFilter, domesticFilter]);

  useEffect(() => {
    if (selectedUid === null) {
      return;
    }

    getParticipantDetail(selectedUid)
      .then((res) => setDetail(res.participant))
      .catch(() => setDetail(null))
      .finally(() => setIsDetailLoading(false));
  }, [selectedUid]);

  const handleRowClick = (uid: number) => {
    setDetail(null);
    setResetState({ step: 'idle' });
    setIsDetailLoading(true);
    setSelectedUid(uid);
  };

  const hasActiveFilters =
    countryInput ||
    cityInput ||
    searchInput ||
    statusFilter ||
    groupFilter ||
    domesticFilter !== 'all';

  const clearFilters = () => {
    setCountryInput('');
    setCityInput('');
    setSearchInput('');
    setStatusFilter('');
    setGroupFilter('');
    setDomesticFilter('all');
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-10 sm:py-12 space-y-6">
      <Button asChild variant="ghost" className="rounded-full gap-2 -ml-3 font-semibold">
        <Link to="/admin">
          <ArrowLeft className="h-4 w-4" />
          <span>Nazad na statistiku i admin panel</span>
        </Link>
      </Button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">Učesnici</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading ? 'Učitavanje...' : `${participants.length} ${participants.length === 1 ? 'učesnik' : 'učesnika'} prikazano`}
          </p>
        </div>
      </div>

      {/* Filteri */}
      <Card className="rounded-3xl border-border p-5 sm:p-6 [--card-spacing:0] space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Pretraga po imenu ili emailu..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-10 rounded-xl pl-10"
            />
          </div>
          <CountrySelect
            value={countryInput}
            onChange={setCountryInput}
            placeholder="Sve države"
            allowEmpty
            className="h-10"
          />
          <Input
            placeholder="Grad"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            className="h-10 rounded-xl"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as MarchStatus | '')}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm cursor-pointer"
          >
            <option value="">Svi statusi</option>
            <option value="registered">Registrovan</option>
            <option value="active">Aktivan</option>
            <option value="finished">Završio</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm max-w-xs cursor-pointer"
          >
            <option value="">Sve grupe</option>
            {groups.map((g) => (
              <option key={g.gid} value={g.gid}>
                {g.name} ({g.member_count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter po porijeklu (is_domestic)"
            value={domesticFilter}
            onChange={(e) => setDomesticFilter(e.target.value as 'all' | 'domestic' | 'foreign')}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm max-w-xs font-medium cursor-pointer"
          >
            <option value="all">Sva porijekla (domaći & strani)</option>
            <option value="domestic">Samo domaći (BiH)</option>
            <option value="foreign">Samo strani (svijet / dijaspora)</option>
          </select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="rounded-full cursor-pointer gap-1.5 text-xs font-semibold text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
              <span>Očisti filtere</span>
            </Button>
          )}
        </div>
      </Card>

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Tabela */}
      <Card className="rounded-3xl border-border overflow-hidden [--card-spacing:0]">
        {isLoading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            <span className="font-semibold text-sm">Učitavanje učesnika...</span>
          </div>
        ) : participants.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
            <Users className="h-8 w-8" />
            <span className="font-semibold text-sm">Nema učesnika za zadate filtere.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  <th className="px-5 py-3.5">Ime i prezime</th>
                  <th className="px-5 py-3.5 hidden md:table-cell">Email</th>
                  <th className="px-5 py-3.5">Događaj</th>
                  <th className="px-5 py-3.5">Država / Grad</th>
                  <th className="px-5 py-3.5 hidden sm:table-cell">Grupa</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr
                    key={p.uid}
                    onClick={() => handleRowClick(p.uid)}
                    className="border-b border-border/40 last:border-0 cursor-pointer hover:bg-emerald-50/50 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-semibold text-foreground whitespace-nowrap">
                      {p.first_name} {p.last_name}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground hidden md:table-cell truncate max-w-50">
                      {p.email}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-foreground whitespace-nowrap">
                      {p.event_name || <span className="text-muted-foreground/50">Nije prijavljen</span>}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{p.city}, {getCountryName(p.country)}</span>
                        {p.is_domestic ? (
                          <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-semibold rounded-full px-2 py-0 border-emerald-300">
                            BiH
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-100 text-blue-800 text-[10px] font-semibold rounded-full px-2 py-0 border-blue-300">
                            Strani
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground hidden sm:table-cell">
                      {p.group_name || <span className="text-muted-foreground/50">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detalj učesnika */}
      <Dialog
        open={selectedUid !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedUid(null);
            setDetail(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md p-6 sm:p-8 rounded-3xl space-y-4">
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-xl font-black">Detalji učesnika</DialogTitle>
            <DialogDescription>Pregled profila i statusa učešća.</DialogDescription>
          </DialogHeader>

          {isDetailLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            </div>
          ) : detail ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
                <span className="font-bold text-foreground text-base">
                  {detail.first_name} {detail.last_name}
                </span>
                <StatusBadge status={detail.status} />
              </div>
              {[
                ['Email', detail.email],
                ['Porijeklo', detail.is_domestic ? 'Domaći učesnik (BiH)' : 'Strani državljanin'],
                ['Država', getCountryName(detail.country)],
                ['Grad', detail.city],
                ['Spol', getGenderLabel(detail.gender)],
                ['Godište', detail.birth_year ? String(detail.birth_year) : 'Nije navedeno'],
                ['Grupa', detail.group_name || '—'],
                ['Kod grupe', detail.join_code || '—'],
                ['Jezik', detail.language],
                ['Registrovan', new Date(detail.created_at).toLocaleDateString('bs-BA')],
                ['Start', detail.start_at ? new Date(detail.start_at).toLocaleString('bs-BA') : '—'],
                ['Finish', detail.finish_at ? new Date(detail.finish_at).toLocaleString('bs-BA') : '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between py-1.5 border-b border-border/30 last:border-0">
                  <span className="text-muted-foreground font-medium">{label}</span>
                  <span className="font-semibold text-foreground text-right">{value}</span>
                </div>
              ))}

              <div className="pt-3 border-t border-border/60 space-y-3">
                {resetState.step === 'idle' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setResetState({ step: 'confirm' })}
                    className="w-full rounded-full gap-2 font-semibold"
                  >
                    <KeyRound className="h-4 w-4" />
                    Resetuj lozinku
                  </Button>
                )}

                {resetState.step === 'confirm' && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3 text-amber-900">
                    <p className="font-medium">
                      Stara lozinka prestaje važiti. Dobit ćete privremenu lozinku koju trebate predati učesniku.
                    </p>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setResetState({ step: 'idle' })} className="rounded-full">
                        Odustani
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleResetPassword(detail.uid)}
                        className="rounded-full bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                      >
                        Da, resetuj
                      </Button>
                    </div>
                  </div>
                )}

                {resetState.step === 'loading' && (
                  <div className="flex items-center justify-center gap-2 text-muted-foreground py-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Resetovanje...
                  </div>
                )}

                {resetState.step === 'done' && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                    <p className="text-emerald-900 font-medium">
                      Privremena lozinka (prikazuje se samo sada). Učesnik je nakon prijave mijenja u Postavke → Profil.
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <code className="text-lg font-black tracking-wider text-emerald-900 break-all">{resetState.password}</code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopyPassword(resetState.password)}
                        className="rounded-full gap-1.5 shrink-0"
                      >
                        {copiedPassword ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedPassword ? 'Kopirano' : 'Kopiraj'}
                      </Button>
                    </div>
                  </div>
                )}

                {resetState.step === 'error' && (
                  <div className="flex items-start gap-2 text-rose-700 font-semibold">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{resetState.message}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-sm text-rose-700 font-semibold py-4">
              Nije moguće učitati detalje učesnika.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};