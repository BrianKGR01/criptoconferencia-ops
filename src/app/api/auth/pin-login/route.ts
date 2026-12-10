import { NextResponse, type NextRequest } from 'next/server';
import { pinLoginSchema, verifyPin } from '@/lib/auth/pin';
import { buildRateKeys, checkRateLimits, clearRateLimits, recordAuthFailure } from '@/lib/auth/rate-limit';
import { mintSupabaseSession } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = pinLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Correo o PIN inválido.' },
      { status: 400 }
    );
  }

  const { email, pin } = parsed.data;
  const rateKeys = buildRateKeys(req, email);
  const limit = await checkRateLimits(rateKeys);
  if (limit.blocked) {
    return NextResponse.json(
      {
        error: 'Demasiados intentos fallidos. Espera 3 minutos antes de volver a intentar.',
        blocked: true,
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  const admin = createAdminSupabaseClient();

  const { data: entry } = await admin
    .from('whitelist_entries')
    .select('email, active')
    .eq('email', email)
    .maybeSingle();

  const { data: profile } = await admin
    .from('profiles')
    .select('id, nickname, role, onboarding_completed')
    .eq('email', email)
    .maybeSingle();

  if (!entry?.active || !profile?.id) {
    const fail = await recordAuthFailure(rateKeys);
    return NextResponse.json(
      {
        error: fail.blocked
          ? 'Alcanzaste 3 intentos fallidos. Espera 3 minutos para reintentar.'
          : 'Correo o PIN incorrecto.',
        blocked: fail.blocked,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: fail.remainingAttempts,
      },
      { status: fail.blocked ? 429 : 401 }
    );
  }

  const { data: pinRow } = await admin
    .from('user_pins')
    .select('pin_hash, pin_salt, reset_required')
    .eq('user_id', profile.id)
    .maybeSingle();

  if (!pinRow || pinRow.reset_required) {
    return NextResponse.json(
      {
        error: 'Tu PIN requiere configuración. Continúa con el registro inicial.',
        needsOnboarding: true,
      },
      { status: 409 }
    );
  }

  const valid = verifyPin(pin, pinRow.pin_hash, pinRow.pin_salt);
  if (!valid) {
    const fail = await recordAuthFailure(rateKeys);
    return NextResponse.json(
      {
        error: fail.blocked
          ? 'Alcanzaste 3 intentos fallidos. Espera 3 minutos para volver a intentar.'
          : `PIN incorrecto. Te quedan ${fail.remainingAttempts} intento(s).`,
        blocked: fail.blocked,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: fail.remainingAttempts,
      },
      { status: fail.blocked ? 429 : 401 }
    );
  }

  await clearRateLimits(rateKeys);
  const { error: sessErr } = await mintSupabaseSession(email);
  if (sessErr) {
    return NextResponse.json({ error: 'Error al iniciar sesión. Reintenta.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, nickname: profile.nickname, role: profile.role });
}
