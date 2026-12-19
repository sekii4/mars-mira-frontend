// Događaj (Marš Mira određene godine).

export interface AdminEvent {
  eid: number;
  name: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
}

export interface EventInput {
  name: string;
  description: string;
  start_date: string;
  end_date: string;
}

export interface EventsResponse {
  success: boolean;
  count: number;
  events: AdminEvent[];
}

export interface EventResponse {
  success: boolean;
  event: AdminEvent;
}
