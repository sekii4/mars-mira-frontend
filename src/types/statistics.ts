// Admin statistika (statusi, geografija, grupe, demografija).

import type { MarchStatus } from './participation';
import type { Gender } from './user';

export interface DomesticVsForeignBreakdown {
  is_domestic: boolean;
  label: string;
  count: number;
  percentage: number;
}

export interface DomesticVsForeignStats {
  domestic: number;
  foreign: number;
  domestic_percentage: number;
  foreign_percentage: number;
  breakdown: DomesticVsForeignBreakdown[];
}

export interface StatusBreakdown {
  status: MarchStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface ByStatusStats {
  registered: number;
  active: number;
  finished: number;
  breakdown: StatusBreakdown[];
}

export interface CountryCityStat {
  country: string;
  city: string;
  is_domestic: boolean;
  count: number;
  percentage: number;
}

export interface CountryStat {
  country: string;
  is_domestic: boolean;
  count: number;
  percentage: number;
}

export interface CityStat {
  city: string;
  country: string;
  count: number;
  percentage: number;
}

export interface TopGroupStat {
  gid: number;
  name: string;
  join_code: string;
  member_count: number;
}

export interface GroupsStatistics {
  total_groups: number;
  participants_in_groups: number;
  independent_participants: number;
  avg_group_size: number;
  largest_group: {
    gid: number;
    name: string;
    member_count: number;
  } | null;
  top_groups: TopGroupStat[];
}

export interface GenderStat {
  gender: Gender | null;
  label: string;
  count: number;
  percentage: number;
}

export interface AgeGroupStat {
  label: string;
  min_age: number;
  max_age: number | null;
  count: number;
  /** Udio među učesnicima koji su naveli godište. */
  percentage: number;
}

export interface AgeExtremeParticipant {
  uid: number;
  first_name: string;
  last_name: string;
  birth_year: number;
  city: string | null;
  country: string | null;
  /** Starost prema godištu u godini događaja (može odstupati za godinu dana). */
  age: number;
  /** Koliko još učesnika ima isto godište. */
  others_same_year: number;
}

export interface DemographicsStats {
  reference_year: number;
  by_gender: GenderStat[];
  by_age_group: AgeGroupStat[];
  with_birth_year: number;
  without_birth_year: number;
  average_age: number | null;
  oldest: AgeExtremeParticipant | null;
  youngest: AgeExtremeParticipant | null;
}

export interface AdminStatisticsResponse {
  success: boolean;
  event: {
    eid: number;
    name: string;
    start_date: string;
    end_date: string;
  } | null;
  total_participants: number;
  domestic_vs_foreign: DomesticVsForeignStats;
  by_status: ByStatusStats;
  by_country_and_city: CountryCityStat[];
  by_country: CountryStat[];
  by_city: CityStat[];
  groups: GroupsStatistics;
  /** Nedostaje ako backend još nije ažuriran. */
  demographics?: DemographicsStats;
}
