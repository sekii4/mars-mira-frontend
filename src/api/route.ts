import apiClient from './client';
import type { RouteResponse } from '@/types/route';

export const getRoute = async (stageDay?: number): Promise<RouteResponse> => {
  const params = stageDay ? { stage_day: stageDay } : {};
  const response = await apiClient.get<RouteResponse>('/route', { params });
  return response.data;
};
