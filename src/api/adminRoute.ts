import apiClient from './client';
import type { CheckpointPayload, CheckpointResponse } from '@/types/checkpoint';

// Ruta (etape i tačke) je fiksna i ne uređuje se kroz aplikaciju.
// Admin upravlja samo punktovima; etapa i redoslijed se određuju na backendu iz pozicije na ruti.

export const createCheckpoint = async (data: CheckpointPayload): Promise<CheckpointResponse> => {
  const response = await apiClient.post<CheckpointResponse>('/admin/checkpoints', data);
  return response.data;
};

export const updateCheckpoint = async (
  cid: number,
  data: Partial<CheckpointPayload>
): Promise<CheckpointResponse> => {
  const response = await apiClient.put<CheckpointResponse>(`/admin/checkpoints/${cid}`, data);
  return response.data;
};

export const deleteCheckpoint = async (cid: number): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.delete(`/admin/checkpoints/${cid}`);
  return response.data;
};