import apiClient from './client';
import type { ParticipationResponse } from '@/types/participation';

export const getParticipationStatus = async (): Promise<ParticipationResponse> => {
  const response = await apiClient.get<ParticipationResponse>('/participation/me');
  return response.data;
};

export const registerForCurrentEvent = async (): Promise<ParticipationResponse> => {
  const response = await apiClient.post<ParticipationResponse>('/participation/register');
  return response.data;
};

export const startMarch = async (): Promise<ParticipationResponse> => {
  const response = await apiClient.post<ParticipationResponse>('/participation/start');
  return response.data;
};

export const finishMarch = async (): Promise<ParticipationResponse> => {
  const response = await apiClient.post<ParticipationResponse>('/participation/finish');
  return response.data;
};
