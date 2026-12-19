// Trasa marša: etape i tačke linije.

import type { Checkpoint } from './checkpoint';

export interface Stage {
  rid: number;
  event_id: number;
  name: string;
  distance: number;
  stage_day: number;
}

export interface RoutePoint {
  rid: number;
  route_id: number;
  lat: number;
  long: number;
  stage_day: number;
  order_index: number;
}

export interface RouteResponse {
  success: boolean;
  event: {
    eid: number;
    name: string;
    description: string;
    start_date: string;
    end_date: string;
  } | null;
  stages: Stage[];
  checkpoints: Checkpoint[];
  points: RoutePoint[];
  total_checkpoints: number;
  total_points: number;
}
