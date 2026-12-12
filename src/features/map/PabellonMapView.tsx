'use client';

import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  MapPin,
  Navigation,
  Users,
  Utensils,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PabellonMapCanvas } from '@/components/map/PabellonMapCanvas';
import { useOps } from '@/features/ops/OpsProvider';
import { PRESENCE_INFO } from '@/lib/presence/rules';
import type { ScheduleTrack } from '@/lib/types/ops';

const FEXPOCRUZ_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Pabellon+Brasil+Fexpocruz+Santa+Cruz+de+la+Sierra+Bolivia';

const FEXPOCRUZ_EMBED_URL =
  'https://www.google.com/maps?q=Fexpocruz+Santa+Cruz+de+la+Sierra+Bolivia&output=embed';

interface PabellonMapViewProps {
  onJumpToTab: (tab: 'ahora' | 'redes' | 'guia', track?: ScheduleTrack) => void;
  focusZoneId?: string | null;
  focusAlertId?: string | null;
  onClearFocus?: () => void;
}

export function PabellonMapView({
  onJumpToTab,
  focusZoneId = null,
  focusAlertId = null,
  onClearFocus,
}: PabellonMapViewProps) {
  const { me, zones, profiles, alerts, settings } = useOps();
  const mapZones = useMemo(() => zones.filter((z) => z.id !== 'Z0'), [zones]);
  const [manualZoneId, setManualZoneId] = useState<string>(
    me.zone_id && me.zone_id !== 'Z0' ? me.zone_id : 'Z1'
  );
  const [showGoogleEmbed, setShowGoogleEmbed] = useState(false);

  const selectedZoneId = focusZoneId && focusZoneId !== 'Z0' ? focusZoneId : manualZoneId;

  const focusedAlert = useMemo(
    () => (focusAlertId ? alerts.find((a) => a.id === focusAlertId) ?? null : null),
    [alerts, focusAlertId]
  );

  const selectedZone = mapZones.find((z) => z.id === selectedZoneId) ?? mapZones[0] ?? null;

  const selectedStaff = useMemo(
    () => profiles.filter((p) => p.zone_id === selectedZone?.id),
    [profiles, selectedZone]
  );

  const selectedAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          a.status !== 'resuelta' &&
          (a.location_zone_id === selectedZone?.id || a.target_zone_id === selectedZone?.id)
      ),
    [alerts, selectedZone]
  );

  function handleSelectZone(zId: string) {
    onClearFocus?.();
    setManualZoneId(zId);
  }

  return (
    <div className="space-y-4">
      {/* 1. Ubicación oficial Google Maps (compacta en móvil) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3 sm:gap-3 sm:pb-4">
        <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--accent-warn)]/15 text-[var(--accent-warn)] sm:h-9 sm:w-9">
            <Navigation className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Pabellón Brasil — Fexpocruz
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)] sm:text-xs">
              Av. Roca y Coronado · Santa Cruz · Ingreso Sur (Acreditación derecha)
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:gap-2">
          <a
            href={FEXPOCRUZ_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="brutal-btn inline-flex h-9 items-center gap-1.5 bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-primary-fg)]"
          >
            <MapPin className="h-3.5 w-3.5" />
            Google Maps
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() => setShowGoogleEmbed((v) => !v)}
            className="brutal-btn inline-flex h-9 items-center bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            {showGoogleEmbed ? 'Ocultar mapa externo' : 'Ver mapa satelital'}
          </button>

          {settings.restaurant_maps_url && (
            <a
              href={settings.restaurant_maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="brutal-btn inline-flex h-9 items-center gap-1.5 bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--status-out)]"
            >
              <Utensils className="h-3.5 w-3.5" />
              Restaurante
            </a>
          )}
        </div>
      </div>

      {showGoogleEmbed && (
        <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)]">
          <iframe
            title="Ubicación Fexpocruz Pabellón Brasil en Google Maps"
            src={FEXPOCRUZ_EMBED_URL}
            className="h-60 w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}

      {focusedAlert && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--status-danger)] bg-[var(--status-danger)]/10 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--status-danger)]" />
            <span>
              <strong>Alerta enfocada:</strong> {focusedAlert.message} ({focusedAlert.location_zone_id}
              {focusedAlert.location_text ? ` · ${focusedAlert.location_text}` : ''})
            </span>
          </div>
          <button
            type="button"
            onClick={() => onClearFocus?.()}
            className="text-xs font-bold text-[var(--text-primary)] underline cursor-pointer"
          >
            Ver plano general
          </button>
        </div>
      )}

      {/* 2. Selector rápido horizontal de las 8 áreas físicas (Z1–Z8) */}
      <div className="flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)] pb-2">
        {mapZones.map((z) => {
          const isSel = selectedZone?.id === z.id;
          const isMe = me.zone_id === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => handleSelectZone(z.id)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition cursor-pointer ${
                isSel
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: z.color_hex }}
              />
              {z.id} · {z.short_name}
              {isMe && <span className="font-mono-num text-[10px] opacity-80">(Tú)</span>}
            </button>
          );
        })}
      </div>

      {/* 3. Split Plano + Panel Lateral de Información */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PabellonMapCanvas
            key={focusedAlert ? `focus-${focusedAlert.id}` : 'main-map'}
            zones={mapZones}
            profiles={profiles}
            alerts={alerts}
            myZoneId={me.zone_id}
            selectedZoneId={selectedZone?.id ?? null}
            onSelectZone={handleSelectZone}
            mode={focusedAlert ? 'focus' : 'view'}
            focusAlert={focusedAlert}
            heightClassName="h-[430px] sm:h-[540px] lg:h-[650px]"
          />
        </div>

        {/* Panel derecho plano y limpio (divisores 1px, sin card soup) */}
        <div className="space-y-5 lg:col-span-5">
          {selectedZone && (
            <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono-num rounded px-2 py-0.5 text-xs font-black text-[#090F24]"
                    style={{ backgroundColor: selectedZone.color_hex }}
                  >
                    {selectedZone.id}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                    {selectedZone.staff_target}
                  </span>
                </div>
                <span className="font-mono-num text-xs font-bold text-[var(--text-primary)]">
                  {selectedStaff.length} asignados
                </span>
              </div>

              {selectedZone.image_url && (
                <div className="border-b border-[var(--border-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedZone.image_url}
                    alt={`Foto referencia ${selectedZone.name}`}
                    className="max-h-48 w-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3.5 p-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {selectedZone.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {selectedZone.location}
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="border-l-2 border-[var(--accent-live)] pl-3">
                    <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--accent-live)]">
                      Control de acceso
                    </div>
                    <p className="mt-0.5 text-[var(--text-primary)]">{selectedZone.access_rule}</p>
                  </div>
                  <div className="border-l-2 border-[var(--accent-warn)] pl-3">
                    <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--accent-warn)]">
                      Regla de oro
                    </div>
                    <p className="mt-0.5 text-[var(--text-primary)]">{selectedZone.golden_rule}</p>
                  </div>
                </div>

                {selectedZone.details && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
                    {selectedZone.details}
                  </p>
                )}

                <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                  {selectedZone.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>

                {selectedAlerts.length > 0 && (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--status-danger)]/50 bg-[var(--status-danger)]/10 p-2.5 text-xs">
                    <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--status-danger)]">
                      Alertas activas en {selectedZone.id} ({selectedAlerts.length})
                    </div>
                    {selectedAlerts.map((a) => (
                      <p key={a.id} className="mt-1 font-medium text-[var(--text-primary)]">
                        • {a.message}
                      </p>
                    ))}
                  </div>
                )}

                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                    <Users className="h-3.5 w-3.5" />
                    Equipo asignado ({selectedStaff.length})
                  </div>
                  {selectedStaff.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">Sin voluntarios asignados aún.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedStaff.map((p) => {
                        const st = PRESENCE_INFO[p.presence_status];
                        return (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] px-2 py-1 text-xs font-medium text-[var(--text-primary)]"
                          >
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: st.colorVar }}
                            />
                            @{p.nickname || p.full_name}
                            {p.is_captain && ' ★'}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedZone.id === 'Z2' && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('ahora', 'main_stage')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-primary-fg)] cursor-pointer"
                    >
                      Ver Charlas Principal <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {selectedZone.id === 'Z3' && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('ahora', 'workshops')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-warn)] px-3 text-xs font-semibold text-[var(--accent-warn-fg)] cursor-pointer"
                    >
                      Ver Talleres (260) <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {selectedZone.id === 'Z6' && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('redes')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-primary-fg)] cursor-pointer"
                    >
                      Ir a Dinámicas <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {(selectedZone.id === 'Z5' || selectedZone.id === 'Z7') && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('guia')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-primary-fg)] cursor-pointer"
                    >
                      Abrir Directorio Stands <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Leyenda de Credenciales compacta (sin caja extra pesada) */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Control de Acceso (Manilla y Gafetes)
            </div>
            <div className="grid grid-cols-1 gap-1.5 text-[var(--text-secondary)] sm:grid-cols-2">
              <div>
                <strong className="text-[var(--zone-z4)]">VIP / Speakers:</strong> Manilla VIP
              </div>
              <div>
                <strong className="text-[var(--zone-z3)]">Talleres:</strong> Gafete Talleres
              </div>
              <div>
                <strong className="text-[var(--accent-primary)]">General:</strong> Gafete General
              </div>
              <div>
                <strong className="text-[var(--status-ok)]">Staff:</strong> Polera + Gafete Oficial
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
