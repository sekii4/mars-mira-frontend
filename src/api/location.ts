import apiClient from './client';
import type { GroupLocationsResponse, SendLocationPayload, SendLocationResponse } from '@/types/location';

export const sendLocation = async (data: SendLocationPayload): Promise<SendLocationResponse> => {
  const response = await apiClient.post<SendLocationResponse>('/location', data);
  return response.data;
};

export const getGroupLocations = async (): Promise<GroupLocationsResponse> => {
  const response = await apiClient.get<GroupLocationsResponse>('/location/group');
  return response.data;
};