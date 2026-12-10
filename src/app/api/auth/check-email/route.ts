import { NextResponse, type NextRequest } from 'next/server';
import { checkEmailSchema } from '@/lib/auth/pin';
import { buildRateKeys, checkRateLimits, recordAuthFailure } from '@/lib/auth/rate-limit';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = checkEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Correo inválido.' },
      { status: 400 }
    );
  }

  const { email } = parsed.data;
  const rateKeys = buildRateKeys(req, email);
  const limit = await checkRateLimits(rateKeys);
  if (limit.blocked) {
    return NextResponse.json(
      {
        error: 'Demasiados intentos fallidos. Espera 3 minutos antes de reintentar.',
        blocked: true,
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: entry } = await admin
    .from('whitelist_entries')
    .select('email, full_name, assigned_role, assigned_zone_id, active')
    .eq('email', email)
    .single();

  if (!entry || !entry.active) {
    const fail = await recordAuthFailure(rateKeys);
    if (fail.blocked) {
      return NextResponse.json(
        {
          error:
            'Correo no habilitado. Alcanzaste 3 intentos fallidos; espera 3 minutos para volver a intentar.',
          blocked: true,
          retryAfterSeconds: fail.retryAfterSeconds,
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      {
        error: 'Tu correo no está habilitado en la lista blanca. Contacta a Kevin para tu alta.',
        remainingAttempts: fail.remainingAttempts,
      },
      { status: 403 }
    );
  }

  // Verificar si ya tiene perfil con PIN activo (sin reset_required)
  const { data: profile } = await admin
    .from('profiles')
    .select('id, nickname, onboarding_completed')
    .eq('email', email)
    .maybeSingle();

  let hasActivePin = false;
  if (profile?.id && profile.onboarding_completed) {
    const { data: pinRow } = await admin
      .from('user_pins')
      .select('user_id, reset_required')
      .eq('user_id', profile.id)
      .maybeSingle();
    hasActivePin = Boolean(pinRow && !pinRow.reset_required);
  }

  return NextResponse.json({
    status: hasActivePin ? 'ready_for_pin' : 'needs_onboarding',
    fullName: entry.full_name,
    assignedRole: entry.assigned_role,
    assignedZoneId: entry.assigned_zone_id,
    nickname: profile?.nickname ?? null,
  });
}
