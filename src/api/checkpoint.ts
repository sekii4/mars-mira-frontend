import apiClient from './client';
import type { CheckpointVisit, ProgressSummary, VisitResponse } from '@/types/checkpoint';

export const getCheckpointVisits = async (): Promise<CheckpointVisit[]> => {
  const response = await apiClient.get<{ success: boolean; visits: CheckpointVisit[] }>(
    '/checkpoints/visits'
  );
  return response.data.visits;
};

export const recordManualCheckpointVisit = async (checkpointId: number): Promise<VisitResponse> => {
  const response = await apiClient.post<VisitResponse>(`/checkpoints/${checkpointId}/visit`);
  return response.data;
};

export const getProgressSummary = async (): Promise<ProgressSummary> => {
  const response = await apiClient.get<{ success: boolean; progress: ProgressSummary }>(
    '/checkpoints/progress'
  );
  return response.data.progress;
};
