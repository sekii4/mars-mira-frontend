import apiClient from './client';
import type { ChangePasswordPayload, ParticipantSettings, SettingsResponse, UpdateProfilePayload, UpdateProfileResponse } from '@/types/participant';

export const updateProfile = async (data: UpdateProfilePayload): Promise<UpdateProfileResponse> => {
  const response = await apiClient.patch<UpdateProfileResponse>('/participant/profile', data);
  return response.data;
};

export const getParticipantSettings = async (): Promise<SettingsResponse> => {
  const response = await apiClient.get<SettingsResponse>('/participant/settings');
  return response.data;
};

export const updateParticipantSettings = async (
  data: Partial<ParticipantSettings>
): Promise<SettingsResponse> => {
  const response = await apiClient.patch<SettingsResponse>('/participant/settings', data);
  return response.data;
};

export const changePassword = async (
  data: ChangePasswordPayload
): Promise<{ success: boolean; message?: string }> => {
  const response = await apiClient.patch<{ success: boolean; message?: string }>('/participant/password', data);
  return response.data;
};
