export type UserRole = 'admin' | 'capitan' | 'voluntario' | 'marketing';
export type ShiftType = 'AM' | 'PM' | 'Jornada' | 'Pico';
export type PresenceStatus =
  | 'sin_llegar'
  | 'en_puesto'
  | 'en_movimiento'
  | 'en_almuerzo'
  | 'fuera_otro';

export type AlertType = 'urgent_call' | 'support_request' | 'incident';
export type AlertPriority = 'critica' | 'alta' | 'media' | 'baja';
export type AlertStatus = 'abierta' | 'en_atencion' | 'resuelta';
export type TargetScope = 'all' | 'zone' | 'user';
export type ScheduleTrack = 'staff' | 'main_stage' | 'workshops';

export interface AppSettings {
  id: number;
  event_name: string;
  edition_label: string;
  event_date: string;
  suggestions_enabled: boolean;
  captains_can_reassign: boolean;
  contact_kevin_label: string;
  contact_kevin_phone: string;
  contact_robson_label: string;
  contact_robson_phone: string;
  security_note: string;
  restaurant_name: string;
  restaurant_maps_url: string;
}

export interface Zone {
  id: string;
  name: string;
  short_name: string;
  color_hex: string;
  location: string;
  staff_target: string;
  shift_note: string;
  access_rule: string;
  golden_rule: string;
  bullets: string[];
  details?: string;
  image_url?: string;
  sort_order: number;
}

export interface Profile {
  id: string;
  email: string;
  nickname: string | null;
  full_name: string;
  role: UserRole;
  zone_id: string | null;
  shift: ShiftType;
  is_captain: boolean;
  is_ticketeg_trained: boolean;
  has_car: boolean;
  diet_note: string;
  lunch_batch: string;
  lunch_relief_note: string;
  presence_status: PresenceStatus;
  presence_reason: string;
  checked_in_at: string | null;
  left_venue_at: string | null;
  returned_venue_at: string | null;
  onboarding_completed: boolean;
}

export interface WhitelistEntry {
  email: string;
  full_name: string;
  assigned_role: UserRole;
  assigned_zone_id: string | null;
  shift: ShiftType;
  is_captain: boolean;
  is_ticketeg_trained: boolean;
  has_car: boolean;
  attends_friday: boolean;
  arrives_early: boolean;
  diet_note: string;
  lunch_batch: string;
  lunch_relief_note: string;
  active: boolean;
}

export interface AlertResponse {
  alert_id: string;
  user_id: string;
  response_status: 'en_camino' | 'en_sitio';
  responded_at: string;
  arrived_at: string | null;
}

export interface AlertItem {
  id: string;
  alert_type: AlertType;
  priority?: AlertPriority;
  incident_category: string;
  status: AlertStatus;
  created_by: string;
  target_scope: TargetScope;
  target_zone_id: string | null;
  target_user_id: string | null;
  location_zone_id: string | null;
  location_text: string;
  map_x?: number | null;
  map_y?: number | null;
  needed_count: number;
  message: string;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_note: string;
  created_at: string;
}

export interface ReassignmentItem {
  id: string;
  user_id: string;
  from_zone_id: string | null;
  to_zone_id: string;
  from_shift: string;
  to_shift: string;
  note: string;
  reassigned_by: string;
  confirmed_at: string | null;
  created_at: string;
}

export interface TaskTemplate {
  id: string;
  zone_id: string;
  phase: 'pre_evento' | 'apertura' | 'evento' | 'cierre';
  title: string;
  description: string;
  sort_order: number;
}

export interface TaskCompletion {
  user_id: string;
  task_template_id: string;
  completed_at: string;
}

export interface ScheduleItem {
  id: string;
  track: ScheduleTrack;
  event_day: string;
  start_time: string;
  end_time: string;
  title: string;
  speaker: string;
  org: string;
  category: string;
  is_sponsor_priority: boolean;
  notes: string;
  details?: string;
  image_url?: string;
  sort_order: number;
}

export interface DynamicItem {
  id: string;
  code: string;
  title: string;
  badge: string;
  description: string;
  details?: string;
  image_url?: string;
  props: string[];
  sort_order: number;
  active: boolean;
}

export interface DynamicSuggestion {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: 'nueva' | 'aprobada' | 'descartada';
  created_at: string;
}

export interface DirectoryEntry {
  id: string;
  category: 'sponsor' | 'speaker' | 'influencer' | 'community' | 'logistics';
  name: string;
  subtitle: string;
  zone_id: string | null;
  stand_code: string;
  summary: string;
  highlight: string;
  social_handle: string;
  maps_url?: string;
  details?: string;
  image_url?: string;
  sort_order: number;
}

export interface OpsInitialData {
  currentUserId: string;
  settings: AppSettings;
  zones: Zone[];
  profiles: Profile[];
  alerts: AlertItem[];
  alertResponses: AlertResponse[];
  reassignments: ReassignmentItem[];
  taskTemplates: TaskTemplate[];
  taskCompletions: TaskCompletion[];
  scheduleItems: ScheduleItem[];
  dynamics: DynamicItem[];
  suggestions: DynamicSuggestion[];
  directory: DirectoryEntry[];
}
