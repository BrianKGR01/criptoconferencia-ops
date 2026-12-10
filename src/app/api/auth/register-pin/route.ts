import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { computePinFingerprint, hashPin, registerPinSchema } from '@/lib/auth/pin';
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

  const parsed = registerPinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Datos incompletos.' },
      { status: 400 }
    );
  }

  const { email, nickname, pin, dietNote } = parsed.data;
  const rateKeys = buildRateKeys(req, email);
  const limit = await checkRateLimits(rateKeys);
  if (limit.blocked) {
    return NextResponse.json(
      {
        error: 'Acceso bloqueado temporalmente. Espera antes de volver a intentar.',
        blocked: true,
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  const admin = createAdminSupabaseClient();

  // 1. Verificar Lista Blanca
  const { data: entry } = await admin
    .from('whitelist_entries')
    .select('*')
    .eq('email', email)
    .single();

  if (!entry || !entry.active) {
    const fail = await recordAuthFailure(rateKeys);
    return NextResponse.json(
      {
        error: 'Tu correo no está habilitado. Contacta a Kevin para tu alta.',
        blocked: fail.blocked,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: fail.remainingAttempts,
      },
      { status: fail.blocked ? 429 : 403 }
    );
  }

  // 2. Verificar que no exista un PIN activo sin resetear (evita secuestro)
  const { data: existingProfile } = await admin
    .from('profiles')
    .select('id, onboarding_completed')
    .eq('email', email)
    .maybeSingle();

  if (existingProfile?.id && existingProfile.onboarding_completed) {
    const { data: pinRow } = await admin
      .from('user_pins')
      .select('user_id, reset_required')
      .eq('user_id', existingProfile.id)
      .maybeSingle();

    if (pinRow && !pinRow.reset_required) {
      return NextResponse.json(
        { error: 'Esta cuenta ya tiene un PIN configurado. Ingresa con tu PIN de 6 dígitos.' },
        { status: 409 }
      );
    }
  }

  // 3. Validar nickname único
  const { data: takenNick } = await admin
    .from('profiles')
    .select('id')
    .ilike('nickname', nickname)
    .maybeSingle();

  if (takenNick && takenNick.id !== existingProfile?.id) {
    return NextResponse.json(
      { error: `El nickname @${nickname} ya está en uso. Elige otro.` },
      { status: 409 }
    );
  }

  // 4. Obtener o crear usuario en auth.users
  let userId = existingProfile?.id;
  if (!userId) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: crypto.randomBytes(24).toString('hex'),
      email_confirm: true,
      user_metadata: { full_name: entry.full_name, nickname },
    });

    if (createErr) {
      // Si ya existía en auth.users pero sin profile, buscarlo por listUsers
      const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = listData?.users?.find((u) => u.email?.toLowerCase() === email);
      if (!found) {
        return NextResponse.json({ error: 'No se pudo crear la cuenta de acceso.' }, { status: 500 });
      }
      userId = found.id;
    } else {
      userId = created.user.id;
    }
  }

  // 5. Upsert perfil sincronizado con Lista Blanca
  const { error: profErr } = await admin.from('profiles').upsert(
    {
      id: userId,
      email,
      nickname,
      full_name: entry.full_name || nickname,
      role: entry.assigned_role,
      zone_id: entry.assigned_zone_id,
      shift: entry.shift,
      is_captain: entry.is_captain,
      is_ticketeg_trained: entry.is_ticketeg_trained,
      has_car: entry.has_car,
      diet_note: dietNote || entry.diet_note || '',
      lunch_batch: entry.lunch_batch || '',
      lunch_relief_note: entry.lunch_relief_note || '',
      onboarding_completed: true,
    },
    { onConflict: 'id' }
  );

  if (profErr) {
    return NextResponse.json({ error: 'No se pudo guardar tu perfil operativo.' }, { status: 500 });
  }

  // 6. Guardar hash scrypt del PIN en tabla server-only
  const { hash, salt } = hashPin(pin);
  const fingerprint = computePinFingerprint(pin);
  const { error: pinErr } = await admin.from('user_pins').upsert(
    {
      user_id: userId,
      pin_hash: hash,
      pin_salt: salt,
      pin_fingerprint: fingerprint,
      reset_required: false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (pinErr) {
    return NextResponse.json({ error: 'No se pudo guardar el PIN.' }, { status: 500 });
  }

  // 7. Limpiar rate-limit y emitir sesión oficial Supabase Auth
  await clearRateLimits(rateKeys);
  const { error: sessErr } = await mintSupabaseSession(email);
  if (sessErr) {
    return NextResponse.json({ error: 'PIN guardado, pero falló la sesión. Reintenta ingresar.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, nickname, role: entry.assigned_role });
}
