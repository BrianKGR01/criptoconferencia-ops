import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getCurrentProfile();
  if (!actor) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();

  const { data: row } = await admin
    .from('reassignments')
    .select('id, user_id')
    .eq('id', id)
    .single();

  if (!row) {
    return NextResponse.json({ error: 'Reasignación no encontrada.' }, { status: 404 });
  }
  if (row.user_id !== actor.id && actor.role !== 'admin') {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
  }

  const { data: updated, error } = await admin
    .from('reassignments')
    .update({ confirmed_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, reassignment: updated });
}
