import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GroupCard, type GroupChoice } from '@/components/GroupCard';
import { NextStepsCard } from '@/components/NextStepsCard';
import type { MarchStatus } from '@/api/participation';
import { MarsMiraLogo } from '@/components/MarsMiraLogo';
import { EventRegistrationCard } from '@/components/EventRegistrationCard';
import { MapPin, Route, ShieldCheck, UserCheck, LogOut, Pencil } from 'lucide-react';
import { getCountryName } from '@/lib/countries';

export const DashboardPage = () => {
  const { user, logout } = useAuth();
  const [isEventRegistered, setIsEventRegistered] = useState<boolean | null>(null);
  const [groupChoice, setGroupChoice] = useState<GroupChoice | null>(null);
  const [marchStatus, setMarchStatus] = useState<MarchStatus | null>(null);

  return (
    <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-10 sm:py-12 space-y-6 lg:space-y-8">
      {/* Pozdrav */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <MarsMiraLogo className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl shadow-sm border border-border/40 shrink-0" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Učesnički profil</span>
              </Badge>
              <Badge variant="outline" className="border-emerald-200 text-emerald-800 bg-emerald-50/70 rounded-full px-3 py-0.5 text-xs font-medium">
                Marš Mira 2026
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Dobrodošli, {user?.first_name}!
            </h1>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={logout}
          className="self-start sm:self-center rounded-full cursor-pointer hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 h-10 px-5 text-sm font-semibold transition-colors"
        >
          <LogOut className="h-4 w-4 mr-2" />
          <span>Odjava</span>
        </Button>
      </div>

      {/* Korak 1 je na vrhu: bez prijave na događaj ništa drugo ne radi */}
      <EventRegistrationCard
        onRegistrationStatusChange={setIsEventRegistered}
        onMarchStatusChange={setMarchStatus}
      />

      <NextStepsCard
        isEventRegistered={isEventRegistered}
        groupChoice={groupChoice}
        marchStatus={marchStatus}
      />

      {/* Grid: 3 Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Card 1: Team & Group */}
        <GroupCard isEventRegistered={isEventRegistered} onChoiceChange={setGroupChoice} />

        {/* Card 2: Profile Details */}
        <Card className="flex flex-col justify-between shadow-sm border-border hover:shadow-md transition-shadow rounded-3xl p-6 sm:p-8 [--card-spacing:0] space-y-6">
          <div className="space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shadow-xs">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">Podaci o učesniku</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                Pregled vaših ličnih informacija registrovanih u bazi:
              </p>
            </div>

            <div className="space-y-3.5 pt-2 text-sm">
              <div className="flex justify-between items-center py-2.5 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Email:</span>
                <span className="font-semibold text-foreground text-right truncate max-w-50" title={user?.email}>
                  {user?.email}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Prebivalište:</span>
                <span className="font-semibold text-foreground">{user?.city}, {getCountryName(user?.country)}</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Uloga:</span>
                <Badge variant="outline" className="font-semibold capitalize text-emerald-800 bg-emerald-50/60 border-emerald-200 px-3 py-0.5">
                  {user?.role}
                </Badge>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="text-muted-foreground font-medium">Status naloga:</span>
                <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                  Aktivan <span className="text-xs">✓</span>
                </span>
              </div>
            </div>

            <Button asChild variant="outline" className="w-full h-11 rounded-full cursor-pointer font-semibold gap-2">
              <Link to="/profile">
                <Pencil className="h-4 w-4" />
                <span>Uredi profil</span>
              </Link>
            </Button>
          </div>

          <div className="pt-3 border-t border-border/50 text-xs text-muted-foreground flex items-center gap-2">
            <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Podaci se koriste za sigurnosne i logističke spiskove.</span>
          </div>
        </Card>

        {/* Card 3: Route Overview */}
        <Card className="flex flex-col justify-between shadow-sm border-border hover:shadow-md transition-shadow rounded-3xl p-6 sm:p-8 [--card-spacing:0] space-y-6">
          <div className="space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shadow-xs">
              <Route className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">Ruta Marša Mira</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                Zvanična trasa duga ~100 kilometara podijeljena u tri jednodnevne etape:
              </p>
            </div>

            <div className="space-y-3 pt-2 text-sm">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/50 hover:bg-emerald-50/60 transition-colors">
                <span className="font-medium text-foreground">1. dan: <strong className="font-semibold">Nezuk → Liplje</strong></span>
                <Badge variant="secondary" className="font-semibold text-xs text-emerald-800 bg-emerald-50 border-emerald-200 px-2.5 py-0.5 rounded-full">
                  ~35 km
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/50 hover:bg-emerald-50/60 transition-colors">
                <span className="font-medium text-foreground">2. dan: <strong className="font-semibold">Liplje → Mravinjci</strong></span>
                <Badge variant="secondary" className="font-semibold text-xs text-emerald-800 bg-emerald-50 border-emerald-200 px-2.5 py-0.5 rounded-full">
                  ~35 km
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/50 hover:bg-emerald-50/60 transition-colors">
                <span className="font-medium text-foreground">3. dan: <strong className="font-semibold">Mravinjci → Potočari</strong></span>
                <Badge variant="secondary" className="font-semibold text-xs text-emerald-800 bg-emerald-50 border-emerald-200 px-2.5 py-0.5 rounded-full">
                  ~30 km
                </Badge>
              </div>
            </div>

            <Button asChild className="w-full h-11 rounded-full cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2 shadow-xs">
              <Link to="/map">
                <MapPin className="h-4 w-4" />
                <span>Otvori interaktivnu mapu</span>
              </Link>
            </Button>
          </div>

          <div className="pt-3 border-t border-border/50 text-xs text-muted-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
            <span>Cilj marša je Memorijalni centar Potočari 10. jula.</span>
          </div>
        </Card>
      </div>
    </div>
  );
};
