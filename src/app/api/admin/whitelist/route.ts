import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { emailSchema } from '@/lib/auth/pin';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const upsertEntrySchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().max(100).optional().default(''),
  assignedRole: z.enum(['admin', 'capitan', 'voluntario', 'marketing']).optional().default('voluntario'),
  assignedZoneId: z.string().regex(/^Z[0-8]$/).nullable().optional().default(null),
  shift: z.enum(['AM', 'PM', 'Jornada', 'Pico']).optional().default('Jornada'),
  isCaptain: z.boolean().optional().default(false),
  isTicketegTrained: z.boolean().optional().default(false),
  hasCar: z.boolean().optional().default(false),
  attendsFriday: z.boolean().optional().default(false),
  arrivesEarly: z.boolean().optional().default(false),
  dietNote: z.string().trim().max(120).optional().default(''),
  lunchBatch: z
    .enum(['', 'Tanda 1 (12:00)', 'Tanda 2 (12:40)', 'Tanda 3 (13:20)'])
    .optional()
    .default(''),
  lunchReliefNote: z.string().trim().max(120).optional().default(''),
  active: z.boolean().optional().default(true),
});

const bulkImportSchema = z.object({
  bulkText: z.string().min(3),
  defaultZoneId: z.string().regex(/^Z[0-8]$/).nullable().optional().default(null),
  defaultRole: z.enum(['admin', 'capitan', 'voluntario', 'marketing']).optional().default('voluntario'),
});

async function requireAdmin() {
  const actor = await getCurrentProfile();
  if (!actor || actor.role !== 'admin') return null;
  return actor;
}

export async function GET() {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from('whitelist_entries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ entries: data ?? [] });
}

export async function POST(req: NextRequest) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();

  // Modo carga masiva (pegar lista de correos separados por coma o salto de línea)
  if (typeof body.bulkText === 'string') {
    const parsedBulk = bulkImportSchema.safeParse(body);
    if (!parsedBulk.success) {
      return NextResponse.json({ error: 'Lista de correos inválida.' }, { status: 400 });
    }
    const rawTokens = parsedBulk.data.bulkText
      .split(/[\n,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const validEmails = Array.from(
      new Set(rawTokens.filter((t) => emailSchema.safeParse(t).success))
    );
    if (validEmails.length === 0) {
      return NextResponse.json({ error: 'No se encontraron correos válidos en el texto.' }, { status: 400 });
    }

    const rows = validEmails.map((email) => ({
      email,
      assigned_role: parsedBulk.data.defaultRole,
      assigned_zone_id: parsedBulk.data.defaultZoneId,
      shift: 'Jornada',
      active: true,
      invited_by: actor.id,
      updated_at: new Date().toISOString(),
    }));

    const { data, error } = await admin
      .from('whitelist_entries')
      .upsert(rows, { onConflict: 'email' })
      .select('*');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, count: data?.length ?? 0, entries: data ?? [] }, { status: 201 });
  }

  // Modo individual
  const parsed = upsertEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Datos inválidos.' },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const effectiveRole = v.isCaptain && v.assignedRole === 'voluntario' ? 'capitan' : v.assignedRole;

  const { data: entry, error } = await admin
    .from('whitelist_entries')
    .upsert(
      {
        email: v.email,
        full_name: v.fullName,
        assigned_role: effectiveRole,
        assigned_zone_id: v.assignedZoneId,
        shift: v.shift,
        is_captain: v.isCaptain || effectiveRole === 'capitan',
        is_ticketeg_trained: v.isTicketegTrained,
        has_car: v.hasCar,
        attends_friday: v.attendsFriday,
        arrives_early: v.arrivesEarly,
        diet_note: v.dietNote,
        lunch_batch: v.lunchBatch,
        lunch_relief_note: v.lunchReliefNote,
        active: v.active,
        invited_by: actor.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' }
    )
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Sincronizar también en profiles si el voluntario ya completó su primer ingreso
  await admin
    .from('profiles')
    .update({
      full_name: v.fullName || undefined,
      role: effectiveRole,
      zone_id: v.assignedZoneId,
      shift: v.shift,
      is_captain: v.isCaptain || effectiveRole === 'capitan',
      is_ticketeg_trained: v.isTicketegTrained,
      has_car: v.hasCar,
      diet_note: v.dietNote,
      lunch_batch: v.lunchBatch,
      lunch_relief_note: v.lunchReliefNote,
      updated_at: new Date().toISOString(),
    })
    .eq('email', v.email);

  return NextResponse.json({ ok: true, entry }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'Solo administradores.' }, { status: 403 });

  const email = req.nextUrl.searchParams.get('email')?.trim().toLowerCase();
  if (!email) return NextResponse.json({ error: 'Falta email.' }, { status: 400 });
  if (email === actor.email) {
    return NextResponse.json({ error: 'No puedes desactivar tu propia cuenta Admin.' }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { error } = await admin
    .from('whitelist_entries')
    .update({ active: false, updated_at: new Date().toISOString() })
    .eq('email', email);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
