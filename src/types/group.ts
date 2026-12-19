// Grupe učesnika.

export interface GroupMember {
  uid: number;
  first_name: string;
  last_name: string;
}

export interface Group {
  gid: number;
  name: string;
  join_code: string;
  is_owner: boolean;
  members: GroupMember[];
}

export interface GroupResponse {
  success: boolean;
  message?: string;
  group: Group | null;
}

export type GroupChoice = 'group' | 'solo' | 'none';
