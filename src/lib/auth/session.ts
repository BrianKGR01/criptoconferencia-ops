import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface UserProfile {
  id: string;
  email: string;
  nickname: string | null;
  full_name: string;
  role: 'admin' | 'capitan' | 'voluntario' | 'marketing';
  zone_id: string | null;
  shift: 'AM' | 'PM' | 'Jornada' | 'Pico';
  is_captain: boolean;
  is_ticketeg_trained: boolean;
  has_car: boolean;
  diet_note: string;
  lunch_batch: string;
  lunch_relief_note: string;
  presence_status: 'sin_llegar' | 'en_puesto' | 'en_movimiento' | 'en_almuerzo' | 'fuera_otro';
  presence_reason: string;
  onboarding_completed: boolean;
}

/**
 * Emite una sesión real de Supabase Auth (cookies HttpOnly SSR) para un correo
 * ya verificado por PIN / Lista Blanca, preservando RLS y Realtime 100% nativos.
 */
export async function mintSupabaseSession(email: string): Promise<{ error: string | null }> {
  const admin = createAdminSupabaseClient();
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });

  if (linkErr || !linkData?.properties?.hashed_token) {
    return { error: linkErr?.message || 'No se pudo iniciar sesión en Supabase Auth.' };
  }

  const supabase = await createServerSupabaseClient();
  const { error: verifyErr } = await supabase.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: 'magiclink',
  });

  if (verifyErr) {
    return { error: verifyErr.message };
  }

  return { error: null };
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      'id, email, nickname, full_name, role, zone_id, shift, is_captain, is_ticketeg_trained, has_car, diet_note, lunch_batch, lunch_relief_note, presence_status, presence_reason, onboarding_completed'
    )
    .eq('id', user.id)
    .single();

  return (profile as UserProfile | null) ?? null;
}
