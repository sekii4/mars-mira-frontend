// Grupe iz admin pregleda.

import type { MarchStatus } from './participation';

export interface AdminGroup {
  gid: number;
  name: string;
  join_code: string;
  created_by_uid: number | null;
  created_by_first_name: string | null;
  created_by_last_name: string | null;
  member_count: number;
}

export interface ListGroupsResponse {
  success: boolean;
  count: number;
  groups: AdminGroup[];
}

export interface AdminGroupMember {
  uid: number;
  first_name: string;
  last_name: string;
  email: string;
  country: string;
  city: string;
  status: MarchStatus;
}

export interface AdminGroupDetail {
  gid: number;
  name: string;
  join_code: string;
  created_by_uid: number | null;
  created_by_first_name: string | null;
  created_by_last_name: string | null;
  members: AdminGroupMember[];
}

export interface GroupDetailResponse {
  success: boolean;
  group: AdminGroupDetail;
}
