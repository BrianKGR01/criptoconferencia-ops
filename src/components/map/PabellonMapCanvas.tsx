'use client';

import {
  AlertTriangle,
  Crosshair,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AlertItem, Profile, Zone } from '@/lib/types/ops';

const BOARD_W = 700;
const BOARD_H = 920;

export const ZONE_ANCHORS: Record<string, { x: number; y: number; zoom: number }> = {
  Z1: { x: 475, y: 865, zoom: 1.7 },
  Z2: { x: 350, y: 230, zoom: 1.4 },
  Z3: { x: 185, y: 695, zoom: 1.6 },
  Z4: { x: 525, y: 78, zoom: 1.75 },
  Z5: { x: 615, y: 675, zoom: 1.6 },
  Z6: { x: 350, y: 430, zoom: 1.7 },
  Z7: { x: 430, y: 660, zoom: 1.6 },
  Z8: { x: 195, y: 430, zoom: 1.55 },
};

export function inferZoneFromPoint(x: number, y: number): string {
  if (y < 125 && x > 380) return 'Z4';
  if (y < 380) return 'Z2';
  if (y >= 380 && y <= 480 && x >= 270 && x <= 430) return 'Z6';
  if (y >= 380 && y <= 480) return 'Z8';
  if (y >= 815 && x >= 355) return 'Z1';
  if (y >= 490 && x <= 290) return 'Z3';
  if (y >= 490 && x > 290 && x <= 345) return 'Z5';
  if (y >= 490 && x > 555) return 'Z5';
  if (y >= 490 && x > 345 && x <= 555) return 'Z7';
  return 'Z8';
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

interface CamState {
  tx: number;
  ty: number;
  scale: number;
}

function ZoneBadgeRow({
  id,
  colorHex,
  staff,
  alertsCount,
  isMe,
}: {
  id: string;
  colorHex: string;
  staff: number;
  alertsCount: number;
  isMe: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-1">
      <div className="flex items-center gap-1">
        <span
          className="font-mono-num inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-black text-[#090F24]"
          style={{ backgroundColor: colorHex }}
        >
          {id}
        </span>
        <span className="font-mono-num rounded bg-[var(--bg-canvas)]/80 px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
          {staff}p
        </span>
        {isMe && (
          <span className="font-mono-num rounded bg-[var(--accent-live)] px-1.5 py-0.5 text-[9px] font-black text-[#090F24]">
            TÚ
          </span>
        )}
      </div>
      {alertsCount > 0 && (
        <span className="font-mono-num inline-flex items-center gap-0.5 rounded bg-[var(--status-danger)] px-1.5 py-0.5 text-[10px] font-black text-white">
          <AlertTriangle className="h-2.5 w-2.5" />
          {alertsCount}
        </span>
      )}
    </div>
  );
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
  heightClassName = 'h-[540px] sm:h-[620px]',
  allowFullscreen = true,
}: PabellonMapCanvasProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const baseScaleRef = useRef(0.5);
  const camRef = useRef<CamState>({ tx: 0, ty: 0, scale: 1 });
  const rafRef = useRef<number | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{ startX: number; startY: number; startTx: number; startTy: number; moved: boolean } | null>(
    null
  );
  const pinchRef = useRef<{ dist: number; startScale: number } | null>(null);

  const openAlerts = useMemo(() => alerts.filter((a) => a.status !== 'resuelta'), [alerts]);

  const alertCountByZone = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of openAlerts) {
      const z = a.location_zone_id || a.target_zone_id;
      if (z) map.set(z, (map.get(z) ?? 0) + 1);
    }
    return map;
  }, [openAlerts]);

  const staffCountByZone = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of profiles) {
      if (p.zone_id) map.set(p.zone_id, (map.get(p.zone_id) ?? 0) + 1);
    }
    return map;
  }, [profiles]);

  const applyTransform = useCallback((animate: boolean) => {
    const el = boardRef.current;
    if (!el) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const { tx, ty, scale } = camRef.current;
      const totalScale = baseScaleRef.current * scale;
      el.style.transition = animate ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      el.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${totalScale})`;
      rafRef.current = null;
    });
  }, []);

  const computeFit = useCallback(() => {
    const vp = viewportRef.current;
    const board = boardRef.current;
    if (!vp || !board) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const pad = 22;
    const actualH = Math.max(BOARD_H, board.scrollHeight || BOARD_H);
    const sx = (rect.width - pad) / BOARD_W;
    const sy = (rect.height - pad) / actualH;
    baseScaleRef.current = Math.max(0.26, Math.min(1.25, Math.min(sx, sy)));
    applyTransform(false);
  }, [applyTransform]);

  const clampPan = useCallback((tx: number, ty: number, scale: number) => {
    const maxPanX = BOARD_W * baseScaleRef.current * scale * 0.55;
    const maxPanY = BOARD_H * baseScaleRef.current * scale * 0.55;
    return {
      tx: Math.max(-maxPanX, Math.min(maxPanX, tx)),
      ty: Math.max(-maxPanY, Math.min(maxPanY, ty)),
    };
  }, []);

  const focusOnBoardPoint = useCallback(
    (bx: number, by: number, targetScale: number) => {
      const clampedScale = Math.min(2.4, Math.max(1, targetScale));
      const total = baseScaleRef.current * clampedScale;
      const rawTx = (BOARD_W / 2 - bx) * total;
      const rawTy = (BOARD_H / 2 - by) * total;
      const clamped = clampPan(rawTx, rawTy, clampedScale);
      camRef.current = { tx: clamped.tx, ty: clamped.ty, scale: clampedScale };
      setZoomPct(Math.round(clampedScale * 100));
      applyTransform(true);
    },
    [applyTransform, clampPan]
  );

  const resetCamera = useCallback(() => {
    camRef.current = { tx: 0, ty: 0, scale: 1 };
    setZoomPct(100);
    applyTransform(true);
  }, [applyTransform]);

  useEffect(() => {
    computeFit();
    const vp = viewportRef.current;
    if (!vp || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => computeFit());
    ro.observe(vp);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [computeFit, isFullscreen]);

  useEffect(() => {
    if (!focusAlert) return;
    const timer = setTimeout(() => {
      const anchor = ZONE_ANCHORS[focusAlert.location_zone_id || 'Z1'];
      const fx = typeof focusAlert.map_x === 'number' ? focusAlert.map_x : anchor?.x ?? BOARD_W / 2;
      const fy = typeof focusAlert.map_y === 'number' ? focusAlert.map_y : anchor?.y ?? BOARD_H / 2;
      focusOnBoardPoint(fx, fy, 1.75);
    }, 60);
    return () => clearTimeout(timer);
  }, [focusAlert, focusOnBoardPoint]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.14 : 0.88;
      const nextScale = Math.min(2.5, Math.max(0.9, Number((camRef.current.scale * factor).toFixed(3))));
      const clamped = clampPan(camRef.current.tx, camRef.current.ty, nextScale);
      camRef.current = { tx: clamped.tx, ty: clamped.ty, scale: nextScale };
      applyTransform(false);
      setZoomPct(Math.round(nextScale * 100));
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [applyTransform, clampPan]);

  const clientToBoardPoint = useCallback((clientX: number, clientY: number) => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.round(((clientX - rect.left) / rect.width) * BOARD_W);
    const y = Math.round(((clientY - rect.top) / rect.height) * BOARD_H);
    if (x < 0 || x > BOARD_W || y < 0 || y > BOARD_H) return null;
    return { x, y };
  }, []);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startTx: camRef.current.tx,
        startTy: camRef.current.ty,
        moved: false,
      };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const vals = Array.from(pointersRef.current.values());
      const p0 = vals[0];
      const p1 = vals[1];
      if (p0 && p1) {
        pinchRef.current = {
          dist: Math.max(10, Math.hypot(p0.x - p1.x, p0.y - p1.y)),
          startScale: camRef.current.scale,
        };
        dragRef.current = null;
      }
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const vals = Array.from(pointersRef.current.values());
      const p0 = vals[0];
      const p1 = vals[1];
      if (p0 && p1) {
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        const ratio = dist / pinchRef.current.dist;
        const nextScale = Math.min(2.5, Math.max(0.9, Number((pinchRef.current.startScale * ratio).toFixed(3))));
        const clamped = clampPan(camRef.current.tx, camRef.current.ty, nextScale);
        camRef.current = { tx: clamped.tx, ty: clamped.ty, scale: nextScale };
        applyTransform(false);
      }
      return;
    }

    const drag = dragRef.current;
    if (pointersRef.current.size === 1 && drag) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 8) {
        drag.moved = true;
        const clamped = clampPan(drag.startTx + dx, drag.startTy + dy, camRef.current.scale);
        camRef.current = { ...camRef.current, tx: clamped.tx, ty: clamped.ty };
        applyTransform(false);
      }
    }
  }

  function handlePointerEnd(e: React.PointerEvent<HTMLDivElement>) {
    const wasDrag = dragRef.current?.moved ?? false;
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      pinchRef.current = null;
      setZoomPct(Math.round(camRef.current.scale * 100));
    }

    if (!wasDrag && mode === 'pick' && onPickPoint) {
      const pt = clientToBoardPoint(e.clientX, e.clientY);
      if (pt) {
        onPickPoint({ ...pt, inferredZoneId: inferZoneFromPoint(pt.x, pt.y) });
      }
    }
  }

  function handleDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (mode === 'pick') return;
    if (camRef.current.scale > 1.45) {
      resetCamera();
    } else {
      const pt = clientToBoardPoint(e.clientX, e.clientY);
      if (pt) focusOnBoardPoint(pt.x, pt.y, 1.8);
    }
  }

  function handleZoneClick(zoneId: string) {
    if (dragRef.current?.moved) return;
    if (mode === 'pick') return;
    onSelectZone?.(zoneId);
    const anchor = ZONE_ANCHORS[zoneId];
    if (anchor) focusOnBoardPoint(anchor.x, anchor.y, anchor.zoom);
  }

  const zoneById = useMemo(() => {
    const m = new Map<string, Zone>();
    for (const z of zones) m.set(z.id, z);
    return m;
  }, [zones]);

  const renderZoneHeader = (id: string) => (
    <ZoneBadgeRow
      id={id}
      colorHex={zoneById.get(id)?.color_hex || '#22D3EE'}
      staff={staffCountByZone.get(id) ?? 0}
      alertsCount={alertCountByZone.get(id) ?? 0}
      isMe={myZoneId === id}
    />
  );

  const ringClass = (id: string) =>
    selectedZoneId === id
      ? 'ring-2 ring-[var(--accent-warn)] border-[var(--accent-warn)]'
      : 'border-[var(--border-strong)] hover:border-[var(--accent-live)]';

  return (
    <div
      className={`flex flex-col overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
        isFullscreen ? 'fixed inset-0 z-50 h-dvh w-screen rounded-none border-0' : `${heightClassName} rounded-[var(--radius-md)]`
      }`}
    >
      {/* Cabecera minimalista del plano */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-mono-num truncate text-[11px] font-bold uppercase tracking-wide text-[var(--text-primary)]">
            {mode === 'pick'
              ? 'Toca el punto exacto en el plano'
              : 'Pabellón Brasil · Plano Oficial (500 + 260 sillas)'}
          </span>
          <span className="font-mono-num rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
            {zoomPct}%
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={resetCamera}
            aria-label="Restablecer vista del mapa"
            className="brutal-btn inline-flex h-8 items-center gap-1 bg-[var(--bg-elevated)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Encuadrar</span>
          </button>

          {allowFullscreen && (
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver mapa en pantalla completa'}
              className="brutal-btn inline-flex h-8 items-center gap-1 bg-[var(--accent-primary)] px-2.5 text-[11px] font-semibold text-[var(--accent-primary-fg)] cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Salir</span>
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

      {/* Viewport táctil 60fps */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onDoubleClick={handleDoubleClick}
        role="img"
        aria-label="Plano aéreo interactivo del Pabellón Brasil"
        className={`relative flex flex-1 touch-none items-center justify-center overflow-hidden bg-[var(--bg-canvas)] select-none ${
          mode === 'pick' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {/* Tablero arquitectónico fiel a la distribución oficial final (81,5 m) */}
        <div
          ref={boardRef}
          style={{
            width: `${BOARD_W}px`,
            minHeight: `${BOARD_H}px`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
          className="relative shrink-0 rounded-lg border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-[var(--text-primary)]"
        >
          {/* FILA NORTE: Baños NW + Salida Norte + Backstage/VIP (Z4) + Baño NE */}
          <div className="mb-2.5 grid grid-cols-12 items-stretch gap-2">
            <div className="col-span-2 flex items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-2 text-center font-mono-num text-[9px] font-bold uppercase text-[var(--text-muted)]">
              Baños
              <br />
              D / V
            </div>

            <div className="col-span-4 flex flex-col items-center justify-center rounded border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2 text-center">
              <span className="font-mono-num text-[10px] font-extrabold text-[var(--status-danger)]">
                ↑ SALIDA NORTE
              </span>
              <span className="font-mono-num text-[9px] font-semibold text-[var(--text-secondary)]">
                Pabellón Brasil · 81,5 m
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleZoneClick('Z4')}
              className={`col-span-4 flex flex-col justify-between rounded border bg-[var(--status-danger)]/12 p-2 text-left transition cursor-pointer ${ringClass('Z4')}`}
            >
              {renderZoneHeader('Z4')}
              <div className="mt-1">
                <div className="font-display text-xs font-extrabold uppercase text-[var(--text-primary)]">
                  Backstage / VIP
                </div>
                <div className="text-[9px] font-semibold text-[var(--status-danger)]">
                  Solo Manilla VIP · Speakers
                </div>
              </div>
            </button>

            <div className="col-span-2 flex items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-2 text-center font-mono-num text-[9px] font-bold uppercase text-[var(--text-muted)]">
              Baño
              <br />
              Damas
            </div>
          </div>

          {/* Z2 · ÁREA DE CONFERENCIA — 500 SILLAS (150 | 200 | 150) */}
          <button
            type="button"
            onClick={() => handleZoneClick('Z2')}
            className={`mb-2.5 block w-full rounded border bg-[var(--zone-z2)]/10 p-3 text-left transition cursor-pointer ${ringClass('Z2')}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              {renderZoneHeader('Z2')}
              <span className="font-display text-xs font-extrabold uppercase text-[var(--text-primary)]">
                Área de Conferencia · 500 Sillas
              </span>
            </div>

            {/* Pantalla izq + Escenario LED + Pantalla der */}
            <div className="mb-1.5 grid grid-cols-12 items-center gap-2">
              <div className="col-span-2 rounded border border-[var(--zone-z2)]/50 bg-[var(--bg-elevated)] py-1.5 text-center font-mono-num text-[9px] font-bold uppercase text-[var(--text-secondary)]">
                Pantalla
              </div>
              <div className="col-span-8 rounded bg-[var(--brand-blue)] py-2 text-center font-display text-xs font-extrabold uppercase tracking-wider text-white">
                Escenario + Pantalla LED
              </div>
              <div className="col-span-2 rounded border border-[var(--zone-z2)]/50 bg-[var(--bg-elevated)] py-1.5 text-center font-mono-num text-[9px] font-bold uppercase text-[var(--text-secondary)]">
                Pantalla
              </div>
            </div>

            {/* 2 Primeras Filas VIP */}
            <div className="mx-auto mb-2.5 max-w-md rounded border border-[var(--accent-warn)] bg-[var(--accent-warn)]/20 py-1 text-center font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-primary)]">
              ★ 2 Primeras Filas VIP (Manilla VIP) ★
            </div>

            {/* 3 Bloques Reales: 150 | 200 | 150 sillas */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { lbl: '150 sillas', sub: 'Bloque Oeste' },
                { lbl: '200 sillas', sub: 'Bloque Central' },
                { lbl: '150 sillas', sub: 'Bloque Este' },
              ].map((b) => (
                <div
                  key={b.sub}
                  className="rounded border border-[var(--zone-z2)]/45 bg-[var(--bg-surface)] py-3.5 text-center"
                >
                  <div className="font-mono-num text-xs font-black text-[var(--text-primary)]">
                    {b.lbl}
                  </div>
                  <div className="mt-0.5 font-mono-num text-[9px] text-[var(--text-muted)]">
                    {b.sub}
                  </div>
                </div>
              ))}
            </div>

            <div className="mx-auto mt-2.5 w-36 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 text-center font-mono-num text-[10px] font-bold uppercase text-[var(--text-secondary)]">
              Cabina Sonido
            </div>
          </button>

          {/* FRANJA CENTRAL: REFRIGERIO OESTE (Z8) · BACKING (Z6) · REFRIGERIO ESTE (Z8) + SALIDAS EMERGENCIA */}
          <div className="mb-2.5 grid grid-cols-12 items-stretch gap-2">
            <button
              type="button"
              onClick={() => handleZoneClick('Z8')}
              className={`col-span-5 rounded border border-dashed bg-[var(--zone-z8)]/12 p-2.5 text-left transition cursor-pointer ${ringClass('Z8')}`}
            >
              {renderZoneHeader('Z8')}
              <div className="mt-1 font-display text-xs font-extrabold uppercase text-[var(--text-primary)]">
                Refrigerio / Coffee Break (Oeste)
              </div>
              <div className="font-mono-num text-[9px] text-[var(--text-secondary)]">
                ← Salida de Emergencia (Av. Picana)
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleZoneClick('Z6')}
              className={`col-span-3 rounded border bg-[var(--zone-z6)]/14 p-2 text-left transition cursor-pointer ${ringClass('Z6')}`}
            >
              {renderZoneHeader('Z6')}
              <div className="mt-1 font-display text-[11px] font-extrabold uppercase text-[var(--text-primary)]">
                Backing / Photocall
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleZoneClick('Z8')}
              className={`col-span-4 rounded border border-dashed bg-[var(--zone-z8)]/12 p-2.5 text-left transition cursor-pointer ${ringClass('Z8')}`}
            >
              <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--accent-live)]">
                Sector Este
              </div>
              <div className="mt-1 font-display text-xs font-extrabold uppercase text-[var(--text-primary)]">
                Refrigerio / Coffee Break
              </div>
              <div className="font-mono-num text-[9px] text-[var(--text-secondary)]">
                Salida Emergencia →
              </div>
            </button>
          </div>

          {/* ZONA SUR DE EXPOSICIÓN: TALLERES 260 + C1-C8 | COLUMNA SPONSORS S1-G1-MAIN-G2-S2 | COMUNIDADES C9-C20 */}
          <div className="mb-2.5 grid grid-cols-12 items-stretch gap-2">
            {/* Columna 1 (1 col): Pasillo a Baños + Baño Varones SW */}
            <div className="col-span-1 flex flex-col justify-between gap-1.5">
              <div className="flex flex-1 items-center justify-center rounded border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-0.5 py-2 text-center font-mono-num text-[8px] font-bold uppercase text-[var(--text-muted)]">
                <span className="[writing-mode:vertical-rl] rotate-180">PASILLO A BAÑOS</span>
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-0.5 py-2 text-center font-mono-num text-[8px] font-bold uppercase text-[var(--text-muted)]">
                Baño
                <br />
                Var.
              </div>
            </div>

            {/* Columna 2 (4 cols): Z3 SALA DE TALLERES — 260 SILLAS (120 + 140) + CABINA */}
            <button
              type="button"
              onClick={() => handleZoneClick('Z3')}
              className={`col-span-4 flex flex-col justify-between rounded border bg-[var(--zone-z3)]/14 p-2.5 text-left transition cursor-pointer ${ringClass('Z3')}`}
            >
              <div>
                {renderZoneHeader('Z3')}
                <div className="mt-1.5 font-display text-xs font-extrabold uppercase text-[var(--text-primary)]">
                  Taller · 260 Sillas
                </div>
                <div className="font-mono-num text-[9.5px] font-bold text-[var(--accent-warn)]">
                  Solo Gafete Taller / Manilla VIP
                </div>
              </div>

              <div className="my-2 rounded border border-[var(--zone-z3)]/60 bg-[var(--bg-surface)] py-1.5 text-center font-mono-num text-[10px] font-bold uppercase text-[var(--text-primary)]">
                Tarima + Pantalla
              </div>

              {/* 2 Bloques Reales: 120 sillas | 140 sillas */}
              <div className="grid flex-1 grid-cols-2 gap-1.5">
                <div className="flex flex-col items-center justify-center rounded border border-[var(--zone-z3)]/45 bg-[var(--bg-surface)] py-6 text-center">
                  <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">
                    120
                  </span>
                  <span className="font-mono-num text-[9px] text-[var(--text-muted)]">sillas</span>
                </div>
                <div className="flex flex-col items-center justify-center rounded border border-[var(--zone-z3)]/45 bg-[var(--bg-surface)] py-6 text-center">
                  <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">
                    140
                  </span>
                  <span className="font-mono-num text-[9px] text-[var(--text-muted)]">sillas</span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-1">
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono-num text-[9px] font-bold uppercase text-[var(--text-secondary)]">
                  Cabina
                </span>
                <span className="rounded bg-[var(--status-ok)]/20 px-2 py-1 font-mono-num text-[9px] font-extrabold text-[var(--status-ok)]">
                  PUERTA →
                </span>
              </div>
            </button>

            {/* Columna 3 (1 col): Stands Comunidades C1–C8 pegados al borde derecho de Talleres */}
            <button
              type="button"
              onClick={() => handleZoneClick('Z5')}
              className={`col-span-1 flex flex-col justify-between gap-1 rounded border bg-[var(--zone-z5)]/12 p-1 text-center transition cursor-pointer ${ringClass('Z5')}`}
            >
              {['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'].map((c) => (
                <div
                  key={c}
                  className="flex flex-1 items-center justify-center rounded border border-[var(--zone-z5)]/45 bg-[var(--bg-surface)] font-mono-num text-[9px] font-black text-[var(--text-primary)]"
                >
                  {c}
                </div>
              ))}
            </button>

            {/* Columna 4 (4 cols): COLUMNA CENTRAL DE SPONSORS (S1 · G1 · MAIN · G2 · S2) */}
            <button
              type="button"
              onClick={() => handleZoneClick('Z7')}
              className={`col-span-4 flex flex-col justify-between gap-2 rounded border bg-[var(--zone-z7)]/10 p-2.5 text-left transition cursor-pointer ${ringClass('Z7')}`}
            >
              {renderZoneHeader('Z7')}

              <div className="flex flex-1 flex-col justify-between gap-1.5">
                <div className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 text-center">
                  <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">S1</span>
                  <span className="ml-1.5 text-[10px] text-[var(--text-secondary)]">Silver Sponsor</span>
                </div>
                <div className="rounded border border-[var(--accent-warn)]/70 bg-[var(--accent-warn)]/12 py-2.5 text-center">
                  <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">G1</span>
                  <span className="ml-1.5 text-[10px] font-semibold text-[var(--text-secondary)]">Gold Sponsor</span>
                </div>
                <div className="rounded border-2 border-[var(--accent-live)] bg-[var(--accent-primary)]/20 py-3.5 text-center">
                  <div className="font-display text-sm font-black uppercase tracking-wider text-[var(--text-primary)]">
                    MAIN SPONSOR
                  </div>
                  <div className="font-mono-num text-[9.5px] font-bold text-[var(--accent-live)]">
                    Isla Central (OKX / Binance)
                  </div>
                </div>
                <div className="rounded border border-[var(--accent-warn)]/70 bg-[var(--accent-warn)]/12 py-2.5 text-center">
                  <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">G2</span>
                  <span className="ml-1.5 text-[10px] font-semibold text-[var(--text-secondary)]">Gold Sponsor</span>
                </div>
                <div className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 text-center">
                  <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">S2</span>
                  <span className="ml-1.5 text-[10px] text-[var(--text-secondary)]">Silver Sponsor</span>
                </div>
              </div>
            </button>

            {/* Columna 5 (2 cols): Stands Comunidades C9–C20 en muro derecho (Este) + Baño Damas SE */}
            <div className="col-span-2 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => handleZoneClick('Z5')}
                className={`flex flex-1 flex-col gap-1 rounded border bg-[var(--zone-z5)]/12 p-1.5 text-left transition cursor-pointer ${ringClass('Z5')}`}
              >
                {renderZoneHeader('Z5')}
                <div className="grid flex-1 grid-cols-2 gap-1">
                  {['C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18', 'C19', 'C20'].map(
                    (c) => (
                      <div
                        key={c}
                        className="flex items-center justify-center rounded border border-[var(--zone-z5)]/45 bg-[var(--bg-surface)] font-mono-num text-[9px] font-black text-[var(--text-primary)]"
                      >
                        {c}
                      </div>
                    )
                  )}
                </div>
              </button>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 text-center font-mono-num text-[9px] font-bold uppercase text-[var(--text-muted)]">
                Baño Damas (SE)
              </div>
            </div>
          </div>

          {/* FILA SUR: INGRESO PRINCIPAL + ACREDITACIÓN A LA DERECHA (Z1) */}
          <div className="grid grid-cols-12 items-stretch gap-2 border-t-2 border-[var(--accent-warn)] pt-2.5">
            <div className="col-span-5 flex flex-col justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[10px]">
              <div className="font-mono-num font-extrabold uppercase text-[var(--text-primary)]">
                Ingreso Sur · Roca y Coronado
              </div>
              <div className="text-[var(--text-secondary)]">
                Plan A: Boleterías · Plan B: Puerta Pabellón
              </div>
            </div>

            <div className="col-span-2 flex flex-col items-center justify-center rounded border border-[var(--accent-warn)] bg-[var(--accent-warn)]/15 px-2 py-2 text-center font-mono-num text-[11px] font-black uppercase text-[var(--accent-warn)]">
              <span>↑</span>
              <span>INGRESO</span>
            </div>

            <button
              type="button"
              onClick={() => handleZoneClick('Z1')}
              className={`col-span-5 flex flex-col justify-between rounded border border-dashed bg-[var(--zone-z1)]/16 p-2.5 text-left transition cursor-pointer ${ringClass('Z1')}`}
            >
              {renderZoneHeader('Z1')}
              <div className="mt-1">
                <div className="font-display text-xs font-extrabold uppercase text-[var(--text-primary)]">
                  Acreditación (Derecha del Ingreso)
                </div>
                <div className="text-[10px] text-[var(--text-secondary)]">
                  Ticketeg + Lista Especial · Manilla VIP / Gafetes
                </div>
              </div>
            </button>
          </div>

          {/* CAPA DE PINES EXACTOS DE ALERTAS */}
          {openAlerts
            .filter((a) => typeof a.map_x === 'number' && typeof a.map_y === 'number')
            .map((a) => {
              const leftPct = Math.max(4, Math.min(96, (a.map_x! / BOARD_W) * 100));
              const topPct = Math.max(4, Math.min(96, (a.map_y! / BOARD_H) * 100));
              const isFocused = focusAlert?.id === a.id;
              return (
                <div
                  key={`pin-${a.id}`}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
                >
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[var(--status-danger)] font-mono-num text-xs font-black text-white shadow-md ${
                      isFocused ? 'live-dot scale-125' : ''
                    }`}
                  >
                    !
                  </div>
                </div>
              );
            })}

          {/* PIN SELECCIONADO EN MODO "PICK" */}
          {mode === 'pick' && pickedPoint && (
            <div
              style={{
                left: `${Math.max(3, Math.min(97, (pickedPoint.x / BOARD_W) * 100))}%`,
                top: `${Math.max(3, Math.min(97, (pickedPoint.y / BOARD_H) * 100))}%`,
              }}
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#090F24] bg-[var(--accent-warn)] text-[#090F24] shadow-md">
                <Crosshair className="h-4 w-4" />
              </div>
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute bottom-2 left-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-2 py-1 font-mono-num text-[10px] font-medium text-[var(--text-secondary)]">
          {mode === 'pick'
            ? 'Toca cualquier ambiente para fijar el pin'
            : 'Rueda / Pellizco = Zoom · Arrastra = Mover · Toca un área = Auto-zoom'}
        </div>
      </div>
    </div>
  );
}
