import { createServerSupabaseClient } from '@/lib/supabase/server';
import type {
  AlertItem,
  AlertResponse,
  AppSettings,
  DirectoryEntry,
  DynamicItem,
  DynamicSuggestion,
  OpsInitialData,
  Profile,
  ReassignmentItem,
  ScheduleItem,
  TaskCompletion,
  TaskTemplate,
  Zone,
} from '@/lib/types/ops';

export async function loadInitialOpsData(currentUserId: string): Promise<OpsInitialData> {
  const supabase = await createServerSupabaseClient();

  const [
    settingsRes,
    zonesRes,
    profilesRes,
    alertsRes,
    responsesRes,
    reassignmentsRes,
    templatesRes,
    completionsRes,
    scheduleRes,
    dynamicsRes,
    suggestionsRes,
    directoryRes,
  ] = await Promise.all([
    supabase.from('app_settings').select('*').eq('id', 1).single(),
    supabase.from('zones').select('*').order('sort_order', { ascending: true }),
    supabase.from('profiles').select('*').order('nickname', { ascending: true }),
    supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(80),
    supabase.from('alert_responses').select('*'),
    supabase.from('reassignments').select('*').order('created_at', { ascending: false }).limit(60),
    supabase.from('task_templates').select('*').order('sort_order', { ascending: true }),
    supabase.from('task_completions').select('*'),
    supabase
      .from('schedule_items')
      .select('*')
      .order('event_day', { ascending: true })
      .order('start_time', { ascending: true }),
    supabase.from('dynamics').select('*').eq('active', true).order('sort_order', { ascending: true }),
    supabase
      .from('dynamic_suggestions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('directory_entries').select('*').order('sort_order', { ascending: true }),
  ]);

  const fallbackSettings: AppSettings = {
    id: 1,
    event_name: 'Cripto Conferencia 2026',
    edition_label: '7ª Edición',
    event_date: '2026-12-12',
    suggestions_enabled: true,
    captains_can_reassign: false,
    contact_kevin_label: 'Kevin (Líder Voluntarios)',
    contact_kevin_phone: '',
    contact_robson_label: 'Robson (Co-Líder Voluntarios)',
    contact_robson_phone: '',
    security_note: '2 Guardias en sede · Los voluntarios nunca confrontan; escalan de inmediato.',
    restaurant_name: 'Restaurante Aliado (Afuera, cerca de Fexpocruz)',
    restaurant_maps_url: '',
  };

  return {
    currentUserId,
    settings: (settingsRes.data as AppSettings | null) ?? fallbackSettings,
    zones: (zonesRes.data as Zone[] | null) ?? [],
    profiles: (profilesRes.data as Profile[] | null) ?? [],
    alerts: (alertsRes.data as AlertItem[] | null) ?? [],
    alertResponses: (responsesRes.data as AlertResponse[] | null) ?? [],
    reassignments: (reassignmentsRes.data as ReassignmentItem[] | null) ?? [],
    taskTemplates: (templatesRes.data as TaskTemplate[] | null) ?? [],
    taskCompletions: (completionsRes.data as TaskCompletion[] | null) ?? [],
    scheduleItems: (scheduleRes.data as ScheduleItem[] | null) ?? [],
    dynamics: (dynamicsRes.data as DynamicItem[] | null) ?? [],
    suggestions: (suggestionsRes.data as DynamicSuggestion[] | null) ?? [],
    directory: (directoryRes.data as DirectoryEntry[] | null) ?? [],
  };
}
