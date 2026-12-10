import { NextResponse, type NextRequest } from 'next/server';
import { computePinFingerprint, directPinLoginSchema, verifyPin } from '@/lib/auth/pin';
import {
  buildRateKeys,
  checkRateLimits,
  clearRateLimits,
  recordAuthFailure,
} from '@/lib/auth/rate-limit';
import { mintSupabaseSession } from '@/lib/auth/session';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

interface MatchedUser {
  id: string;
  email: string;
  nickname: string | null;
  role: string;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }

  const parsed = directPinLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'PIN inválido.' },
      { status: 400 }
    );
  }

  const rawId = (parsed.data.email || parsed.data.identifier || '').trim().toLowerCase().replace(/^@+/, '');
  const { pin } = parsed.data;

  const rateKeys = buildRateKeys(req, rawId || undefined);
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
  const fingerprint = computePinFingerprint(pin);

  // Caso A: se proporcionó correo o @nickname -> verificación directa de ese usuario
  if (rawId) {
    const isEmail = rawId.includes('@');
    const { data: profile } = isEmail
      ? await admin
          .from('profiles')
          .select('id, email, nickname, role, onboarding_completed')
          .eq('email', rawId)
          .maybeSingle()
      : await admin
          .from('profiles')
          .select('id, email, nickname, role, onboarding_completed')
          .ilike('nickname', rawId)
          .maybeSingle();

    if (!profile?.id) {
      const fail = await recordAuthFailure(rateKeys);
      return NextResponse.json(
        {
          error: fail.blocked
            ? 'Alcanzaste 3 intentos fallidos. Espera 3 minutos para reintentar.'
            : 'Cuenta o PIN incorrecto.',
          blocked: fail.blocked,
          retryAfterSeconds: fail.retryAfterSeconds,
          remainingAttempts: fail.remainingAttempts,
        },
        { status: fail.blocked ? 429 : 401 }
      );
    }

    const { data: entry } = await admin
      .from('whitelist_entries')
      .select('active')
      .eq('email', profile.email)
      .maybeSingle();

    if (!entry?.active) {
      const fail = await recordAuthFailure(rateKeys);
      return NextResponse.json(
        {
          error: 'Tu cuenta está desactivada. Contacta a coordinación.',
          blocked: fail.blocked,
          retryAfterSeconds: fail.retryAfterSeconds,
        },
        { status: 403 }
      );
    }

    const { data: pinRow } = await admin
      .from('user_pins')
      .select('pin_hash, pin_salt, pin_fingerprint, reset_required')
      .eq('user_id', profile.id)
      .maybeSingle();

    if (!pinRow || pinRow.reset_required) {
      return NextResponse.json(
        {
          error: 'Tu PIN requiere configuración inicial. Usa "Ingresar por primera vez" abajo.',
          needsOnboarding: true,
        },
        { status: 409 }
      );
    }

    if (!verifyPin(pin, pinRow.pin_hash, pinRow.pin_salt)) {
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

    // Backfill silencioso de pin_fingerprint si faltaba
    if (!pinRow.pin_fingerprint) {
      await admin
        .from('user_pins')
        .update({ pin_fingerprint: fingerprint })
        .eq('user_id', profile.id);
    }

    await clearRateLimits(rateKeys);
    const { error: sessErr } = await mintSupabaseSession(profile.email);
    if (sessErr) {
      return NextResponse.json({ error: 'Error al iniciar sesión. Reintenta.' }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      email: profile.email,
      nickname: profile.nickname,
      role: profile.role,
    });
  }

  // Caso B: acceso directo SOLO con PIN de 6 dígitos (en cualquier dispositivo, PC o celular)
  const { data: fpRows } = await admin
    .from('user_pins')
    .select('user_id, pin_hash, pin_salt, pin_fingerprint, reset_required')
    .eq('pin_fingerprint', fingerprint)
    .eq('reset_required', false);

  let candidates = fpRows ?? [];

  // Fallback para PINs creados antes de la migración 0002 (sin pin_fingerprint todavía)
  if (candidates.length === 0) {
    const { data: legacyRows } = await admin
      .from('user_pins')
      .select('user_id, pin_hash, pin_salt, pin_fingerprint, reset_required')
      .is('pin_fingerprint', null)
      .eq('reset_required', false)
      .limit(50);

    candidates = legacyRows ?? [];
  }

  const verifiedUserIds: string[] = [];
  for (const row of candidates) {
    if (verifyPin(pin, row.pin_hash, row.pin_salt)) {
      verifiedUserIds.push(row.user_id);
      if (!row.pin_fingerprint) {
        await admin
          .from('user_pins')
          .update({ pin_fingerprint: fingerprint })
          .eq('user_id', row.user_id);
      }
    }
  }

  if (verifiedUserIds.length === 0) {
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

  const { data: matchedProfiles } = await admin
    .from('profiles')
    .select('id, email, nickname, role')
    .in('id', verifiedUserIds);

  const activeUsers: MatchedUser[] = [];
  for (const p of matchedProfiles ?? []) {
    const { data: wl } = await admin
      .from('whitelist_entries')
      .select('active')
      .eq('email', p.email)
      .maybeSingle();
    if (wl?.active) activeUsers.push(p as MatchedUser);
  }

  if (activeUsers.length === 0) {
    const fail = await recordAuthFailure(rateKeys);
    return NextResponse.json(
      {
        error: 'Cuenta no habilitada. Contacta a coordinación.',
        blocked: fail.blocked,
        retryAfterSeconds: fail.retryAfterSeconds,
      },
      { status: 403 }
    );
  }

  // Si 2 personas eligieron el mismo PIN, pedir @nickname o correo para desambiguar
  if (activeUsers.length > 1) {
    return NextResponse.json(
      {
        error: 'Hay más de un perfil con ese PIN. Escribe tu @nickname o correo arriba e intenta de nuevo.',
        needsIdentifier: true,
      },
      { status: 409 }
    );
  }

  const winner = activeUsers[0]!;
  await clearRateLimits(rateKeys);
  const { error: sessErr } = await mintSupabaseSession(winner.email);
  if (sessErr) {
    return NextResponse.json({ error: 'Error al iniciar sesión. Reintenta.' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    email: winner.email,
    nickname: winner.nickname,
    role: winner.role,
  });
}
