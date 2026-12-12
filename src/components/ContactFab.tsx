'use client';

import { BellRing, MessageCircle, Phone, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import { useOps } from '@/features/ops/OpsProvider';
import { PRESENCE_INFO } from '@/lib/presence/rules';

function cleanPhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

export function ContactFab({ onOpenAlerts }: { onOpenAlerts: () => void }) {
  const { me, settings } = useOps();
  const [open, setOpen] = useState(false);

  const kevinDigits = cleanPhone(settings.contact_kevin_phone).replace(/^\+/, '');
  const robsonDigits = cleanPhone(settings.contact_robson_phone).replace(/^\+/, '');

  const prefilledMsg = encodeURIComponent(
    `Hola Kevin, soy @${me.nickname || me.full_name} (${me.zone_id || 'Staff'} · ${PRESENCE_INFO[me.presence_status].shortLabel}). `
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Contacto directo con coordinación y emergencias"
        className="fixed bottom-[70px] right-3 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-warn)] text-[var(--accent-warn-fg)] shadow-lg transition hover:scale-105 active:scale-95 lg:bottom-6 lg:right-6 lg:h-13 lg:w-13 cursor-pointer"
      >
        <Phone className="h-5 w-5 lg:h-6 lg:w-6" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Contacto directo coordinación"
        >
          <div className="brutal-box w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <h3 className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                Contacto Rápido &amp; Emergencias
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar contacto"
                className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 p-4">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenAlerts();
                }}
                className="brutal-btn flex min-h-12 w-full items-center gap-3 bg-[var(--status-danger)] px-4 text-left text-xs font-extrabold uppercase text-white cursor-pointer"
              >
                <BellRing className="h-5 w-5 shrink-0" />
                <div>
                  <div>Emitir Alerta / Pedir Apoyo YA</div>
                  <div className="text-[10px] font-medium normal-case opacity-90">
                    Notifica en tiempo real con ubicación en el mapa
                  </div>
                </div>
              </button>

              {kevinDigits ? (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://wa.me/${kevinDigits}?text=${prefilledMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brutal-btn flex min-h-11 items-center justify-center gap-1.5 bg-[var(--status-ok)] px-3 text-xs font-extrabold uppercase text-[#090F24]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WA Kevin
                  </a>
                  <a
                    href={`tel:${cleanPhone(settings.contact_kevin_phone)}`}
                    className="brutal-btn flex min-h-11 items-center justify-center gap-1.5 bg-[var(--bg-elevated)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)]"
                  >
                    <Phone className="h-4 w-4" />
                    Llamar Kevin
                  </a>
                </div>
              ) : (
                <div className="elevated-box px-3 py-2 text-xs text-[var(--text-secondary)]">
                  Teléfono de Kevin aún no configurado (Admin → Configuración).
                </div>
              )}

              {robsonDigits && (
                <a
                  href={`https://wa.me/${robsonDigits}?text=${prefilledMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brutal-btn flex min-h-11 w-full items-center justify-center gap-2 bg-[var(--bg-elevated)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)]"
                >
                  <MessageCircle className="h-4 w-4 text-[var(--accent-live)]" />
                  WhatsApp Robson (Co-líder)
                </a>
              )}

              <div className="border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3 text-xs">
                <div className="flex items-center gap-1.5 font-extrabold uppercase text-[var(--status-danger)]">
                  <ShieldAlert className="h-4 w-4" />
                  Seguridad en Sede (2 Guardias)
                </div>
                <p className="mt-1 text-[var(--text-secondary)]">{settings.security_note}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
