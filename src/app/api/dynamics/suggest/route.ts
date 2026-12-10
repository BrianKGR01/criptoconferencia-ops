import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const suggestSchema = z.object({
  title: z.string().trim().min(3, 'Escribe un título corto (mín. 3 caracteres).').max(90),
  description: z.string().trim().min(5, 'Describe brevemente tu idea (mín. 5 caracteres).').max(400),
});

export async function POST(req: NextRequest) {
  const actor = await getCurrentProfile();
  if (!actor) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });

  const admin = createAdminSupabaseClient();
  const { data: settings } = await admin
    .from('app_settings')
    .select('suggestions_enabled')
    .eq('id', 1)
    .single();

  if (!settings?.suggestions_enabled) {
    return NextResponse.json(
      { error: 'El buzón de sugerencias está cerrado temporalmente por coordinación.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = suggestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Sugerencia inválida.' },
      { status: 400 }
    );
  }

  const { data: suggestion, error } = await admin
    .from('dynamic_suggestions')
    .insert({
      user_id: actor.id,
      title: parsed.data.title,
      description: parsed.data.description,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, suggestion }, { status: 201 });
}
