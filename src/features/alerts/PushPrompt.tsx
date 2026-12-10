'use client';

import { Bell, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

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

export function PushPrompt() {
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [status, setStatus] = useState<'idle' | 'subscribing' | 'enabled' | 'unsupported' | 'error'>(
    () => {
      if (typeof window === 'undefined') return 'idle';
      if (!('Notification' in window) || !('serviceWorker' in navigator) || !vapidPublic) {
        return 'unsupported';
      }
      return Notification.permission === 'granted' ? 'enabled' : 'idle';
    }
  );
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || status === 'unsupported' || status === 'enabled') return null;

  async function enablePush() {
    if (!vapidPublic) return;
    setStatus('subscribing');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setStatus('error');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublic),
      });
      const json = sub.toJSON();
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
      });
      setStatus('enabled');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="surface-card mb-4 flex flex-wrap items-center justify-between gap-2.5 border-[var(--accent-live)] p-3.5">
      <div className="flex items-center gap-2.5 text-xs">
        <Bell className="h-4 w-4 shrink-0 text-[var(--accent-live)]" />
        <div>
          <strong className="text-[var(--text-primary)]">Activa notificaciones Push</strong>
          <p className="text-[var(--text-secondary)]">
            Recibe emergencias y reasignaciones incluso con la pantalla bloqueada (en iOS agrega la web a Inicio).
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={status === 'subscribing'}
          onClick={() => void enablePush()}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-primary-fg)] cursor-pointer"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {status === 'subscribing' ? 'Activando...' : 'Activar Push'}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-xs text-[var(--text-muted)] cursor-pointer"
        >
          Luego
        </button>
      </div>
    </div>
  );
}
