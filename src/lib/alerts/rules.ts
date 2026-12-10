import { z } from 'zod';
import type { AlertItem, AlertType, UserRole } from '@/lib/types/ops';

export const createAlertSchema = z.object({
  alertType: z.enum(['urgent_call', 'support_request', 'incident']),
  incidentCategory: z
    .enum(['', 'seguridad', 'tecnico', 'medico', 'logistica', 'relevo', 'agua'])
    .optional()
    .default(''),
  targetScope: z.enum(['all', 'zone', 'user']).optional().default('all'),
  targetZoneId: z
    .string()
    .regex(/^Z[1-8]$/)
    .nullable()
    .optional()
    .default(null),
  targetUserId: z.string().uuid().nullable().optional().default(null),
  locationZoneId: z
    .string()
    .regex(/^Z[1-8]$/)
    .nullable()
    .optional()
    .default(null),
  locationText: z.string().trim().max(120).optional().default(''),
  neededCount: z.number().int().min(1).max(30).optional().default(1),
  message: z.string().trim().min(2, 'Describe brevemente lo que necesitas.').max(280),
});

export const respondAlertSchema = z.object({
  responseStatus: z.enum(['en_camino', 'en_sitio']).optional().default('en_camino'),
});

export const resolveAlertSchema = z.object({
  resolutionNote: z.string().trim().max(240).optional().default(''),
});

export const bulkReassignSchema = z.object({
  userIds: z.array(z.string().uuid()).min(1, 'Selecciona al menos 1 voluntario.'),
  toZoneId: z.string().regex(/^Z[1-8]$/, 'Célula destino inválida.'),
  toShift: z.enum(['AM', 'PM', 'Jornada', 'Pico']).optional(),
  note: z.string().trim().max(200).optional().default(''),
});

export function canCreateAlert(role: UserRole, alertType: AlertType): boolean {
  if (alertType === 'urgent_call') {
    return role === 'admin' || role === 'capitan';
  }
  return true;
}

export function canResolveAlert(
  actorId: string,
  actorRole: UserRole,
  alert: Pick<AlertItem, 'created_by' | 'status'>
): boolean {
  if (alert.status === 'resuelta') return false;
  return actorRole === 'admin' || alert.created_by === actorId;
}

export function canExecuteReassignment(params: {
  actorRole: UserRole;
  actorZoneId: string | null;
  captainsCanReassign: boolean;
  targetCurrentZones: Array<string | null>;
}): boolean {
  if (params.actorRole === 'admin') return true;
  if (params.actorRole === 'capitan' && params.captainsCanReassign && params.actorZoneId) {
    return params.targetCurrentZones.every((z) => z === params.actorZoneId);
  }
  return false;
}

export function buildWhatsAppAlertText(alert: AlertItem, creatorLabel: string): string {
  const loc = [alert.location_zone_id, alert.location_text].filter(Boolean).join(' · ') || 'Pabellón Brasil';
  const typeTag =
    alert.alert_type === 'urgent_call'
      ? 'URGENTE'
      : alert.alert_type === 'incident'
        ? `INCIDENTE (${alert.incident_category || 'General'})`
        : 'APOYO / RELEVO';
  return `[${typeTag} · CriptoConf Ops]\nUbicación: ${loc}\nEmisor: ${creatorLabel}\nDetalle: ${alert.message}\n(Responder "Ya voy" en la app)`;
}
