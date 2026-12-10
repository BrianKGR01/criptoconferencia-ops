import { NextResponse, type NextRequest } from 'next/server';
import { canCreateAlert, createAlertSchema } from '@/lib/alerts/rules';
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

  const parsed = createAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Datos de alerta inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (!canCreateAlert(actor.role, input.alertType)) {
    return NextResponse.json(
      { error: 'Solo Administradores o Capitanes pueden emitir llamados urgentes.' },
      { status: 403 }
    );
  }

  const admin = createAdminSupabaseClient();

  // Resolver destinatario por defecto si es support_request (va a Z8 + Admins)
  const targetScope = input.alertType === 'support_request' ? 'zone' : input.targetScope;
  const targetZoneId =
    input.alertType === 'support_request' ? 'Z8' : input.targetZoneId ?? null;

  const { data: created, error } = await admin
    .from('alerts')
    .insert({
      alert_type: input.alertType,
      priority: input.priority,
      incident_category: input.incidentCategory,
      status: 'abierta',
      created_by: actor.id,
      target_scope: targetScope,
      target_zone_id: targetZoneId,
      target_user_id: input.targetUserId ?? null,
      location_zone_id: input.locationZoneId ?? actor.zone_id,
      location_text: input.locationText,
      map_x: input.mapX ?? null,
      map_y: input.mapY ?? null,
      needed_count: input.neededCount,
      message: input.message,
    })
    .select('*')
    .single();

  if (error || !created) {
    return NextResponse.json({ error: error?.message || 'No se pudo crear la alerta.' }, { status: 500 });
  }

  // Determinar destinatarios para Web Push
  let pushUserIds: string[] | undefined;
  if (created.target_scope === 'user' && created.target_user_id) {
    pushUserIds = [created.target_user_id];
  } else if (created.target_scope === 'zone' && created.target_zone_id) {
    const { data: targets } = await admin
      .from('profiles')
      .select('id')
      .or(`zone_id.eq.${created.target_zone_id},role.eq.admin`);
    pushUserIds = (targets ?? []).map((t) => t.id).filter((id) => id !== actor.id);
  } else {
    const { data: allUsers } = await admin.from('profiles').select('id');
    pushUserIds = (allUsers ?? []).map((t) => t.id).filter((id) => id !== actor.id);
  }

  const locLabel = [created.location_zone_id, created.location_text].filter(Boolean).join(' · ') || 'Pabellón Brasil';
  const titlePrefix =
    created.alert_type === 'urgent_call'
      ? `🚨 URGENTE (${created.needed_count} pers.)`
      : created.alert_type === 'incident'
        ? `⚠️ INCIDENTE · ${created.incident_category || 'Piso'}`
        : '🙋 APOYO / RELEVO';

  // Disparo asíncrono sin bloquear respuesta HTTP
  void sendWebPushNotification(
    {
      title: `${titlePrefix} — ${locLabel}`,
      body: `@${actor.nickname || actor.full_name}: ${created.message}`,
      url: '/?tab=ahora',
      tag: `alert-${created.id}`,
    },
    pushUserIds
  );

  return NextResponse.json({ ok: true, alert: created }, { status: 201 });
}
