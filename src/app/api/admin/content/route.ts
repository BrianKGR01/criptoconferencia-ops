import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const entitySchema = z.enum(['schedule_items', 'zones', 'dynamics', 'directory_entries']);

const patchSchema = z.object({
  entity: entitySchema,
  id: z.string().min(1),
  data: z.record(z.string(), z.unknown()),
});

const createSchema = z.object({
  entity: z.enum(['schedule_items', 'dynamics', 'directory_entries']),
  data: z.record(z.string(), z.unknown()),
});

const ALLOWED_FIELDS: Record<z.infer<typeof entitySchema>, string[]> = {
  schedule_items: [
    'track',
    'event_day',
    'start_time',
    'end_time',
    'title',
    'speaker',
    'org',
    'category',
    'is_sponsor_priority',
    'notes',
    'details',
    'image_url',
    'sort_order',
  ],
  zones: [
    'name',
    'short_name',
    'location',
    'staff_target',
    'shift_note',
    'access_rule',
    'golden_rule',
    'bullets',
    'details',
    'image_url',
  ],
  dynamics: ['code', 'title', 'badge', 'description', 'details', 'image_url', 'props', 'active'],
  directory_entries: [
    'category',
    'name',
    'subtitle',
    'zone_id',
    'stand_code',
    'summary',
    'highlight',
    'social_handle',
    'maps_url',
    'details',
    'image_url',
  ],
};

function sanitizePayload(entity: z.infer<typeof entitySchema>, raw: Record<string, unknown>) {
  const allowed = new Set(ALLOWED_FIELDS[entity]);
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (allowed.has(k)) clean[k] = v;
  }
  return clean;
}

async function requireAdmin() {
  const actor = await getCurrentProfile();
  if (!actor || actor.role !== 'admin') return null;
  return actor;
}

export async function PATCH(req: NextRequest) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos de actualización inválidos.' }, { status: 400 });
  }

  const { entity, id, data } = parsed.data;
  const clean = sanitizePayload(entity, data);
  if (Object.keys(clean).length === 0) {
    return NextResponse.json({ error: 'No hay campos editables.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: updated, error } = await admin
    .from(entity)
    .update(clean)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: `admin_edit_${entity}`,
    entity_type: entity,
    entity_id: id,
    payload: clean,
  });

  return NextResponse.json({ ok: true, item: updated });
}

export async function POST(req: NextRequest) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos para crear registro.' }, { status: 400 });
  }

  const { entity, data } = parsed.data;
  const clean = sanitizePayload(entity, data);

  const admin = createAdminSupabaseClient();
  const { data: created, error } = await admin
    .from(entity)
    .insert(clean)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: `admin_create_${entity}`,
    entity_type: entity,
    entity_id: String(created.id),
    payload: clean,
  });

  return NextResponse.json({ ok: true, item: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });

  const entityRaw = req.nextUrl.searchParams.get('entity');
  const id = req.nextUrl.searchParams.get('id');
  const parsedEntity = z.enum(['schedule_items', 'dynamics', 'directory_entries']).safeParse(entityRaw);
  if (!parsedEntity.success || !id) {
    return NextResponse.json({ error: 'Parámetros inválidos.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { error } = await admin.from(parsedEntity.data).delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from('audit_logs').insert({
    actor_id: actor.id,
    action: `admin_delete_${parsedEntity.data}`,
    entity_type: parsedEntity.data,
    entity_id: id,
    payload: {},
  });

  return NextResponse.json({ ok: true });
}
