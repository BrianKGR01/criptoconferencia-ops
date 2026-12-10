'use client';

import { CheckCircle2, MapPinOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOps } from '@/features/ops/OpsProvider';
import { PRESENCE_INFO, PRESENCE_STATUSES } from '@/lib/presence/rules';
import type { PresenceStatus, Profile } from '@/lib/types/ops';

export function PresenceSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { me, setProfiles } = useOps();
  const [selected, setSelected] = useState<PresenceStatus>(me.presence_status);
  const [reason, setReason] = useState(me.presence_reason || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function saveStatus(nextStatus: PresenceStatus, nextReason: string) {
    if (nextStatus === 'fuera_otro' && nextReason.trim().length < 3) {
      setError('Indica brevemente el motivo de salida (mín. 3 caracteres).');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/presence', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, reason: nextReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo actualizar tu estado.');
        return;
      }
      if (data.profile) {
        const updated = data.profile as Profile;
        setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      onClose();
    } catch {
      setError('Error de conexión al guardar estado.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Actualizar estado de presencia"
    >
      <div className="surface-card w-full max-w-md overflow-hidden">
        <div className="summit-bar" />
        <div className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Mi Presencia en Fexpocruz
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Marca siempre si estás dentro o fuera del Pabellón Brasil.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-[var(--radius-sm)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--status-danger)]">
              {error}
            </div>
          )}

          <div className="space-y-2">
            {PRESENCE_STATUSES.map((st) => {
              const info = PRESENCE_INFO[st];
              const isSel = selected === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setSelected(st);
                    setError(null);
                    if (st !== 'fuera_otro') {
                      void saveStatus(st, '');
                    }
                  }}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    isSel
                      ? 'border-[var(--accent-live)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: info.colorVar }}
                    />
                    <div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">{info.label}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{info.description}</div>
                    </div>
                  </div>
                  {isSel && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-live)]" />}
                </button>
              );
            })}
          </div>

          {selected === 'fuera_otro' && (
            <div className="mt-3 space-y-2.5 rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3.5">
              <label
                htmlFor="presence-reason"
                className="flex items-center gap-1.5 text-xs font-bold text-[var(--status-danger)]"
              >
                <MapPinOff className="h-4 w-4" />
                Motivo obligatorio de salida de Fexpocruz
              </label>
              <input
                id="presence-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej. Comprando agua, mandado Yango, urgencia personal..."
                className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--status-danger)]"
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveStatus('fuera_otro', reason)}
                className="font-display flex h-11 w-full items-center justify-center rounded-full bg-[var(--status-danger)] text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Guardando...' : 'Confirmar salida de Fexpocruz'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
