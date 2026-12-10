import { sendNotification, setVapidDetails } from 'web-push';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

let configured = false;

function ensureVapid(): boolean {
  if (configured) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const sub = process.env.VAPID_SUBJECT || 'mailto:admin@criptoconferencia.net';
  if (!pub || !priv) return false;
  setVapidDetails(sub, pub, priv);
  configured = true;
  return true;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

/**
 * Envía Web Push (VAPID) a un conjunto de userIds (o a todos si userIds es undefined).
 * Nunca lanza excepción al flujo principal; limpia suscripciones expiradas (404/410).
 */
export async function sendWebPushNotification(
  payload: PushPayload,
  userIds?: string[]
): Promise<void> {
  if (!ensureVapid()) return;

  const admin = createAdminSupabaseClient();
  let query = admin.from('push_subscriptions').select('id, endpoint, p256dh, auth');
  if (userIds && userIds.length > 0) {
    query = query.in('user_id', userIds);
  }
  const { data: subs } = await query;
  if (!subs || subs.length === 0) return;

  const body = JSON.stringify(payload);
  const expiredIds: string[] = [];

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          body
        );
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id);
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    await admin.from('push_subscriptions').delete().in('id', expiredIds);
  }
}
