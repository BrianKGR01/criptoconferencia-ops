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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cambiar estado de presencia"
    >
      <div className="brutal-box w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
          <div>
            <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--accent-live)]">
              MI ESTADO EN SEDE · @{me.nickname || me.full_name}
            </div>
            <h2 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
              ¿Dónde estás ahora?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de presencia"
            className="brutal-btn inline-flex h-9 w-9 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          {me.presence_status === 'sin_llegar' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveStatus('en_puesto', '')}
              className="brutal-btn flex min-h-12 w-full items-center justify-center gap-2 bg-[var(--status-ok)] px-4 text-xs font-black uppercase text-[#090F24] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Ya llegué · Registrar entrada en Pabellón Brasil
            </button>
          )}

          {error && (
            <div
              role="alert"
              className="border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-2.5 text-xs font-bold text-[var(--status-danger)]"
            >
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
                  className={`brutal-btn flex min-h-13 w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left cursor-pointer ${
                    isSel
                      ? 'bg-[var(--bg-elevated)]'
                      : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="mt-1 inline-block h-3 w-3 shrink-0 border border-[#090F24]"
                      style={{ backgroundColor: info.colorVar }}
                    />
                    <div>
                      <div className="text-xs font-extrabold uppercase text-[var(--text-primary)]">
                        {info.label}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {info.description}
                      </div>
                    </div>
                  </div>
                  {isSel && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-live)]" />}
                </button>
              );
            })}
          </div>

          {selected === 'fuera_otro' && (
            <div className="space-y-2.5 border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3.5">
              <label
                htmlFor="presence-reason"
                className="flex items-center gap-1.5 font-mono-num text-xs font-extrabold uppercase text-[var(--status-danger)]"
              >
                <MapPinOff className="h-4 w-4" />
                Motivo obligatorio de salida de Fexpocruz
              </label>
              <input
                id="presence-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej. Comprando agua, mandado Yango, urgencia..."
                className="h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] outline-none"
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveStatus('fuera_otro', reason)}
                className="brutal-btn font-display flex h-11 w-full items-center justify-center bg-[var(--status-danger)] text-xs font-extrabold uppercase text-white disabled:opacity-50 cursor-pointer"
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
