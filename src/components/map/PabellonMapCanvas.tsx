'use client';

import {
  Box,
  Compass,
  Crosshair,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { AlertItem, Profile, Zone } from '@/lib/types/ops';

export const ZONE_ANCHORS: Record<string, { x: number; y: number; zoom: number }> = {
  Z1: { x: 340, y: 728, zoom: 1.85 },
  Z2: { x: 340, y: 245, zoom: 1.55 },
  Z3: { x: 235, y: 635, zoom: 1.9 },
  Z4: { x: 455, y: 95, zoom: 2.15 },
  Z5: { x: 470, y: 660, zoom: 1.95 },
  Z6: { x: 345, y: 425, zoom: 2.0 },
  Z7: { x: 380, y: 585, zoom: 1.95 },
  Z8: { x: 340, y: 485, zoom: 1.75 },
};

export function inferZoneFromPoint(x: number, y: number): string {
  if (y < 145 && x > 365) return 'Z4';
  if (y < 385) return 'Z2';
  if (y >= 385 && y <= 465 && x >= 295 && x <= 395) return 'Z6';
  if (y >= 520 && y <= 760 && x <= 315) return 'Z3';
  if (y >= 540 && y <= 650 && x > 315 && x <= 460) return 'Z7';
  if (y >= 655 && x <= 430) return 'Z1';
  if (y >= 620 && x > 430) return 'Z5';
  return 'Z8';
}

function subscribeTheme(cb: () => void) {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(() => cb());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

function getThemeSnapshot(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

export interface PabellonMapCanvasProps {
  zones: Zone[];
  profiles?: Profile[];
  alerts?: AlertItem[];
  myZoneId?: string | null;
  selectedZoneId?: string | null;
  onSelectZone?: (zoneId: string) => void;
  mode?: 'view' | 'pick' | 'focus';
  pickedPoint?: { x: number; y: number } | null;
  onPickPoint?: (pt: { x: number; y: number; inferredZoneId: string }) => void;
  focusAlert?: AlertItem | null;
  heightClassName?: string;
  allowFullscreen?: boolean;
}

interface Camera {
  x: number; // translate px relative to center
  y: number;
  scale: number;
}

function computeCameraForSvgPoint(svgX: number, svgY: number, scale: number): Camera {
  // SVG viewBox is 680 x 858, center is (340, 429)
  const dx = (340 - svgX) * 0.65 * scale;
  const dy = (429 - svgY) * 0.65 * scale;
  return { x: dx, y: dy, scale };
}

export function PabellonMapCanvas({
  zones,
  profiles = [],
  alerts = [],
  myZoneId = null,
  selectedZoneId = null,
  onSelectZone,
  mode = 'view',
  pickedPoint = null,
  onPickPoint,
  focusAlert = null,
  heightClassName = 'h-[520px] sm:h-[600px]',
  allowFullscreen = true,
}: PabellonMapCanvasProps) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => 'dark');

  const initialCamera = useMemo<Camera>(() => {
    if (focusAlert) {
      const fx = focusAlert.map_x ?? ZONE_ANCHORS[focusAlert.location_zone_id || 'Z1']?.x ?? 340;
      const fy = focusAlert.map_y ?? ZONE_ANCHORS[focusAlert.location_zone_id || 'Z1']?.y ?? 429;
      return computeCameraForSvgPoint(fx, fy, 1.9);
    }
    return { x: 0, y: 0, scale: 1 };
  }, [focusAlert]);

  const [camera, setCamera] = useState<Camera>(initialCamera);
  const [is3D, setIs3D] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [smooth, setSmooth] = useState(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{ x: number; y: number; camX: number; camY: number; moved: boolean } | null>(
    null
  );
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);

  const openAlerts = useMemo(() => alerts.filter((a) => a.status !== 'resuelta'), [alerts]);

  const openAlertsByZone = useMemo(() => {
    const m = new Map<string, AlertItem[]>();
    for (const a of openAlerts) {
      const z = a.location_zone_id || a.target_zone_id;
      if (!z) continue;
      const list = m.get(z) ?? [];
      list.push(a);
      m.set(z, list);
    }
    return m;
  }, [openAlerts]);

  const staffCountByZone = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of profiles) {
      if (!p.zone_id) continue;
      m.set(p.zone_id, (m.get(p.zone_id) ?? 0) + 1);
    }
    return m;
  }, [profiles]);

  const focusOnZone = useCallback(
    (zoneId: string) => {
      onSelectZone?.(zoneId);
      const anchor = ZONE_ANCHORS[zoneId];
      if (!anchor) return;
      setSmooth(true);
      setCamera(computeCameraForSvgPoint(anchor.x, anchor.y, anchor.zoom));
    },
    [onSelectZone]
  );

  const resetCamera = useCallback(() => {
    setSmooth(true);
    setCamera({ x: 0, y: 0, scale: 1 });
  }, []);

  // Convertir coordenadas de cliente a coordenadas exactas del SVG (680x858)
  const clientToSvgPoint = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.round(((clientX - rect.left) / rect.width) * 680);
    const y = Math.round(((clientY - rect.top) / rect.height) * 858);
    if (x < 0 || x > 680 || y < 0 || y > 858) return null;
    return { x, y };
  }, []);

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    setSmooth(false);
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setCamera((prev) => ({
      ...prev,
      scale: Math.min(3.2, Math.max(0.85, Number((prev.scale * factor).toFixed(3)))),
    }));
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        camX: camera.x,
        camY: camera.y,
        moved: false,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const [p0, p1] = Array.from(pointersRef.current.values());
      if (p0 && p1) {
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        pinchStartRef.current = { dist: Math.max(1, dist), scale: camera.scale };
        dragStartRef.current = null;
      }
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const [p0, p1] = Array.from(pointersRef.current.values());
      if (p0 && p1) {
        setSmooth(false);
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        const ratio = dist / pinchStartRef.current.dist;
        const nextScale = Math.min(3.2, Math.max(0.85, Number((pinchStartRef.current.scale * ratio).toFixed(3))));
        setCamera((prev) => ({ ...prev, scale: nextScale }));
      }
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 6) {
        dragStartRef.current.moved = true;
        setSmooth(false);
        setCamera((prev) => ({
          ...prev,
          x: Math.max(-420, Math.min(420, dragStartRef.current!.camX + dx)),
          y: Math.max(-500, Math.min(500, dragStartRef.current!.camY + dy)),
        }));
      }
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const wasDrag = dragStartRef.current?.moved ?? false;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      pinchStartRef.current = null;
    }

    // En modo "pick", un toque limpio fija la coordenada exacta para la alerta
    if (!wasDrag && mode === 'pick' && onPickPoint) {
      const pt = clientToSvgPoint(e.clientX, e.clientY);
      if (pt) {
        onPickPoint({ ...pt, inferredZoneId: inferZoneFromPoint(pt.x, pt.y) });
      }
    }
  }

  function handleDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (mode === 'pick') return;
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    setSmooth(true);
    if (camera.scale > 1.7) {
      resetCamera();
    } else if (pt) {
      setCamera(computeCameraForSvgPoint(pt.x, pt.y, 2.0));
    }
  }

  // Paleta nativa Dual-Theme (Dark Blueprint vs Light Architectural Paper)
  const pal =
    theme === 'light'
      ? {
          bg: '#FAF7F0',
          grid: '#DDD5C5',
          shell: '#FFFFFF',
          wall: '#090F24',
          title: '#090F24',
          subtitle: '#0F468C',
          muted: '#475569',
          confFill: '#E0E7FF',
          confStroke: '#3730A3',
          confText: '#1E1B4B',
          stageFill: '#1E3A8A',
          stageText: '#FFFFFF',
          vipFill: '#FEE2E2',
          vipStroke: '#DC2626',
          vipText: '#991B1B',
          vipRowFill: '#FEF3C7',
          vipRowStroke: '#D97706',
          vipRowText: '#92400E',
          workshopFill: '#FFEDD5',
          workshopStroke: '#EA580C',
          workshopText: '#9A3412',
          coffeeFill: '#E0F2FE',
          coffeeStroke: '#0284C7',
          coffeeText: '#075985',
          pressFill: '#FCE7F3',
          pressStroke: '#DB2777',
          pressText: '#831843',
          sponsorFill: '#DBEAFE',
          sponsorStroke: '#1D4ED8',
          sponsorText: '#1E3A8A',
          p1Fill: '#FEF9C3',
          p1Stroke: '#CA8A04',
          p1Text: '#713F12',
          p2Fill: '#CFFAFE',
          p2Stroke: '#0891B2',
          p2Text: '#164E63',
          commFill: '#D1FAE5',
          commStroke: '#059669',
          commText: '#065F46',
          accredFill: '#FFEDD5',
          accredStroke: '#EA580C',
          accredText: '#9A3412',
          seatBox: '#C7D2FE',
          pinRing: '#090F24',
        }
      : {
          bg: '#070D1F',
          grid: '#162850',
          shell: '#0B1329',
          wall: '#38BDF8',
          title: '#F8FAFC',
          subtitle: '#22D3EE',
          muted: '#94A3B8',
          confFill: '#171645',
          confStroke: '#818CF8',
          confText: '#E0E7FF',
          stageFill: '#1E3A8A',
          stageText: '#FFFFFF',
          vipFill: '#3B0F1A',
          vipStroke: '#F87171',
          vipText: '#FECACA',
          vipRowFill: '#451A03',
          vipRowStroke: '#F59E0B',
          vipRowText: '#FDE68A',
          workshopFill: '#331A09',
          workshopStroke: '#FB923C',
          workshopText: '#FED7AA',
          coffeeFill: '#082F49',
          coffeeStroke: '#38BDF8',
          coffeeText: '#BAE6FD',
          pressFill: '#3D0F2B',
          pressStroke: '#F472B6',
          pressText: '#FBCFE8',
          sponsorFill: '#0F254A',
          sponsorStroke: '#60A5FA',
          sponsorText: '#DBEAFE',
          p1Fill: '#332404',
          p1Stroke: '#FACC15',
          p1Text: '#FEF08A',
          p2Fill: '#082D3B',
          p2Stroke: '#22D3EE',
          p2Text: '#A5F3FC',
          commFill: '#062C22',
          commStroke: '#34D399',
          commText: '#A7F3D0',
          accredFill: '#3A1D08',
          accredStroke: '#F58220',
          accredText: '#FED7AA',
          seatBox: '#1E1B5E',
          pinRing: '#FFFFFF',
        };

  const mapContent = (
    <div
      className={`relative flex flex-col overflow-hidden border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] ${
        isFullscreen ? 'fixed inset-0 z-50 h-dvh w-screen border-0' : `${heightClassName} brutal-box`
      }`}
    >
      {/* Barra superior flotante de controles táctiles modernos */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[var(--accent-live)]" />
          <span className="font-mono-num text-[11px] font-extrabold uppercase text-[var(--text-primary)]">
            {mode === 'pick'
              ? 'TOCA EL PUNTO EXACTO EN EL PLANO'
              : 'PABELLÓN BRASIL · 35,85 × 91,50 M'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {mode !== 'pick' && (
            <button
              type="button"
              onClick={() => setIs3D((v) => !v)}
              className={`brutal-btn inline-flex h-8 items-center gap-1 px-2.5 font-mono-num text-[11px] font-extrabold uppercase cursor-pointer ${
                is3D
                  ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
              title="Alternar vista 2D / Perspectiva 3D"
            >
              <Box className="h-3.5 w-3.5" />
              {is3D ? '3D ON' : '2D'}
            </button>
          )}

          <button
            type="button"
            onClick={resetCamera}
            aria-label="Restablecer vista del mapa"
            className="brutal-btn inline-flex h-8 items-center gap-1 bg-[var(--bg-elevated)] px-2.5 font-mono-num text-[11px] font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Encuadrar</span>
          </button>

          {allowFullscreen && (
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver mapa en pantalla completa'}
              className="brutal-btn inline-flex h-8 items-center gap-1 bg-[var(--accent-primary)] px-2.5 font-mono-num text-[11px] font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Cerrar</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Pantalla completa</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Zona interactiva con Pan + Pinch + Wheel + Double-click + Auto-zoom */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        className={`map-3d-stage relative flex flex-1 touch-none items-center justify-center overflow-hidden select-none ${
          mode === 'pick' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
        style={{ backgroundColor: pal.bg }}
      >
        {/* Pista discreta de gestos */}
        <div className="pointer-events-none absolute bottom-2 left-2 z-10 border border-[var(--border-ink)] bg-[var(--bg-surface)]/90 px-2 py-1 font-mono-num text-[10px] font-bold text-[var(--text-secondary)]">
          {mode === 'pick'
            ? 'Toca cualquier lugar para fijar el pin · Arrastra para mover'
            : 'Rueda / Pellizco = Zoom · Arrastra = Mover · Toca un área = Auto-zoom'}
        </div>

        {/* Zoom actual badge */}
        <div className="pointer-events-none absolute bottom-2 right-2 z-10 border border-[var(--border-ink)] bg-[var(--bg-surface)]/90 px-2 py-1 font-mono-num text-[10px] font-extrabold text-[var(--text-primary)]">
          {Math.round(camera.scale * 100)}%
        </div>

        <div
          className={`flex h-full w-full items-center justify-center ${
            smooth ? 'transition-transform duration-300 ease-out' : ''
          }`}
          style={{
            transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.scale})`,
          }}
        >
          <div className={`h-full max-h-[96%] w-auto transition-transform duration-500 ${is3D ? 'map-3d-tilted' : ''}`}>
            <svg
              ref={svgRef}
              viewBox="0 0 680 858"
              className="block h-full w-auto max-w-full"
              role="img"
              aria-label="Plano aéreo interactivo del Pabellón Brasil"
            >
              <defs>
                <pattern id="pb-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke={pal.grid}
                    strokeWidth="0.9"
                  />
                </pattern>
              </defs>

              {/* Fondo y grilla arquitectónica */}
              <rect width="680" height="858" fill={pal.bg} />
              <rect width="680" height="858" fill="url(#pb-grid)" />

              {/* Encabezado arquitectónico */}
              <text x="340" y="28" fill={pal.title} fontSize="15" fontWeight="900" textAnchor="middle" letterSpacing="1.6">
                PABELLÓN BRASIL · FEXPOCRUZ
              </text>
              <text x="340" y="44" fill={pal.subtitle} fontSize="9.5" fontWeight="700" textAnchor="middle">
                NORTE ↑ SALIDA · SUR ↓ INGRESO ROCA Y CORONADO
              </text>

              {/* Muro exterior del pabellón */}
              <rect
                x="118"
                y="64"
                width="444"
                height="696"
                fill={pal.shell}
                stroke={pal.wall}
                strokeWidth="3"
              />

              {/* Flecha Salida Norte */}
              <path d="M 332 104 L 332 60" stroke="#EF4444" strokeWidth="2.8" />
              <polygon points="332,52 325,64 339,64" fill="#EF4444" />
              <text x="346" y="74" fill="#EF4444" fontSize="8.5" fontWeight="900">
                SALIDA NORTE
              </text>

              {/* ====== Z4 · ÁREA VIP + BACKSTAGE (Clickeable) ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z4')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect
                  x="398"
                  y="70"
                  width="156"
                  height="64"
                  fill={pal.vipFill}
                  stroke={selectedZoneId === 'Z4' ? '#F58220' : pal.vipStroke}
                  strokeWidth={selectedZoneId === 'Z4' ? 3.5 : 2}
                />
                <text x="476" y="96" fill={pal.vipText} fontSize="10.5" fontWeight="900" textAnchor="middle">
                  ÁREA VIP + BACKSTAGE
                </text>
                <text x="476" y="112" fill={pal.vipText} fontSize="8" fontWeight="700" textAnchor="middle">
                  SOLO MANILLA VIP · SPEAKERS · SPONSORS
                </text>
              </g>

              {/* ====== Z2 · ESCENARIO PRINCIPAL / CONFERENCIAS (Clickeable) ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z2')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect
                  x="128"
                  y="142"
                  width="424"
                  height="244"
                  fill={pal.confFill}
                  stroke={selectedZoneId === 'Z2' ? '#F58220' : pal.confStroke}
                  strokeWidth={selectedZoneId === 'Z2' ? 3.5 : 2}
                />
                <text x="140" y="158" fill={pal.confText} fontSize="9.5" fontWeight="900">
                  AUDITORIO PRINCIPAL · 1.045 SILLAS
                </text>

                {/* Escenario + LED */}
                <rect x="242" y="164" width="196" height="32" fill={pal.stageFill} stroke={pal.wall} strokeWidth="1.5" />
                <text x="340" y="184" fill={pal.stageText} fontSize="10.5" fontWeight="900" textAnchor="middle">
                  ESCENARIO + PANTALLA LED
                </text>

                {/* 2 primeras filas VIP */}
                <rect
                  x="246"
                  y="202"
                  width="188"
                  height="18"
                  fill={pal.vipRowFill}
                  stroke={pal.vipRowStroke}
                  strokeWidth="1.5"
                />
                <text x="340" y="214" fill={pal.vipRowText} fontSize="8.2" fontWeight="900" textAnchor="middle">
                  ★ 2 PRIMERAS FILAS VIP (MANILLA VIP) ★
                </text>

                {/* 6 bloques de sillas */}
                {[
                  { x: 146, y: 228, w: 112, h: 52, lbl: '160 sillas' },
                  { x: 274, y: 228, w: 132, h: 52, lbl: '230 sillas' },
                  { x: 422, y: 228, w: 112, h: 52, lbl: '160 sillas' },
                  { x: 146, y: 290, w: 112, h: 50, lbl: '144 sillas' },
                  { x: 274, y: 290, w: 132, h: 50, lbl: '207 sillas' },
                  { x: 422, y: 290, w: 112, h: 50, lbl: '144 sillas' },
                ].map((b, i) => (
                  <g key={i}>
                    <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={pal.seatBox} stroke={pal.confStroke} strokeWidth="1" />
                    <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 4} fill={pal.confText} fontSize="9.5" fontWeight="800" textAnchor="middle">
                      {b.lbl}
                    </text>
                  </g>
                ))}

                {/* Cabina de sonido */}
                <rect x="306" y="348" width="68" height="28" fill={pal.shell} stroke={pal.confStroke} strokeWidth="1.2" />
                <text x="340" y="365" fill={pal.confText} fontSize="8" fontWeight="800" textAnchor="middle">
                  SONIDO
                </text>
              </g>

              {/* ====== Z8 · ISLAS REFRIGERIO / LOGÍSTICA MÓVIL ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z8')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect
                  x="134"
                  y="398"
                  width="154"
                  height="42"
                  fill={pal.coffeeFill}
                  stroke={selectedZoneId === 'Z8' ? '#F58220' : pal.coffeeStroke}
                  strokeWidth={selectedZoneId === 'Z8' ? 3 : 1.8}
                  strokeDasharray="5 3"
                />
                <text x="211" y="423" fill={pal.coffeeText} fontSize="9.5" fontWeight="900" textAnchor="middle">
                  COFFEE BREAK / REFRIGERIO
                </text>
                <rect
                  x="394"
                  y="398"
                  width="154"
                  height="42"
                  fill={pal.coffeeFill}
                  stroke={selectedZoneId === 'Z8' ? '#F58220' : pal.coffeeStroke}
                  strokeWidth={selectedZoneId === 'Z8' ? 3 : 1.8}
                  strokeDasharray="5 3"
                />
                <text x="471" y="423" fill={pal.coffeeText} fontSize="9.5" fontWeight="900" textAnchor="middle">
                  COFFEE BREAK / REFRIGERIO
                </text>
              </g>

              {/* ====== Z6 · BACKING DE PRENSA / PHOTOCALL ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z6')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect
                  x="298"
                  y="398"
                  width="86"
                  height="48"
                  fill={pal.pressFill}
                  stroke={selectedZoneId === 'Z6' ? '#F58220' : pal.pressStroke}
                  strokeWidth={selectedZoneId === 'Z6' ? 3.5 : 2}
                />
                <text x="341" y="418" fill={pal.pressText} fontSize="8.8" fontWeight="900" textAnchor="middle">
                  BACKING
                </text>
                <text x="341" y="431" fill={pal.pressText} fontSize="8" fontWeight="800" textAnchor="middle">
                  PHOTOCALL
                </text>
              </g>

              {/* ====== Z3 · SALA DE TALLERES (~250 SILLAS) ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z3')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect
                  x="156"
                  y="518"
                  width="148"
                  height="232"
                  fill={pal.workshopFill}
                  stroke={selectedZoneId === 'Z3' ? '#2563EB' : pal.workshopStroke}
                  strokeWidth={selectedZoneId === 'Z3' ? 3.5 : 2.2}
                />
                <text x="230" y="542" fill={pal.workshopText} fontSize="10.5" fontWeight="900" textAnchor="middle">
                  SALA DE TALLERES
                </text>
                <text x="230" y="558" fill={pal.workshopText} fontSize="9" fontWeight="800" textAnchor="middle">
                  ~250 SILLAS · GAFETE TALLER
                </text>
                <rect x="170" y="568" width="120" height="24" fill={pal.shell} stroke={pal.workshopStroke} strokeWidth="1.5" />
                <text x="230" y="584" fill={pal.workshopText} fontSize="8.5" fontWeight="800" textAnchor="middle">
                  TARIMA + PANTALLA
                </text>
                {/* Puerta única */}
                <rect x="298" y="646" width="12" height="32" fill="#10B981" stroke={pal.wall} strokeWidth="1.5" />
                <text x="292" y="666" fill="#10B981" fontSize="8" fontWeight="900" textAnchor="end">
                  PUERTA ÚNICA →
                </text>
              </g>

              {/* ====== SPONSORS 19-21, 13-18 Y MAIN SPONSORS Z7 (P1 BINANCE / P2 OKX) ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z7')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                {/* 19-21 */}
                {[
                  { y: 462, lbl: '19 · ATC Red Enlace' },
                  { y: 492, lbl: '20 · Mesa de Pagos' },
                  { y: 522, lbl: '21 · Meru' },
                ].map((s) => (
                  <g key={s.lbl}>
                    <rect x="314" y={s.y} width="96" height="24" fill={pal.sponsorFill} stroke={pal.sponsorStroke} strokeWidth="1.5" />
                    <text x="362" y={s.y + 15} fill={pal.sponsorText} fontSize="8.2" fontWeight="800" textAnchor="middle">
                      {s.lbl}
                    </text>
                  </g>
                ))}

                {/* 13-18 */}
                <rect x="424" y="462" width="52" height="84" fill={pal.sponsorFill} stroke={pal.sponsorStroke} strokeWidth="1.5" />
                <text x="450" y="508" fill={pal.sponsorText} fontSize="8.5" fontWeight="800" textAnchor="middle">
                  13–18
                </text>

                {/* P2 OKX y P1 BINANCE */}
                <rect
                  x="314"
                  y="562"
                  width="74"
                  height="38"
                  fill={pal.p2Fill}
                  stroke={selectedZoneId === 'Z7' ? '#F58220' : pal.p2Stroke}
                  strokeWidth={selectedZoneId === 'Z7' ? 3 : 2}
                />
                <text x="351" y="585" fill={pal.p2Text} fontSize="10" fontWeight="900" textAnchor="middle">
                  P2 · OKX
                </text>

                <rect
                  x="398"
                  y="562"
                  width="82"
                  height="38"
                  fill={pal.p1Fill}
                  stroke={selectedZoneId === 'Z7' ? '#F58220' : pal.p1Stroke}
                  strokeWidth={selectedZoneId === 'Z7' ? 3 : 2}
                />
                <text x="439" y="585" fill={pal.p1Text} fontSize="10" fontWeight="900" textAnchor="middle">
                  P1 · BINANCE
                </text>
              </g>

              {/* ====== Z5 · COMUNIDADES Y NETWORKING GUIADO ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z5')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect x="160" y="468" width="136" height="36" fill={pal.commFill} stroke={pal.commStroke} strokeWidth="1.5" />
                <text x="228" y="490" fill={pal.commText} fontSize="8.5" fontWeight="800" textAnchor="middle">
                  COMUNIDADES 22–31
                </text>

                <rect x="514" y="468" width="32" height="226" fill={pal.commFill} stroke={pal.commStroke} strokeWidth="1.5" />
                <text
                  x="530"
                  y="581"
                  fill={pal.commText}
                  fontSize="8.5"
                  fontWeight="800"
                  textAnchor="middle"
                  transform="rotate(-90 530 581)"
                >
                  COMUNIDADES 1–12
                </text>

                <rect
                  x="396"
                  y="650"
                  width="110"
                  height="42"
                  fill={pal.commFill}
                  stroke={selectedZoneId === 'Z5' ? '#F58220' : pal.commStroke}
                  strokeWidth={selectedZoneId === 'Z5' ? 3 : 2}
                />
                <text x="451" y="668" fill={pal.commText} fontSize="8.5" fontWeight="900" textAnchor="middle">
                  NETWORKING
                </text>
                <text x="451" y="681" fill={pal.commText} fontSize="7.5" fontWeight="800" textAnchor="middle">
                  &quot;TE CONECTAMOS&quot;
                </text>

                <rect x="396" y="702" width="150" height="44" fill={pal.commFill} stroke={pal.commStroke} strokeWidth="1.5" />
                <text x="471" y="728" fill={pal.commText} fontSize="8.5" fontWeight="800" textAnchor="middle">
                  COMUNIDADES 32–36
                </text>
              </g>

              {/* ====== Z1 · ACREDITACIÓN + INGRESO SUR + PATIO DE COMIDAS ====== */}
              <g
                onClick={() => mode !== 'pick' && focusOnZone('Z1')}
                className={mode !== 'pick' ? 'cursor-pointer' : ''}
              >
                <rect
                  x="320"
                  y="664"
                  width="54"
                  height="78"
                  fill={pal.accredFill}
                  stroke={selectedZoneId === 'Z1' ? '#2563EB' : pal.accredStroke}
                  strokeWidth={selectedZoneId === 'Z1' ? 3.5 : 2}
                  strokeDasharray="4 2"
                />
                <text
                  x="347"
                  y="705"
                  fill={pal.accredText}
                  fontSize="8.5"
                  fontWeight="900"
                  textAnchor="middle"
                  transform="rotate(-90 347 705)"
                >
                  ACREDITACIÓN
                </text>

                {/* Flecha Ingreso Sur */}
                <path d="M 380 822 L 380 770" stroke="#F58220" strokeWidth="3.5" />
                <polygon points="380,760 372,774 388,774" fill="#F58220" />
                <text x="340" y="844" fill="#F58220" fontSize="10" fontWeight="900" textAnchor="middle">
                  INGRESO SUR · CALLE ROCA Y CORONADO
                </text>

                {/* Plan A / Plan B */}
                <rect x="130" y="772" width="214" height="44" fill={pal.accredFill} stroke={pal.accredStroke} strokeWidth="1.5" />
                <text x="140" y="790" fill={pal.accredText} fontSize="8" fontWeight="900">
                  PLAN A: Boleterías Roca y Coronado
                </text>
                <text x="140" y="805" fill={pal.accredText} fontSize="7.6" fontWeight="700">
                  PLAN B: Puerta Pabellón Brasil (Ticketeg + Lista)
                </text>

                {/* Patio comidas exterior */}
                <rect x="412" y="772" width="146" height="44" fill={pal.coffeeFill} stroke={pal.coffeeStroke} strokeWidth="1.5" strokeDasharray="4 2" />
                <text x="485" y="792" fill={pal.coffeeText} fontSize="8.5" fontWeight="900" textAnchor="middle">
                  PATIO DE COMIDAS
                </text>
                <text x="485" y="806" fill={pal.coffeeText} fontSize="7.5" fontWeight="700" textAnchor="middle">
                  (EXTERIOR · AFUERA)
                </text>
              </g>

              {/* ====== MARCADORES DE ZONA (Z1–Z8) CON CONTEO EN VIVO ====== */}
              {zones.map((z) => {
                const pos = ZONE_ANCHORS[z.id];
                if (!pos) return null;
                const isSelected = selectedZoneId === z.id;
                const isMe = myZoneId === z.id;
                const zAlerts = openAlertsByZone.get(z.id) ?? [];
                const staffCount = staffCountByZone.get(z.id) ?? 0;

                return (
                  <g
                    key={z.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Zona ${z.id} ${z.short_name}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (mode !== 'pick') focusOnZone(z.id);
                    }}
                    className={mode !== 'pick' ? 'cursor-pointer' : ''}
                  >
                    {isMe && (
                      <circle cx={pos.x} cy={pos.y} r="28" fill="none" stroke="#22D3EE" strokeWidth="2.5" strokeDasharray="4 3">
                        <animate attributeName="r" values="22;32;22" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}

                    {/* Sombra Neobrutalista del pin */}
                    <rect
                      x={pos.x - 19 + 3}
                      y={pos.y - 16 + 3}
                      width="38"
                      height="32"
                      fill="#090F24"
                      opacity="0.8"
                    />
                    <rect
                      x={pos.x - 19}
                      y={pos.y - 16}
                      width="38"
                      height="32"
                      fill={z.color_hex}
                      stroke={isSelected ? pal.pinRing : '#090F24'}
                      strokeWidth={isSelected ? 3.5 : 2}
                    />
                    <text
                      x={pos.x}
                      y={pos.y - 1}
                      fill="#090F24"
                      fontSize="11.5"
                      fontWeight="900"
                      textAnchor="middle"
                    >
                      {z.id}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 11}
                      fill="#090F24"
                      fontSize="7.5"
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      {staffCount}p
                    </text>

                    {/* Badge rojo de alertas activas en esta zona */}
                    {zAlerts.length > 0 && (
                      <g>
                        <circle cx={pos.x + 19} cy={pos.y - 16} r="10" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={pos.x + 19} y={pos.y - 12.5} fill="#FFFFFF" fontSize="9.5" fontWeight="900" textAnchor="middle">
                          {zAlerts.length}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* ====== PINES DE ALERTAS CON COORDENADA EXACTA ====== */}
              {openAlerts
                .filter((a) => typeof a.map_x === 'number' && typeof a.map_y === 'number')
                .map((a) => {
                  const isFocused = focusAlert?.id === a.id;
                  return (
                    <g key={`alert-pin-${a.id}`}>
                      <circle cx={a.map_x!} cy={a.map_y!} r={isFocused ? 24 : 18} fill="#EF4444" opacity="0.28">
                        <animate attributeName="r" values="14;28;14" dur="1.3s" repeatCount="indefinite" />
                      </circle>
                      <circle
                        cx={a.map_x!}
                        cy={a.map_y!}
                        r="10"
                        fill="#EF4444"
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                      <text x={a.map_x!} y={a.map_y! + 3.5} fill="#FFFFFF" fontSize="11" fontWeight="900" textAnchor="middle">
                        !
                      </text>
                    </g>
                  );
                })}

              {/* ====== PIN SELECCIONADO EN MODO "PICK" (AL CREAR ALERTA) ====== */}
              {mode === 'pick' && pickedPoint && (
                <g>
                  <circle cx={pickedPoint.x} cy={pickedPoint.y} r="22" fill="#F58220" opacity="0.3">
                    <animate attributeName="r" values="14;26;14" dur="1.2s" repeatCount="indefinite" />
                  </circle>
                  <circle
                    cx={pickedPoint.x}
                    cy={pickedPoint.y}
                    r="11"
                    fill="#F58220"
                    stroke="#090F24"
                    strokeWidth="2.5"
                  />
                  <Crosshair x={pickedPoint.x - 6} y={pickedPoint.y - 6} width={12} height={12} color="#090F24" />
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );

  return mapContent;
}
