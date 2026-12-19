import apiClient from './client';
import type { GroupDetailResponse, ListGroupsResponse } from '@/types/adminGroup';
import type { ListParticipantsFilters, ListParticipantsResponse, ParticipantDetailResponse, ResetPasswordResponse } from '@/types/adminParticipant';
import type { AdminLiveLocationsResponse } from '@/types/liveLocation';
import type { AdminStatisticsResponse } from '@/types/statistics';

export const listParticipants = async (
  filters: ListParticipantsFilters = {}
): Promise<ListParticipantsResponse> => {
  const params: Record<string, string> = {};
  if (filters.country) params.country = filters.country;
  if (filters.city) params.city = filters.city;
  if (filters.group_id) params.group_id = String(filters.group_id);
  if (filters.status) params.status = filters.status;
  if (filters.search) params.search = filters.search;
  if (typeof filters.is_domestic === 'boolean') params.is_domestic = String(filters.is_domestic);

  const response = await apiClient.get<ListParticipantsResponse>('/admin/participants', { params });
  return response.data;
};

export const getParticipantDetail = async (uid: number): Promise<ParticipantDetailResponse> => {
  const response = await apiClient.get<ParticipantDetailResponse>(`/admin/participants/${uid}`);
  return response.data;
};

export const listGroups = async (): Promise<ListGroupsResponse> => {
  const response = await apiClient.get<ListGroupsResponse>('/admin/groups');
  return response.data;
};

export const getGroupDetail = async (gid: number): Promise<GroupDetailResponse> => {
  const response = await apiClient.get<GroupDetailResponse>(`/admin/groups/${gid}`);
  return response.data;
};

export const getAdminStatistics = async (): Promise<AdminStatisticsResponse> => {
  const response = await apiClient.get<AdminStatisticsResponse>('/admin/statistics');
  return response.data;
};

export const getAdminLiveLocations = async (): Promise<AdminLiveLocationsResponse> => {
  const response = await apiClient.get<AdminLiveLocationsResponse>('/admin/live-locations');
  return response.data;
};

export const resetParticipantPassword = async (uid: number): Promise<ResetPasswordResponse> => {
  const response = await apiClient.post<ResetPasswordResponse>(`/admin/participants/${uid}/reset-password`);
  return response.data;
};
