import { z } from 'zod';
import type { PresenceStatus } from '@/lib/types/ops';

export const PRESENCE_STATUSES: PresenceStatus[] = [
  'sin_llegar',
  'en_puesto',
  'en_movimiento',
  'en_almuerzo',
  'fuera_otro',
];

export const PRESENCE_INFO: Record<
  PresenceStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    insideVenue: boolean;
    colorVar: string;
  }
> = {
  sin_llegar: {
    label: 'Sin llegar',
    shortLabel: 'Sin llegar',
    description: 'Aún no realizó check-in en Fexpocruz.',
    insideVenue: false,
    colorVar: 'var(--text-muted)',
  },
  en_puesto: {
    label: 'En puesto (Dentro Fexpocruz)',
    shortLabel: 'En puesto',
    description: 'Activo dentro del Pabellón Brasil en tu célula asignada.',
    insideVenue: true,
    colorVar: 'var(--status-ok)',
  },
  en_movimiento: {
    label: 'En movimiento / Relevo (Dentro)',
    shortLabel: 'En relevo',
    description: 'Atendiendo una alerta, repartiendo hidratación o en relevo.',
    insideVenue: true,
    colorVar: 'var(--accent-live)',
  },
  en_almuerzo: {
    label: 'En almuerzo (Fuera · Restaurante)',
    shortLabel: 'Almuerzo',
    description: 'Fuera de Fexpocruz en tu tanda de almuerzo en el restaurante aliado.',
    insideVenue: false,
    colorVar: 'var(--status-out)',
  },
  fuera_otro: {
    label: 'Fuera de Fexpocruz (Otro)',
    shortLabel: 'Fuera',
    description: 'Salida temporal (mandado, agua, emergencia). Requiere motivo obligatorio.',
    insideVenue: false,
    colorVar: 'var(--status-danger)',
  },
};

export const updatePresenceSchema = z
  .object({
    targetUserId: z.string().uuid().optional(),
    status: z.enum(['sin_llegar', 'en_puesto', 'en_movimiento', 'en_almuerzo', 'fuera_otro']),
    reason: z.string().trim().max(160).optional().default(''),
  })
  .refine(
    (data) => data.status !== 'fuera_otro' || data.reason.trim().length >= 3,
    {
      message: 'Debes indicar un motivo breve (mínimo 3 caracteres) al salir de Fexpocruz.',
      path: ['reason'],
    }
  );

export function isInsideVenue(status: PresenceStatus): boolean {
  return PRESENCE_INFO[status].insideVenue;
}
