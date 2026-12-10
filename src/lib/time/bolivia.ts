import type { ScheduleItem } from '@/lib/types/ops';

export const BOLIVIA_TZ = 'America/La_Paz'; // UTC-4 permanente (sin DST)

export interface BoliviaClock {
  dateIso: string; // YYYY-MM-DD
  timeHm: string; // HH:MM
  minutesOfDay: number;
}

export function getBoliviaClock(now: Date = new Date()): BoliviaClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BOLIVIA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  const dateIso = `${get('year')}-${get('month')}-${get('day')}`;
  const hh = Number(get('hour'));
  const mm = Number(get('minute'));
  return {
    dateIso,
    timeHm: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    minutesOfDay: hh * 60 + mm,
  };
}

export function timeToMinutes(t: string): number {
  const [hStr, mStr] = t.split(':');
  return Number(hStr || 0) * 60 + Number(mStr || 0);
}

export function formatHm(t: string): string {
  return t.slice(0, 5);
}

export interface ActiveScheduleResult {
  current: ScheduleItem | null;
  next: ScheduleItem | null;
  statusLabel: 'en_curso' | 'proximo' | 'finalizado';
}

export function computeActiveAndNext(
  items: ScheduleItem[],
  clock: BoliviaClock
): ActiveScheduleResult {
  if (items.length === 0) {
    return { current: null, next: null, statusLabel: 'finalizado' };
  }

  const sorted = [...items].sort((a, b) => {
    if (a.event_day !== b.event_day) return a.event_day.localeCompare(b.event_day);
    return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
  });

  const current =
    sorted.find(
      (item) =>
        item.event_day === clock.dateIso &&
        clock.minutesOfDay >= timeToMinutes(item.start_time) &&
        clock.minutesOfDay < timeToMinutes(item.end_time)
    ) ?? null;

  const next =
    sorted.find((item) => {
      if (item.id === current?.id) return false;
      if (item.event_day > clock.dateIso) return true;
      if (item.event_day === clock.dateIso) {
        return timeToMinutes(item.start_time) >= clock.minutesOfDay;
      }
      return false;
    }) ?? null;

  if (current) return { current, next, statusLabel: 'en_curso' };
  if (next) return { current: null, next, statusLabel: 'proximo' };
  return { current: null, next: null, statusLabel: 'finalizado' };
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'ahora';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  return `hace ${hrs} h`;
}
