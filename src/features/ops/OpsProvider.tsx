'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { triggerAlertSignal } from '@/lib/audio/alertSound';
import { createClient } from '@/lib/supabase/client';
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

const OFFLINE_CACHE_KEY = 'cc-ops-snapshot-v1';

interface OpsContextValue {
  currentUserId: string;
  me: Profile;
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
  connectionState: 'live' | 'reconnecting' | 'offline';
  refreshAll: () => Promise<void>;
  setProfiles: React.Dispatch<React.SetStateAction<Profile[]>>;
  setAlerts: React.Dispatch<React.SetStateAction<AlertItem[]>>;
  setAlertResponses: React.Dispatch<React.SetStateAction<AlertResponse[]>>;
  setReassignments: React.Dispatch<React.SetStateAction<ReassignmentItem[]>>;
  setTaskCompletions: React.Dispatch<React.SetStateAction<TaskCompletion[]>>;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  setSuggestions: React.Dispatch<React.SetStateAction<DynamicSuggestion[]>>;
  setZones: React.Dispatch<React.SetStateAction<Zone[]>>;
  setScheduleItems: React.Dispatch<React.SetStateAction<ScheduleItem[]>>;
  setDynamics: React.Dispatch<React.SetStateAction<DynamicItem[]>>;
  setDirectory: React.Dispatch<React.SetStateAction<DirectoryEntry[]>>;
}

const OpsContext = createContext<OpsContextValue | null>(null);

export function OpsProvider({
  initial,
  children,
}: {
  initial: OpsInitialData;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [zones, setZones] = useState<Zone[]>(initial.zones);
  const [profiles, setProfiles] = useState<Profile[]>(initial.profiles);
  const [alerts, setAlerts] = useState<AlertItem[]>(initial.alerts);
  const [alertResponses, setAlertResponses] = useState<AlertResponse[]>(initial.alertResponses);
  const [reassignments, setReassignments] = useState<ReassignmentItem[]>(initial.reassignments);
  const [taskTemplates] = useState<TaskTemplate[]>(initial.taskTemplates);
  const [taskCompletions, setTaskCompletions] = useState<TaskCompletion[]>(initial.taskCompletions);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(initial.scheduleItems);
  const [dynamics, setDynamics] = useState<DynamicItem[]>(initial.dynamics);
  const [suggestions, setSuggestions] = useState<DynamicSuggestion[]>(initial.suggestions);
  const [directory, setDirectory] = useState<DirectoryEntry[]>(initial.directory);
  const [connectionState, setConnectionState] = useState<'live' | 'reconnecting' | 'offline'>('live');

  // Guardar snapshot ligero en localStorage para lectura de respaldo si cae señal en Fexpocruz
  useEffect(() => {
    try {
      localStorage.setItem(
        OFFLINE_CACHE_KEY,
        JSON.stringify({
          savedAt: new Date().toISOString(),
          zones,
          scheduleItems,
          dynamics,
          directory,
          settings,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [zones, scheduleItems, dynamics, directory, settings]);

  const refreshAll = useCallback(async () => {
    const supabase = createClient();
    const [pRes, aRes, rRes, reasRes, tcRes, sRes, sugRes, zRes, schRes, dynRes, dirRes] =
      await Promise.all([
        supabase.from('profiles').select('*').order('nickname', { ascending: true }),
        supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(80),
        supabase.from('alert_responses').select('*'),
        supabase.from('reassignments').select('*').order('created_at', { ascending: false }).limit(60),
        supabase.from('task_completions').select('*'),
        supabase.from('app_settings').select('*').eq('id', 1).single(),
        supabase.from('dynamic_suggestions').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('zones').select('*').order('sort_order', { ascending: true }),
        supabase.from('schedule_items').select('*').order('event_day', { ascending: true }).order('start_time', { ascending: true }),
        supabase.from('dynamics').select('*').order('sort_order', { ascending: true }),
        supabase.from('directory_entries').select('*').order('sort_order', { ascending: true }),
      ]);

    if (pRes.data) setProfiles(pRes.data as Profile[]);
    if (aRes.data) setAlerts(aRes.data as AlertItem[]);
    if (rRes.data) setAlertResponses(rRes.data as AlertResponse[]);
    if (reasRes.data) setReassignments(reasRes.data as ReassignmentItem[]);
    if (tcRes.data) setTaskCompletions(tcRes.data as TaskCompletion[]);
    if (sRes.data) setSettings(sRes.data as AppSettings);
    if (sugRes.data) setSuggestions(sugRes.data as DynamicSuggestion[]);
    if (zRes.data) setZones(zRes.data as Zone[]);
    if (schRes.data) setScheduleItems(schRes.data as ScheduleItem[]);
    if (dynRes.data) setDynamics(dynRes.data as DynamicItem[]);
    if (dirRes.data) setDirectory(dirRes.data as DirectoryEntry[]);
  }, []);

  // Suscripción única a Supabase Realtime + detección online/offline
  useEffect(() => {
    const supabase = createClient();

    const handleOffline = () => setConnectionState('offline');
    const handleOnline = () => {
      setConnectionState('reconnecting');
      void refreshAll().then(() => setConnectionState('live'));
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    const channel = supabase
      .channel('criptoconf-ops-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const row = payload.new as AlertItem;
          setAlerts((prev) => [row, ...prev.filter((a) => a.id !== row.id)]);
          if (row.created_by !== initial.currentUserId) {
            triggerAlertSignal(row.alert_type !== 'support_request');
          }
        } else if (payload.eventType === 'UPDATE') {
          const row = payload.new as AlertItem;
          setAlerts((prev) => prev.map((a) => (a.id === row.id ? row : a)));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alert_responses' }, (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const row = payload.new as AlertResponse;
          setAlertResponses((prev) => {
            const exists = prev.some((r) => r.alert_id === row.alert_id && r.user_id === row.user_id);
            if (exists) {
              return prev.map((r) =>
                r.alert_id === row.alert_id && r.user_id === row.user_id ? row : r
              );
            }
            return [...prev, row];
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reassignments' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const row = payload.new as ReassignmentItem;
          setReassignments((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
          if (row.user_id === initial.currentUserId) {
            triggerAlertSignal(true);
          }
        } else if (payload.eventType === 'UPDATE') {
          const row = payload.new as ReassignmentItem;
          setReassignments((prev) => prev.map((r) => (r.id === row.id ? row : r)));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const row = payload.new as Profile;
          setProfiles((prev) => {
            const exists = prev.some((p) => p.id === row.id);
            return exists ? prev.map((p) => (p.id === row.id ? row : p)) : [...prev, row];
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_completions' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const row = payload.new as TaskCompletion;
          setTaskCompletions((prev) => {
            const exists = prev.some(
              (c) => c.user_id === row.user_id && c.task_template_id === row.task_template_id
            );
            return exists ? prev : [...prev, row];
          });
        } else if (payload.eventType === 'DELETE') {
          const oldRow = payload.old as Partial<TaskCompletion>;
          setTaskCompletions((prev) =>
            prev.filter(
              (c) =>
                !(
                  c.user_id === oldRow.user_id && c.task_template_id === oldRow.task_template_id
                )
            )
          );
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'app_settings' }, (payload) => {
        setSettings(payload.new as AppSettings);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setConnectionState('live');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setConnectionState('reconnecting');
        }
      });

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      void supabase.removeChannel(channel);
    };
  }, [initial.currentUserId, refreshAll]);

  const me = useMemo<Profile>(() => {
    const found = profiles.find((p) => p.id === initial.currentUserId);
    if (found) return found;
    return (
      initial.profiles.find((p) => p.id === initial.currentUserId) ?? {
        id: initial.currentUserId,
        email: '',
        nickname: 'staff',
        full_name: 'Staff',
        role: 'voluntario',
        zone_id: null,
        shift: 'Jornada',
        is_captain: false,
        is_ticketeg_trained: false,
        has_car: false,
        diet_note: '',
        lunch_batch: '',
        lunch_relief_note: '',
        presence_status: 'sin_llegar',
        presence_reason: '',
        checked_in_at: null,
        left_venue_at: null,
        returned_venue_at: null,
        onboarding_completed: true,
      }
    );
  }, [profiles, initial.currentUserId, initial.profiles]);

  return (
    <OpsContext.Provider
      value={{
        currentUserId: initial.currentUserId,
        me,
        settings,
        zones,
        profiles,
        alerts,
        alertResponses,
        reassignments,
        taskTemplates,
        taskCompletions,
        scheduleItems,
        dynamics,
        suggestions,
        directory,
        connectionState,
        refreshAll,
        setProfiles,
        setAlerts,
        setAlertResponses,
        setReassignments,
        setTaskCompletions,
        setSettings,
        setSuggestions,
        setZones,
        setScheduleItems,
        setDynamics,
        setDirectory,
      }}
    >
      {children}
    </OpsContext.Provider>
  );
}

export function useOps(): OpsContextValue {
  const ctx = useContext(OpsContext);
  if (!ctx) throw new Error('useOps debe usarse dentro de OpsProvider');
  return ctx;
}
