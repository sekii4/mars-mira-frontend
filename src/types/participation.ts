// Učešće na maršu: status, start i cilj.

export type MarchStatus = 'registered' | 'active' | 'finished';

export interface Participation {
  pid: number;
  group_id: number | null;
  start_at: string | null;
  finish_at: string | null;
}

export interface ParticipationEvent {
  eid: number;
  name: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
}

export interface ParticipationResponse {
  success: boolean;
  message?: string;
  event?: ParticipationEvent | null;
  is_registered?: boolean;
  participation: Participation | null;
  status: MarchStatus;
}
