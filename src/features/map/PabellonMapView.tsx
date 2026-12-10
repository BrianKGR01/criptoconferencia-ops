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
  const [manualZoneId, setManualZoneId] = useState<string>(me.zone_id || 'Z1');
  const [showGoogleEmbed, setShowGoogleEmbed] = useState(false);

  const selectedZoneId = focusZoneId || manualZoneId;

  const focusedAlert = useMemo(
    () => (focusAlertId ? alerts.find((a) => a.id === focusAlertId) ?? null : null),
    [alerts, focusAlertId]
  );

  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? zones[0] ?? null;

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
    <div className="space-y-5">
      {/* 1. UBICACIÓN REAL EN GOOGLE MAPS (PRIMERO, COMO PIDIÓ KEVIN) */}
      <section className="brutal-box p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]">
              <Navigation className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[var(--accent-live)]">
                SEDE OFICIAL · SANTA CRUZ DE LA SIERRA
              </div>
              <h1 className="font-display text-lg font-extrabold uppercase text-[var(--text-primary)]">
                Pabellón Brasil — Fexpocruz
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Av. Roca y Coronado · Ingreso Sur (Plan A: Boleterías Roca y Coronado / Plan B: Puerta Pabellón Brasil).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={FEXPOCRUZ_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="brutal-btn inline-flex min-h-10 items-center gap-1.5 bg-[var(--accent-primary)] px-3.5 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)]"
            >
              <MapPin className="h-4 w-4" />
              Abrir Google Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setShowGoogleEmbed((v) => !v)}
              className="brutal-btn inline-flex min-h-10 items-center gap-1.5 bg-[var(--bg-elevated)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
            >
              {showGoogleEmbed ? 'Ocultar mapa satelital' : 'Ver mapa Google aquí'}
            </button>

            {settings.restaurant_maps_url && (
              <a
                href={settings.restaurant_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-btn inline-flex min-h-10 items-center gap-1.5 bg-[var(--bg-elevated)] px-3 text-xs font-extrabold uppercase text-[var(--status-out)]"
              >
                <Utensils className="h-3.5 w-3.5" />
                Restaurante Almuerzo
              </a>
            )}
          </div>
        </div>

        {showGoogleEmbed && (
          <div className="mt-3 overflow-hidden border-2 border-[var(--border-ink)]">
            <iframe
              title="Ubicación Fexpocruz Pabellón Brasil en Google Maps"
              src={FEXPOCRUZ_EMBED_URL}
              className="h-64 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
      </section>

      {/* Banner si venimos desde una alerta específica */}
      {focusedAlert && (
        <div className="brutal-box flex flex-wrap items-center justify-between gap-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3">
          <div className="flex items-center gap-2 text-xs">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--status-danger)]" />
            <span>
              <strong>Enfocando alerta activa:</strong> {focusedAlert.message} (
              {focusedAlert.location_zone_id}
              {focusedAlert.location_text ? ` · ${focusedAlert.location_text}` : ''})
            </span>
          </div>
          <button
            type="button"
            onClick={() => onClearFocus?.()}
            className="brutal-btn bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
          >
            Ver todo el plano
          </button>
        </div>
      )}

      {/* 2. SELECTOR RÁPIDO DE LAS 8 ÁREAS */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {zones.map((z) => {
          const isSel = selectedZone?.id === z.id;
          const isMe = me.zone_id === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => handleSelectZone(z.id)}
              className={`brutal-btn inline-flex min-h-10 shrink-0 items-center gap-1.5 px-3 text-xs font-extrabold uppercase cursor-pointer ${
                isSel
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <span
                className="inline-block h-2.5 w-2.5 border border-[var(--brand-midnight)]"
                style={{ backgroundColor: z.color_hex }}
              />
              {z.id} · {z.short_name}
              {isMe && <span className="font-mono-num text-[10px]">(TÚ)</span>}
            </button>
          );
        })}
      </div>

      {/* 3. LAYOUT SPLIT DESKTOP (Mapa a la izquierda 7 cols + Panel detalle a la derecha 5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PabellonMapCanvas
            key={focusedAlert ? `focus-${focusedAlert.id}` : 'main-map'}
            zones={zones}
            profiles={profiles}
            alerts={alerts}
            myZoneId={me.zone_id}
            selectedZoneId={selectedZone?.id ?? null}
            onSelectZone={handleSelectZone}
            mode={focusedAlert ? 'focus' : 'view'}
            focusAlert={focusedAlert}
            heightClassName="h-[520px] lg:h-[640px]"
          />
        </div>

        {/* Panel de Detalle del Área Seleccionada + Leyenda de Credenciales */}
        <div className="space-y-4 lg:col-span-5">
          {selectedZone && (
            <section className="brutal-box overflow-hidden">
              <div
                className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-4 py-3"
                style={{ backgroundColor: selectedZone.color_hex }}
              >
                <span className="font-mono-num text-xs font-black uppercase text-[#090F24]">
                  {selectedZone.id} · {selectedZone.staff_target}
                </span>
                <span className="font-mono-num border border-[#090F24] bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#090F24]">
                  {selectedStaff.length} EN EQUIPO
                </span>
              </div>

              {selectedZone.image_url && (
                <div className="border-b-2 border-[var(--border-ink)] bg-[var(--bg-canvas)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedZone.image_url}
                    alt={`Foto referencia ${selectedZone.name}`}
                    className="max-h-48 w-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3 p-4">
                <div>
                  <h2 className="font-display text-lg font-extrabold uppercase text-[var(--text-primary)]">
                    {selectedZone.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {selectedZone.location}
                  </p>
                </div>

                <div className="border-l-4 border-[var(--accent-live)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                  <strong className="uppercase text-[var(--accent-live)]">Control de acceso:</strong>{' '}
                  {selectedZone.access_rule}
                </div>

                <div className="border-l-4 border-[var(--accent-warn)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                  <strong className="uppercase text-[var(--accent-warn)]">Regla de oro:</strong>{' '}
                  {selectedZone.golden_rule}
                </div>

                {selectedZone.details && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-primary)]">
                    {selectedZone.details}
                  </p>
                )}

                <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-primary)]">
                  {selectedZone.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>

                {/* Alertas abiertas en esta área */}
                {selectedAlerts.length > 0 && (
                  <div className="border-2 border-[var(--status-danger)] bg-[var(--bg-elevated)] p-2.5 text-xs">
                    <div className="font-mono-num font-extrabold uppercase text-[var(--status-danger)]">
                      Alertas activas en {selectedZone.id} ({selectedAlerts.length})
                    </div>
                    {selectedAlerts.map((a) => (
                      <p key={a.id} className="mt-1 font-semibold text-[var(--text-primary)]">
                        • {a.message}
                      </p>
                    ))}
                  </div>
                )}

                {/* Equipo asignado con estado en vivo */}
                <div className="border-t-2 border-[var(--border-subtle)] pt-3">
                  <div className="mb-2 flex items-center gap-1.5 font-mono-num text-[11px] font-extrabold uppercase text-[var(--text-secondary)]">
                    <Users className="h-3.5 w-3.5" />
                    Voluntarios asignados ({selectedStaff.length})
                  </div>
                  {selectedStaff.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Sin voluntarios asignados aún en esta área.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedStaff.map((p) => {
                        const st = PRESENCE_INFO[p.presence_status];
                        return (
                          <span
                            key={p.id}
                            className="brutal-stamp inline-flex items-center gap-1.5 bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-bold text-[var(--text-primary)]"
                          >
                            <span
                              className="inline-block h-2 w-2"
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

                {/* Accesos rápidos */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedZone.id === 'Z2' && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('ahora', 'main_stage')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
                    >
                      Ver Charlas Principal <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {selectedZone.id === 'Z3' && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('ahora', 'workshops')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-warn)] px-3 text-xs font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
                    >
                      Ver Talleres (~250) <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {selectedZone.id === 'Z6' && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('redes')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
                    >
                      Ir a Dinámicas de Redes <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {(selectedZone.id === 'Z5' || selectedZone.id === 'Z7') && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab('guia')}
                      className="brutal-btn inline-flex h-9 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
                    >
                      Abrir Directorio Stands <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Leyenda de Credenciales (Regla RN-04) */}
          <section className="brutal-box p-4">
            <div className="mb-2.5 font-mono-num text-[11px] font-extrabold uppercase tracking-wider text-[var(--accent-live)]">
              CONTROL DE ACCESO (MANILLA Y GAFETES)
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div className="border-l-4 border-[var(--zone-z4)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                <strong>VIP / Speakers / Sponsors:</strong> Manilla VIP (+2 Filas VIP + Backstage)
              </div>
              <div className="border-l-4 border-[var(--zone-z3)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                <strong>Talleres:</strong> Gafete Talleres (+Sala Talleres ~250)
              </div>
              <div className="border-l-4 border-[var(--accent-primary)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                <strong>General:</strong> Gafete General (Conferencias + Stands)
              </div>
              <div className="border-l-4 border-[var(--status-ok)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                <strong>Staff:</strong> Polera + Gafete Oficial
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
