import { NextResponse, type NextRequest } from 'next/server';
import { canResolveAlert, resolveAlertSchema } from '@/lib/alerts/rules';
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

  const parsed = resolveAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Nota de cierre inválida.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: alert } = await admin
    .from('alerts')
    .select('id, created_by, status')
    .eq('id', alertId)
    .single();

  if (!alert) {
    return NextResponse.json({ error: 'Alerta no encontrada.' }, { status: 404 });
  }

  if (!canResolveAlert(actor.id, actor.role, alert)) {
    return NextResponse.json(
      { error: 'Solo quien creó la alerta o un Administrador puede marcarla como resuelta.' },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error } = await admin
    .from('alerts')
    .update({
      status: 'resuelta',
      resolved_by: actor.id,
      resolved_at: nowIso,
      resolution_note: parsed.data.resolutionNote,
    })
    .eq('id', alertId)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: 'resolve_alert',
    entity_type: 'alert',
    entity_id: alertId,
    payload: { resolution_note: parsed.data.resolutionNote },
  });

  return NextResponse.json({ ok: true, alert: updated });
}
