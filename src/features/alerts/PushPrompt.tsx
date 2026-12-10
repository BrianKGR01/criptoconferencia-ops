'use client';

import { BellRing, CheckCircle2 } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { triggerAlertSignal } from '@/lib/audio/alertSound';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getPushSupport(): 'unsupported' | 'denied' | 'granted' | 'default' {
  if (typeof window === 'undefined') return 'unsupported';
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function PushPrompt() {
  const support = useSyncExternalStore(
    () => () => {},
    getPushSupport,
    () => 'unsupported'
  );
  const [activated, setActivated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (support === 'unsupported') return null;
  if (support === 'granted' || activated) {
    return (
      <div className="flex items-center gap-2 border-2 border-[var(--status-ok)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--status-ok)]">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Notificaciones Push y sonido activos en este dispositivo.
      </div>
    );
  }

  async function enablePush() {
    triggerAlertSignal(false);
    setBusy(true);
    setMsg(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setMsg('Permiso denegado en el navegador. Actívalo en ajustes del sitio.');
        return;
      }

      const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublic) {
        setActivated(true);
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublic),
        });
      }

      const json = sub.toJSON();
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
        }),
      });
      setActivated(true);
    } catch {
      setMsg('No se pudo suscribir a Web Push. Seguirás recibiendo alertas dentro de la app.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs">
      <div className="flex items-center gap-2">
        <BellRing className="h-4 w-4 shrink-0 text-[var(--accent-warn)]" />
        <span className="font-bold text-[var(--text-primary)]">
          {msg || 'Activa Push + sonido para recibir alertas con pantalla bloqueada'}
        </span>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void enablePush()}
        className="brutal-btn h-8 bg-[var(--accent-warn)] px-3 text-[11px] font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
      >
        {busy ? 'Activando...' : 'Activar Push'}
      </button>
    </div>
  );
}
