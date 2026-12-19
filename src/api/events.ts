import apiClient from './client';
import type { AdminEvent, EventInput, EventResponse, EventsResponse } from '@/types/event';

export const listEvents = async (): Promise<AdminEvent[]> => {
  const response = await apiClient.get<EventsResponse>('/admin/events');
  return response.data.events;
};

export const createEvent = async (event: EventInput): Promise<AdminEvent> => {
  const response = await apiClient.post<EventResponse>('/admin/events', event);
  return response.data.event;
};

export const updateEvent = async (eid: number, event: EventInput): Promise<AdminEvent> => {
  const response = await apiClient.put<EventResponse>(`/admin/events/${eid}`, event);
  return response.data.event;
};

export const deleteEvent = async (eid: number): Promise<void> => {
  await apiClient.delete(`/admin/events/${eid}`);
};
