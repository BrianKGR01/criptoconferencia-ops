import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const settingsSchema = z.object({
  suggestions_enabled: z.boolean().optional(),
  captains_can_reassign: z.boolean().optional(),
  contact_kevin_phone: z.string().trim().max(30).optional(),
  contact_robson_phone: z.string().trim().max(30).optional(),
  restaurant_name: z.string().trim().max(120).optional(),
  restaurant_maps_url: z.string().trim().max(300).optional(),
  security_note: z.string().trim().max(240).optional(),
});

export async function PATCH(req: NextRequest) {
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

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Configuración inválida.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: updated, error } = await admin
    .from('app_settings')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: 'update_app_settings',
    entity_type: 'app_settings',
    entity_id: '1',
    payload: parsed.data,
  });

  return NextResponse.json({ ok: true, settings: updated });
}
