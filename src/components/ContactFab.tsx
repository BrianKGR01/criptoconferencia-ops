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
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-warn)] text-[var(--accent-warn-fg)] shadow-xl transition hover:scale-105 active:scale-95 lg:bottom-6 lg:right-6 cursor-pointer"
      >
        <Phone className="h-6 w-6" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Contacto directo coordinación"
        >
          <div className="surface-card w-full max-w-sm overflow-hidden">
            <div className="summit-bar" />
            <div className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Contacto Rápido &amp; Emergencias
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar contacto"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenAlerts();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-[var(--radius-md)] bg-[var(--status-danger)] px-4 text-sm font-bold text-white cursor-pointer"
              >
                <BellRing className="h-5 w-5" />
                Pedir Relevo / Reportar Incidente
              </button>

              {kevinDigits ? (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://wa.me/${kevinDigits}?text=${prefilledMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--status-ok)] px-3 text-xs font-bold text-[var(--brand-midnight)]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Kevin
                  </a>
                  <a
                    href={`tel:+${kevinDigits}`}
                    className="flex min-h-12 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)]"
                  >
                    <Phone className="h-4 w-4 text-[var(--accent-live)]" />
                    Llamar Kevin
                  </a>
                </div>
              ) : (
                <div className="elevated-box px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                  Teléfono de Kevin aún no configurado en <strong>Panel Admin → Configuración</strong>.
                </div>
              )}

              {robsonDigits && (
                <a
                  href={`https://wa.me/${robsonDigits}?text=${prefilledMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)]"
                >
                  <MessageCircle className="h-4 w-4 text-[var(--accent-live)]" />
                  WhatsApp {settings.contact_robson_label}
                </a>
              )}

              <div className="rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[var(--status-danger)]">
                  <ShieldAlert className="h-4 w-4" />
                  Protocolo Seguridad en Sede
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
