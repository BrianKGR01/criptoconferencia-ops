import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentProfile } from '@/lib/auth/session';
import { isInsideVenue, updatePresenceSchema } from '@/lib/presence/rules';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function PATCH(req: NextRequest) {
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

  const parsed = updatePresenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Estado de presencia inválido.' },
      { status: 400 }
    );
  }

  const { status, reason, targetUserId } = parsed.data;
  const effectiveTargetId = targetUserId ?? actor.id;
  const isOverride = effectiveTargetId !== actor.id;

  if (isOverride && actor.role !== 'admin') {
    return NextResponse.json(
      { error: 'Solo un administrador puede cambiar la presencia de otro voluntario.' },
      { status: 403 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: currentTarget } = await admin
    .from('profiles')
    .select('id, presence_status, checked_in_at')
    .eq('id', effectiveTargetId)
    .single();

  if (!currentTarget) {
    return NextResponse.json({ error: 'Voluntario no encontrado.' }, { status: 404 });
  }

  const nowIso = new Date().toISOString();
  const prevInside = isInsideVenue(currentTarget.presence_status);
  const nextInside = isInsideVenue(status);

  const patch: Record<string, unknown> = {
    presence_status: status,
    presence_reason: status === 'fuera_otro' ? reason.trim() : '',
    updated_at: nowIso,
  };

  if (nextInside && !currentTarget.checked_in_at) {
    patch.checked_in_at = nowIso;
  }
  if (!nextInside && status !== 'sin_llegar') {
    patch.left_venue_at = nowIso;
  }
  if (nextInside && !prevInside && currentTarget.presence_status !== 'sin_llegar') {
    patch.returned_venue_at = nowIso;
  }

  const { data: updated, error } = await admin
    .from('profiles')
    .update(patch)
    .eq('id', effectiveTargetId)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (isOverride) {
    await admin.from('audit_logs').insert({
      actor_id: actor.id,
      action: 'admin_presence_override',
      entity_type: 'profile',
      entity_id: effectiveTargetId,
      payload: { from: currentTarget.presence_status, to: status, reason },
    });
  }

  return NextResponse.json({ ok: true, profile: updated });
}
