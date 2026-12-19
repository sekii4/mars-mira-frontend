// Punktovi na trasi i prolasci kroz njih.

export type CheckpointType = 'start' | 'camp' | 'aid' | 'water' | 'finish' | 'checkpoint';

export interface Checkpoint {
  cid: number;
  route_id: number;
  name: string;
  description: string;
  type: CheckpointType;
  stage_day: number;
  lat: number;
  long: number;
  order_index: number;
}

export interface CheckpointVisit {
  vid: number;
  checkpoint_id: number;
  reached_at: string;
  name: string;
  description?: string;
  type?: string;
  stage_day?: number;
  order_index?: number;
  lat?: number;
  long?: number;
}

export interface ProgressSummary {
  participationId: number | null;
  totalCheckpoints: number;
  visitedCheckpoints: number;
  progressPercentage: number;
  totalDistanceKm: number;
  completedDistanceKm: number;
  elapsedSeconds: number;
  isStarted: boolean;
  isFinished: boolean;
  startAt: string | null;
  finishAt: string | null;
  visits: CheckpointVisit[];
}

export interface VisitResponse {
  success: boolean;
  message?: string;
  visit: CheckpointVisit;
}

export interface CheckpointPayload {
  name: string;
  description: string;
  type: CheckpointType;
  lat: number;
  long: number;
}

export interface CheckpointResponse {
  success: boolean;
  checkpoint: Checkpoint;
}
