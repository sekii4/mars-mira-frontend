// Slanje lokacije i lokacije članova grupe.

export interface SendLocationPayload {
  latitude: number;
  longitude: number;
}

export interface SendLocationResponse {
  success: boolean;
  location: {
    lid: number;
    latitude: number;
    longitude: number;
    recorded_at: string;
  };
  new_visits?: Array<{
    checkpoint_id: number;
    name: string;
    type: string;
    stage_day: number;
    distance_meters: number;
    reached_at: string;
  }>;
}

export interface GroupMemberLocation {
  uid: number;
  first_name: string;
  last_name: string;
  latitude: number;
  longitude: number;
  recorded_at: string;
}

export interface GroupLocationsResponse {
  success: boolean;
  in_group: boolean;
  locations: GroupMemberLocation[];
}
