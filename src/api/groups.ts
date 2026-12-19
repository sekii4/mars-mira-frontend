import apiClient from './client';
import type { GroupResponse } from '@/types/group';

export const getMyGroup = async (): Promise<GroupResponse> => {
  const response = await apiClient.get<GroupResponse>('/groups/me');
  return response.data;
};

export const createGroup = async (name: string): Promise<GroupResponse> => {
  const response = await apiClient.post<GroupResponse>('/groups', { name });
  return response.data;
};

export const joinGroup = async (code: string): Promise<GroupResponse> => {
  const response = await apiClient.post<GroupResponse>('/groups/join', { code });
  return response.data;
};