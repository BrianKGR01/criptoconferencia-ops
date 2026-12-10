import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppAlertText,
  canCreateAlert,
  canExecuteReassignment,
  canResolveAlert,
} from '@/lib/alerts/rules';
import { isInsideVenue, updatePresenceSchema } from '@/lib/presence/rules';
import { computeActiveAndNext, getBoliviaClock } from '@/lib/time/bolivia';
import type { AlertItem, ScheduleItem } from '@/lib/types/ops';

const sampleSchedule: ScheduleItem[] = [
  {
    id: '1',
    track: 'staff',
    event_day: '2026-12-12',
    start_time: '07:00:00',
    end_time: '08:00:00',
    title: 'Briefing Staff',
    speaker: '',
    org: '',
    category: 'Staff',
    is_sponsor_priority: false,
    notes: '',
    sort_order: 1,
  },
  {
    id: '2',
    track: 'staff',
    event_day: '2026-12-12',
    start_time: '08:00:00',
    end_time: '09:00:00',
    title: 'Pico Acreditación Ticketeg',
    speaker: '',
    org: '',
    category: 'Acreditación',
    is_sponsor_priority: false,
    notes: '',
    sort_order: 2,
  },
  {
    id: '3',
    track: 'staff',
    event_day: '2026-12-12',
    start_time: '14:30:00',
    end_time: '15:15:00',
    title: 'Charla Sponsor ATC',
    speaker: 'Sponsor',
    org: 'ATC Red Enlace',
    category: 'Sponsor',
    is_sponsor_priority: true,
    notes: '',
    sort_order: 3,
  },
];

describe('Reloj Bolivia (UTC-4) y estado EN VIVO', () => {
  it('convierte UTC a hora de Bolivia correctamente (UTC-4)', () => {
    // 2026-12-12T12:30:00Z => 08:30 en Bolivia
    const clock = getBoliviaClock(new Date('2026-12-12T12:30:00Z'));
    expect(clock.dateIso).toBe('2026-12-12');
    expect(clock.timeHm).toBe('08:30');
    expect(clock.minutesOfDay).toBe(510);
  });

  it('detecta bloque en curso y siguiente bloque', () => {
    const res = computeActiveAndNext(sampleSchedule, {
      dateIso: '2026-12-12',
      timeHm: '08:25',
      minutesOfDay: 8 * 60 + 25,
    });
    expect(res.statusLabel).toBe('en_curso');
    expect(res.current?.id).toBe('2');
    expect(res.next?.id).toBe('3');
  });

  it('detecta próximo bloque antes de iniciar el evento', () => {
    const res = computeActiveAndNext(sampleSchedule, {
      dateIso: '2026-12-11',
      timeHm: '18:00',
      minutesOfDay: 18 * 60,
    });
    expect(res.statusLabel).toBe('proximo');
    expect(res.current).toBeNull();
    expect(res.next?.id).toBe('1');
  });

  it('marca jornada completada al finalizar todos los bloques', () => {
    const res = computeActiveAndNext(sampleSchedule, {
      dateIso: '2026-12-12',
      timeHm: '20:00',
      minutesOfDay: 20 * 60,
    });
    expect(res.statusLabel).toBe('finalizado');
    expect(res.current).toBeNull();
    expect(res.next).toBeNull();
  });
});

describe('Reglas de Presencia (Dentro/Fuera Fexpocruz)', () => {
  it('rechaza fuera_otro sin motivo breve (CA-02.1)', () => {
    const bad = updatePresenceSchema.safeParse({ status: 'fuera_otro', reason: '' });
    expect(bad.success).toBe(false);

    const short = updatePresenceSchema.safeParse({ status: 'fuera_otro', reason: 'hi' });
    expect(short.success).toBe(false);
  });

  it('acepta fuera_otro con motivo >= 3 caracteres y permite en_almuerzo sin motivo', () => {
    const okOut = updatePresenceSchema.safeParse({
      status: 'fuera_otro',
      reason: 'Comprar agua para Z1',
    });
    expect(okOut.success).toBe(true);

    const okLunch = updatePresenceSchema.safeParse({ status: 'en_almuerzo', reason: '' });
    expect(okLunch.success).toBe(true);
  });

  it('distingue correctamente estados dentro vs fuera de Fexpocruz', () => {
    expect(isInsideVenue('en_puesto')).toBe(true);
    expect(isInsideVenue('en_movimiento')).toBe(true);
    expect(isInsideVenue('en_almuerzo')).toBe(false);
    expect(isInsideVenue('fuera_otro')).toBe(false);
    expect(isInsideVenue('sin_llegar')).toBe(false);
  });
});

describe('Reglas de Alertas y Reasignación Dinámica', () => {
  it('restringe urgent_call a Admin y Capitán, pero permite support_request e incident a todos', () => {
    expect(canCreateAlert('admin', 'urgent_call')).toBe(true);
    expect(canCreateAlert('capitan', 'urgent_call')).toBe(true);
    expect(canCreateAlert('voluntario', 'urgent_call')).toBe(false);
    expect(canCreateAlert('voluntario', 'support_request')).toBe(true);
    expect(canCreateAlert('marketing', 'incident')).toBe(true);
  });

  it('solo el creador o Admin puede resolver una alerta abierta (CA-03.2)', () => {
    const openAlert = { created_by: 'user-a', status: 'abierta' } as Pick<
      AlertItem,
      'created_by' | 'status'
    >;
    expect(canResolveAlert('user-b', 'voluntario', openAlert)).toBe(false);
    expect(canResolveAlert('user-b', 'capitan', openAlert)).toBe(false);
    expect(canResolveAlert('user-a', 'voluntario', openAlert)).toBe(true);
    expect(canResolveAlert('user-admin', 'admin', openAlert)).toBe(true);
    expect(canResolveAlert('user-admin', 'admin', { ...openAlert, status: 'resuelta' })).toBe(
      false
    );
  });

  it('aplica el interruptor captains_can_reassign (CA-04.2)', () => {
    expect(
      canExecuteReassignment({
        actorRole: 'admin',
        actorZoneId: null,
        captainsCanReassign: false,
        targetCurrentZones: ['Z1', 'Z2'],
      })
    ).toBe(true);

    expect(
      canExecuteReassignment({
        actorRole: 'capitan',
        actorZoneId: 'Z1',
        captainsCanReassign: false,
        targetCurrentZones: ['Z1'],
      })
    ).toBe(false);

    expect(
      canExecuteReassignment({
        actorRole: 'capitan',
        actorZoneId: 'Z1',
        captainsCanReassign: true,
        targetCurrentZones: ['Z1', 'Z1'],
      })
    ).toBe(true);

    expect(
      canExecuteReassignment({
        actorRole: 'capitan',
        actorZoneId: 'Z1',
        captainsCanReassign: true,
        targetCurrentZones: ['Z1', 'Z2'],
      })
    ).toBe(false);
  });

  it('arma el texto estructurado de fallback para WhatsApp', () => {
    const text = buildWhatsAppAlertText(
      {
        id: 'a1',
        alert_type: 'incident',
        incident_category: 'seguridad',
        target_scope: 'all',
        target_zone_id: null,
        target_user_id: null,
        location_zone_id: 'Z4',
        location_text: 'Puerta Backstage',
        needed_count: 1,
        message: 'Asistente sin manilla VIP insiste en entrar',
        status: 'abierta',
        created_by: 'u1',
        created_at: new Date().toISOString(),
        resolved_by: null,
        resolved_at: null,
        resolution_note: '',
      },
      '@kevin'
    );
    expect(text).toContain('INCIDENTE (seguridad)');
    expect(text).toContain('Z4 · Puerta Backstage');
    expect(text).toContain('@kevin');
  });
});
