import { NextResponse, type NextRequest } from 'next/server';
import { respondAlertSchema } from '@/lib/alerts/rules';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCurrentProfile();
  if (!actor) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const { id: alertId } = await context.params;
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = respondAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Estado de respuesta inválido.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: alert } = await admin
    .from('alerts')
    .select('id, status')
    .eq('id', alertId)
    .single();

  if (!alert) {
    return NextResponse.json({ error: 'Alerta no encontrada.' }, { status: 404 });
  }
  if (alert.status === 'resuelta') {
    return NextResponse.json({ error: 'Esta alerta ya fue resuelta.' }, { status: 409 });
  }

  const nowIso = new Date().toISOString();
  const { data: response, error } = await admin
    .from('alert_responses')
    .upsert(
      {
        alert_id: alertId,
        user_id: actor.id,
        response_status: parsed.data.responseStatus,
        responded_at: nowIso,
        arrived_at: parsed.data.responseStatus === 'en_sitio' ? nowIso : null,
      },
      { onConflict: 'alert_id,user_id' }
    )
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Asegurar estado 'en_atencion' (el trigger también lo hace)
  await admin
    .from('alerts')
    .update({ status: 'en_atencion' })
    .eq('id', alertId)
    .eq('status', 'abierta');

  return NextResponse.json({ ok: true, response });
}
