import { NextResponse, type NextRequest } from 'next/server';
import { bulkReassignSchema, canExecuteReassignment } from '@/lib/alerts/rules';
import { getCurrentProfile } from '@/lib/auth/session';
import { sendWebPushNotification } from '@/lib/push/sender';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = bulkReassignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Datos de reasignación inválidos.' },
      { status: 400 }
    );
  }

  const { userIds, toZoneId, toShift, note } = parsed.data;
  const admin = createAdminSupabaseClient();

  const [{ data: settings }, { data: targets }] = await Promise.all([
    admin.from('app_settings').select('captains_can_reassign').eq('id', 1).single(),
    admin.from('profiles').select('id, zone_id, shift').in('id', userIds),
  ]);

  if (!targets || targets.length === 0) {
    return NextResponse.json({ error: 'No se encontraron los voluntarios seleccionados.' }, { status: 404 });
  }

  const allowed = canExecuteReassignment({
    actorRole: actor.role,
    actorZoneId: actor.zone_id,
    captainsCanReassign: Boolean(settings?.captains_can_reassign),
    targetCurrentZones: targets.map((t) => t.zone_id),
  });

  if (!allowed) {
    return NextResponse.json(
      { error: 'No tienes permiso para reasignar a estos voluntarios.' },
      { status: 403 }
    );
  }

  const rows = targets.map((t) => ({
    user_id: t.id,
    from_zone_id: t.zone_id,
    to_zone_id: toZoneId,
    from_shift: t.shift,
    to_shift: toShift ?? t.shift,
    note,
    reassigned_by: actor.id,
  }));

  const { data: inserted, error: insErr } = await admin
    .from('reassignments')
    .insert(rows)
    .select('*');

  if (insErr) {
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  // Actualizar perfil de los voluntarios movidos
  const updatePayload: Record<string, unknown> = {
    zone_id: toZoneId,
    updated_at: new Date().toISOString(),
  };
  if (toShift) updatePayload.shift = toShift;

  await admin.from('profiles').update(updatePayload).in('id', userIds);

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: 'bulk_reassignment',
    entity_type: 'reassignment',
    entity_id: toZoneId,
    payload: { userIds, toZoneId, toShift: toShift ?? null, note },
  });

  void sendWebPushNotification(
    {
      title: `📍 Cambio de puesto → ${toZoneId}`,
      body: note || `Fuiste reasignado a ${toZoneId}${toShift ? ` (Turno ${toShift})` : ''}. Toca para confirmar.`,
      url: '/?tab=mapa',
      tag: `reassign-${toZoneId}`,
    },
    userIds
  );

  return NextResponse.json({ ok: true, reassignments: inserted }, { status: 201 });
}
