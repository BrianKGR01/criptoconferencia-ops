'use client';

import { ArrowRight, MapPin, RotateCcw, Users, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useOps } from '@/features/ops/OpsProvider';
import { PRESENCE_INFO } from '@/lib/presence/rules';
import type { ScheduleTrack } from '@/lib/types/ops';

interface PabellonMapViewProps {
  onJumpToTab: (tab: 'ahora' | 'redes' | 'guia', track?: ScheduleTrack) => void;
}

const PIN_POSITIONS: Record<string, { x: number; y: number }> = {
  Z1: { x: 384, y: 718 },
  Z2: { x: 168, y: 250 },
  Z3: { x: 305, y: 654 },
  Z4: { x: 396, y: 96 },
  Z5: { x: 469, y: 662 },
  Z6: { x: 366, y: 444 },
  Z7: { x: 410, y: 626 },
  Z8: { x: 310, y: 456 },
};

export function PabellonMapView({ onJumpToTab }: PabellonMapViewProps) {
  const { me, zones, profiles, alerts } = useOps();
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(me.zone_id || 'Z1');
  const [zoom, setZoom] = useState(1);

  const openAlertsByZone = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of alerts) {
      if (a.status === 'resuelta') continue;
      const z = a.location_zone_id || a.target_zone_id;
      if (z) map.set(z, (map.get(z) ?? 0) + 1);
    }
    return map;
  }, [alerts]);

  const staffByZone = useMemo(() => {
    const map = new Map<string, typeof profiles>();
    for (const p of profiles) {
      if (!p.zone_id) continue;
      const list = map.get(p.zone_id) ?? [];
      list.push(p);
      map.set(p.zone_id, list);
    }
    return map;
  }, [profiles]);

  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? null;
  const selectedStaff = selectedZoneId ? staffByZone.get(selectedZoneId) ?? [] : [];
  const selectedAlerts = selectedZoneId
    ? alerts.filter(
        (a) =>
          a.status !== 'resuelta' &&
          (a.location_zone_id === selectedZoneId || a.target_zone_id === selectedZoneId)
      )
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Mapa Aéreo — Pabellón Brasil
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            35,85 m × 91,50 m · Toca cualquier pin (<strong className="text-[var(--text-primary)]">Z1–Z8</strong>) para ver equipo en vivo y accesos.
          </p>
        </div>

        {/* Controles de zoom */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.25).toFixed(2))))}
            aria-label="Alejar mapa"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Restablecer zoom"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
            aria-label="Acercar mapa"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Chips rápidos Z1-Z8 */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {zones.map((z) => {
          const isMe = me.zone_id === z.id;
          const isSel = selectedZoneId === z.id;
          const alertCount = openAlertsByZone.get(z.id) ?? 0;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => setSelectedZoneId(z.id)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                isSel
                  ? 'border-[var(--accent-live)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: z.color_hex }}
              />
              {z.id} · {z.short_name}
              {isMe && <span className="font-mono-num text-[10px] opacity-90">(TÚ)</span>}
              {alertCount > 0 && (
                <span className="font-mono-num rounded-full bg-[var(--status-danger)] px-1.5 text-[10px] text-white">
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Lienzo táctil SVG con paneo/zoom */}
      <div className="surface-card overflow-auto p-2.5">
        <div
          className="mx-auto transition-transform duration-150"
          style={{ width: `${Math.round(zoom * 100)}%`, maxWidth: zoom === 1 ? '540px' : 'none' }}
        >
          <svg
            viewBox="0 0 680 858"
            className="block h-auto w-full rounded-[var(--radius-md)]"
            role="img"
            aria-label="Plano aéreo interactivo del Pabellón Brasil"
          >
            <defs>
              <pattern id="map-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="#1E3158"
                  strokeWidth="0.6"
                  strokeOpacity="0.5"
                />
              </pattern>
            </defs>

            {/* Fondo arquitectónico Summit */}
            <rect width="680" height="858" rx="12" fill="#090F24" />
            <rect width="680" height="858" rx="12" fill="url(#map-grid)" />
            <rect
              x="1"
              y="1"
              width="678"
              height="856"
              rx="11"
              fill="none"
              stroke="#2563EB"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />

            <text
              x="340"
              y="34"
              textAnchor="middle"
              fontWeight="700"
              fontSize="14"
              letterSpacing="2"
              fill="#FFFFFF"
            >
              PABELLÓN BRASIL · FEXPOCRUZ
            </text>
            <text x="340" y="50" textAnchor="middle" fontSize="8.5" fill="#22D3EE">
              35,85 m × 91,50 m · TOCA UN SECTOR (Z1–Z8)
            </text>

            {/* Perímetro estructural */}
            <rect x="158" y="74" width="404" height="674" rx="4" fill="#0B132B" stroke="#E2E8F0" strokeWidth="2.4" />

            {/* Salida Norte */}
            <line x1="338" y1="92" x2="338" y2="58" stroke="#F87171" strokeWidth="2.4" />
            <polygon points="338,54 333,63 343,63" fill="#F87171" />
            <text x="372" y="67" fontSize="8.5" fontWeight="700" fill="#F87171">
              SALIDA NORTE
            </text>

            {/* Z4 · ÁREA VIP + BACKSTAGE */}
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z4')}>
              <rect
                x="424"
                y="78"
                width="134"
                height="36"
                rx="4"
                fill="#2A0F1A"
                stroke="#EF4444"
                strokeWidth={selectedZoneId === 'Z4' ? '2.8' : '1.6'}
                strokeDasharray="5 3"
              />
              <text x="491" y="94" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FCA5A5">
                ÁREA VIP + BACKSTAGE
              </text>
              <text x="491" y="106" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#F87171">
                SOLO MANILLA VIP / SPK / SPON
              </text>
            </g>

            {/* Z2 · ÁREA DE CONFERENCIAS */}
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z2')}>
              <rect
                x="166"
                y="118"
                width="388"
                height="270"
                rx="5"
                fill="#121536"
                stroke="#6366F1"
                strokeWidth={selectedZoneId === 'Z2' ? '3' : '1.8'}
              />
              <text x="176" y="132" fontSize="8.8" fontWeight="700" fill="#A5B4FC">
                ÁREA DE CONFERENCIAS · 1.045 SILLAS
              </text>
              <rect x="270" y="136" width="180" height="24" rx="3.5" fill="#312E81" stroke="#818CF8" strokeWidth="1.2" />
              <text x="360" y="151" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF">
                ESCENARIO + PANTALLA LED
              </text>
              <rect x="285" y="168" width="150" height="14" rx="7" fill="#F58220" />
              <text x="360" y="178" textAnchor="middle" fontSize="7" fontWeight="700" fill="#090F24">
                ★ 2 PRIMERAS FILAS VIP ★
              </text>
              {[
                { x: 182, y: 188, w: 96, h: 64, l: '160' },
                { x: 292, y: 188, w: 136, h: 64, l: '230' },
                { x: 442, y: 188, w: 96, h: 64, l: '160' },
                { x: 182, y: 264, w: 96, h: 72, l: '144' },
                { x: 292, y: 264, w: 136, h: 72, l: '207' },
                { x: 442, y: 264, w: 96, h: 72, l: '144' },
              ].map((b) => (
                <g key={`${b.x}-${b.y}`}>
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="3" fill="#171E47" stroke="#4F46E5" strokeOpacity="0.7" />
                  <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#E0E7FF">
                    {b.l} sillas
                  </text>
                </g>
              ))}
              <rect x="331" y="346" width="58" height="32" rx="3" fill="#0F172A" stroke="#818CF8" strokeDasharray="3 2" />
              <text x="360" y="365" textAnchor="middle" fontSize="7" fontWeight="700" fill="#C7D2FE">
                SONIDO
              </text>
            </g>

            {/* Islas Refrigerio + Z6 Backing */}
            <rect x="174" y="396" width="154" height="36" rx="4" fill="#0C2438" stroke="#22D3EE" strokeDasharray="4 3" />
            <text x="251" y="418" textAnchor="middle" fontSize="8" fontWeight="700" fill="#67E8F9">
              REFRIGERIO / COFFEE
            </text>
            <rect x="404" y="396" width="144" height="36" rx="4" fill="#0C2438" stroke="#22D3EE" strokeDasharray="4 3" />
            <text x="476" y="418" textAnchor="middle" fontSize="8" fontWeight="700" fill="#67E8F9">
              REFRIGERIO / COFFEE
            </text>
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z6')}>
              <rect
                x="334"
                y="396"
                width="64"
                height="36"
                rx="4"
                fill="#32112B"
                stroke="#EC4899"
                strokeWidth={selectedZoneId === 'Z6' ? '2.8' : '1.5'}
              />
              <text x="366" y="413" textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#F9A8D4">
                BACKING
              </text>
              <text x="366" y="424" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#FBCFE8">
                PHOTOCALL
              </text>
            </g>

            {/* Z3 · Sala de Talleres */}
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z3')}>
              <rect
                x="166"
                y="530"
                width="136"
                height="214"
                rx="5"
                fill="#2A170B"
                stroke="#FB923C"
                strokeWidth={selectedZoneId === 'Z3' ? '3' : '1.8'}
              />
              <text x="234" y="546" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#FDBA74">
                SALA DE TALLERES
              </text>
              <rect x="188" y="552" width="92" height="14" rx="7" fill="#F58220" />
              <text x="234" y="562" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#090F24">
                ~250 SILLAS
              </text>
              <rect x="178" y="574" width="112" height="18" rx="2.5" fill="#431F0B" stroke="#FB923C" strokeDasharray="3 2" />
              <text x="234" y="586" textAnchor="middle" fontSize="7" fontWeight="700" fill="#FED7AA">
                TARIMA + PANTALLA
              </text>
              <rect x="298" y="676" width="8" height="30" rx="2" fill="#10B981" />
              <text x="292" y="694" textAnchor="end" fontSize="6.5" fontWeight="700" fill="#6EE7B7">
                PUERTA ÚNICA
              </text>
            </g>

            {/* Stands Sponsors 19-21 & 13-18 */}
            {[
              { n: '19', l: 'ATC Red Enlace', y: 478 },
              { n: '20', l: 'Mesa de Pagos', y: 506 },
              { n: '21', l: 'Meru', y: 534 },
            ].map((s) => (
              <g key={s.n} className="cursor-pointer" onClick={() => setSelectedZoneId('Z5')}>
                <rect x="330" y={s.y} width="84" height="24" rx="3" fill="#102A5C" stroke="#4FA8FF" />
                <text x="342" y={s.y + 15} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">
                  {s.n}
                </text>
                <text x="355" y={s.y + 15} fontSize="7.3" fontWeight="700" fill="#E2ECFF">
                  {s.l}
                </text>
              </g>
            ))}
            <rect x="442" y="478" width="52" height="70" rx="4" fill="#10254D" stroke="#3B82F6" />
            <text x="468" y="516" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#93C5FD">
              13–18
            </text>

            {/* Z7 · P1 Binance & P2 OKX */}
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z7')}>
              <rect x="330" y="582" width="66" height="34" rx="4" fill="#0B2239" stroke="#22D3EE" strokeWidth={selectedZoneId === 'Z7' ? '2.8' : '1.6'} />
              <text x="363" y="602" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
                P2 · OKX
              </text>
              <rect x="424" y="582" width="76" height="34" rx="4" fill="#2A2108" stroke="#FACC15" strokeWidth={selectedZoneId === 'Z7' ? '2.8' : '1.6'} />
              <text x="462" y="602" textAnchor="middle" fontSize="9.2" fontWeight="700" fill="#FDE047">
                P1 · BINANCE
              </text>
            </g>

            {/* Z5 · Comunidades & Networking */}
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z5')}>
              <rect x="178" y="476" width="114" height="38" rx="3" fill="#0D2C26" stroke="#10B981" />
              <text x="235" y="498" textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#6EE7B7">
                COMUNIDADES 22–31
              </text>
              <rect x="526" y="478" width="24" height="232" rx="3" fill="#0D2C26" stroke="#10B981" />
              <text x="538" y="594" textAnchor="middle" transform="rotate(-90, 538, 594)" fontSize="7.5" fontWeight="700" fill="#6EE7B7">
                COMUNIDADES 1–12
              </text>
              <rect x="418" y="684" width="102" height="30" rx="4" fill="#063329" stroke="#10B981" strokeWidth={selectedZoneId === 'Z5' ? '2.6' : '1.5'} />
              <text x="469" y="698" textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#A7F3D0">
                NETWORKING
              </text>
              <text x="469" y="709" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#34D399">
                &quot;TE CONECTAMOS&quot;
              </text>
              <rect x="418" y="721" width="122" height="18" rx="2" fill="#0D2C26" stroke="#10B981" />
              <text x="479" y="733" textAnchor="middle" fontSize="7" fontWeight="700" fill="#6EE7B7">
                COMUNIDADES 32–36
              </text>
            </g>

            {/* Z1 · Acreditación & Ingreso Sur */}
            <g className="cursor-pointer" onClick={() => setSelectedZoneId('Z1')}>
              <rect x="334" y="676" width="44" height="64" rx="4" fill="#2E1B08" stroke="#F58220" strokeDasharray="4 2" strokeWidth={selectedZoneId === 'Z1' ? '2.6' : '1.6'} />
              <text x="356" y="708" textAnchor="middle" transform="rotate(-90, 356, 708)" fontSize="7.4" fontWeight="700" fill="#FDBA74">
                ACREDITACIÓN
              </text>
              <line x1="398" y1="812" x2="398" y2="754" stroke="#F58220" strokeWidth="3" />
              <polygon points="398,748 392,758 404,758" fill="#F58220" />
              <text x="398" y="826" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F58220">
                INGRESO SUR · ROCA Y CORONADO
              </text>
              <rect x="172" y="762" width="204" height="44" rx="4" fill="#1C1410" stroke="#F58220" />
              <text x="182" y="777" fontSize="7.6" fontWeight="700" fill="#FDBA74">
                PLAN A: Boleterías Roca y Coronado
              </text>
              <text x="182" y="790" fontSize="6.8" fill="#FDE68A">
                PLAN B: Puerta Pabellón Brasil
              </text>
              <text x="182" y="801" fontSize="6.3" fill="#94A3B8">
                Ticketeg + Lista Especial · Manilla VIP / Gafetes
              </text>
            </g>

            {/* Patio de comidas */}
            <rect x="434" y="762" width="128" height="46" rx="4" fill="#0C2438" stroke="#22D3EE" strokeDasharray="4 3" />
            <text x="498" y="784" textAnchor="middle" fontSize="8.4" fontWeight="700" fill="#67E8F9">
              PATIO DE COMIDAS
            </text>
            <text x="498" y="796" textAnchor="middle" fontSize="6.8" fill="#A5F3FC">
              (EXTERIOR SUR)
            </text>

            {/* Pines interactivos Z1–Z8 con pulso "Tu posición" y alertas activas */}
            {zones.map((z) => {
              const pos = PIN_POSITIONS[z.id];
              if (!pos) return null;
              const isMe = me.zone_id === z.id;
              const isSel = selectedZoneId === z.id;
              const countHere = (staffByZone.get(z.id) ?? []).filter(
                (p) => p.presence_status === 'en_puesto' || p.presence_status === 'en_movimiento'
              ).length;
              const alertCnt = openAlertsByZone.get(z.id) ?? 0;

              return (
                <g
                  key={z.id}
                  transform={`translate(${pos.x},${pos.y})`}
                  className="cursor-pointer"
                  onClick={() => setSelectedZoneId(z.id)}
                >
                  {isMe && (
                    <circle
                      r="26"
                      fill="#22D3EE"
                      fillOpacity="0.28"
                      stroke="#22D3EE"
                      strokeWidth="2"
                      className="live-dot"
                    />
                  )}
                  <circle
                    r={isSel ? 17 : 14}
                    fill={z.color_hex}
                    stroke={isSel ? '#FFFFFF' : '#090F24'}
                    strokeWidth={isSel ? 3 : 2.2}
                  />
                  <text y="4" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#090F24">
                    {z.id}
                  </text>
                  {countHere > 0 && (
                    <g transform="translate(13,-14)">
                      <circle r="8.5" fill="#10B981" stroke="#090F24" strokeWidth="1.5" />
                      <text y="3" textAnchor="middle" fontSize="8" fontWeight="700" fill="#090F24">
                        {countHere}
                      </text>
                    </g>
                  )}
                  {alertCnt > 0 && (
                    <g transform="translate(-14,-14)">
                      <circle r="8.5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.5" className="live-dot" />
                      <text y="3" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">
                        !
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Leyenda de Credenciales (Manilla VIP vs Gafetes) */}
      <div className="surface-card p-3.5">
        <div className="font-mono-num mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
          CONTROL DE ACCESO (MANILLA Y GAFETES)
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="elevated-box border-l-4 border-l-[var(--status-danger)] px-2.5 py-2">
            <strong>VIP / Spk / Spon:</strong> Manilla VIP · +2 Filas VIP + Backstage
          </div>
          <div className="elevated-box border-l-4 border-l-[var(--zone-z3)] px-2.5 py-2">
            <strong>Talleres:</strong> Gafete Talleres · +Sala Talleres (~250)
          </div>
          <div className="elevated-box border-l-4 border-l-[var(--accent-primary)] px-2.5 py-2">
            <strong>General:</strong> Gafete General · Conferencias + Stands
          </div>
          <div className="elevated-box border-l-4 border-l-[var(--text-primary)] px-2.5 py-2">
            <strong>Staff:</strong> Polera + Gafete Oficial
          </div>
        </div>
      </div>

      {/* Bottom Sheet de la Zona Seleccionada */}
      {selectedZone && (
        <div className="surface-card overflow-hidden border-[var(--border-strong)]">
          <div className="h-1.5 w-full" style={{ backgroundColor: selectedZone.color_hex }} />
          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono-num rounded px-2 py-0.5 text-xs font-bold text-[var(--brand-midnight)]"
                    style={{ backgroundColor: selectedZone.color_hex }}
                  >
                    {selectedZone.id}
                  </span>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {selectedZone.name}
                  </h3>
                  {me.zone_id === selectedZone.id && (
                    <span className="font-mono-num rounded-full bg-[var(--accent-live)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-midnight)]">
                      TU POSICIÓN
                    </span>
                  )}
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-warn)]" />
                  {selectedZone.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedZoneId(null)}
                aria-label="Cerrar ficha de zona"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)]">
              <strong>Regla de acceso:</strong> {selectedZone.access_rule}
            </div>

            {selectedAlerts.length > 0 && (
              <div className="mt-2.5 rounded-[var(--radius-sm)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                <strong className="text-[var(--status-danger)]">
                  {selectedAlerts.length} alerta(s) activa(s) en {selectedZone.id}:
                </strong>{' '}
                {selectedAlerts[0]?.message}
              </div>
            )}

            {/* Equipo asignado en vivo */}
            <div className="mt-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                <Users className="h-3.5 w-3.5" />
                Equipo asignado ({selectedStaff.length}) · Meta: {selectedZone.staff_target}
              </div>
              {selectedStaff.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Aún sin voluntarios registrados en esta célula.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedStaff.map((p) => {
                    const pInfo = PRESENCE_INFO[p.presence_status];
                    return (
                      <span
                        key={p.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: pInfo.colorVar }}
                        />
                        <span className="font-semibold text-[var(--text-primary)]">
                          @{p.nickname || p.full_name}
                        </span>
                        {p.is_captain && (
                          <span className="font-mono-num text-[10px] font-bold text-[var(--accent-warn)]">
                            CAP
                          </span>
                        )}
                        <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          {p.shift}
                        </span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Accesos directos contextuales desde el mapa (CU-06) */}
            <div className="mt-3.5 flex flex-wrap gap-2">
              {selectedZone.id === 'Z2' && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('ahora', 'main_stage')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-fg)] cursor-pointer"
                >
                  Ver Cronograma de Charlas <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {selectedZone.id === 'Z3' && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('ahora', 'workshops')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-fg)] cursor-pointer"
                >
                  Ver Cronograma de Talleres <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {selectedZone.id === 'Z6' && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('redes')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-fg)] cursor-pointer"
                >
                  Ver Dinámicas y Sorteo <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {(selectedZone.id === 'Z5' || selectedZone.id === 'Z7') && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('guia')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-fg)] cursor-pointer"
                >
                  Ver Directorio de Sponsors <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
