import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getCurrentProfile } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

const toggleSchema = z.object({
  taskTemplateId: z.string().uuid(),
  completed: z.boolean(),
  targetUserId: z.string().uuid().optional(),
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

  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Tarea inválida.' }, { status: 400 });
  }

  const { taskTemplateId, completed, targetUserId } = parsed.data;
  if (targetUserId && targetUserId !== actor.id && actor.role !== 'admin') {
    return NextResponse.json({ error: 'Solo administradores pueden marcar tareas de otro voluntario.' }, { status: 403 });
  }

  const effectiveUserId = targetUserId ?? actor.id;
  const admin = createAdminSupabaseClient();

  if (completed) {
    const { data, error } = await admin
      .from('task_completions')
      .upsert(
        {
          user_id: effectiveUserId,
          task_template_id: taskTemplateId,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,task_template_id' }
      )
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, completion: data });
  } else {
    const { error } = await admin
      .from('task_completions')
      .delete()
      .eq('user_id', effectiveUserId)
      .eq('task_template_id', taskTemplateId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, removed: true });
  }
}
