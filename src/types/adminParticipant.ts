// Učesnici iz admin pregleda.

import type { MarchStatus } from './participation';
import type { Gender } from './user';

export interface AdminParticipant {
  uid: number;
  first_name: string;
  last_name: string;
  email: string;
  country: string;
  city: string;
  is_domestic?: boolean;
  event_id: number | null;
  event_name: string | null;
  group_id: number | null;
  group_name: string | null;
  status: MarchStatus;
  start_at: string | null;
  finish_at: string | null;
}

export interface AdminParticipantDetail extends AdminParticipant {
  created_at: string;
  language: string;
  theme: string;
  join_code: string | null;
  gender: Gender | null;
  birth_year: number | null;
}

export interface ListParticipantsFilters {
  country?: string;
  city?: string;
  group_id?: number;
  status?: MarchStatus;
  search?: string;
  is_domestic?: boolean;
}

export interface ListParticipantsResponse {
  success: boolean;
  count: number;
  participants: AdminParticipant[];
}

export interface ParticipantDetailResponse {
  success: boolean;
  participant: AdminParticipantDetail;
}

export interface ResetPasswordResponse {
  success: boolean;
  message?: string;
  // Privremena lozinka koju admin predaje učesniku; učesnik je mijenja u Postavke → Profil.
  temporary_password: string;
}
