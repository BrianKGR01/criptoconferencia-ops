import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const subSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(6),
  }),
});

export async function POST(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = subSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Suscripción push inválida.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { error } = await admin.from('push_subscriptions').upsert(
    {
      user_id: actor.id,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      user_agent: req.headers.get('user-agent') || '',
    },
    { onConflict: 'endpoint' }
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });

  let body: { endpoint?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const admin = createAdminSupabaseClient();
  let query = admin.from('push_subscriptions').delete().eq('user_id', actor.id);
  if (body.endpoint) query = query.eq('endpoint', body.endpoint);
  await query;

  return NextResponse.json({ ok: true });
}
