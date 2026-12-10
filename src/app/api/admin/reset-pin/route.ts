import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const resetSchema = z.object({
  userId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor || actor.role !== 'admin') {
    return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Usuario inválido.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { userId } = parsed.data;

  await admin
    .from('user_pins')
    .update({ reset_required: true, updated_at: new Date().toISOString() })
    .eq('user_id', userId);

  await admin
    .from('profiles')
    .update({ onboarding_completed: false, updated_at: new Date().toISOString() })
    .eq('id', userId);

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: 'admin_reset_pin',
    entity_type: 'profile',
    entity_id: userId,
    payload: {},
  });

  return NextResponse.json({ ok: true });
}
