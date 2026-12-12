'use client';

import {
  CalendarClock,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Image as ImageIcon,
  Megaphone,
  Pencil,
  Printer,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { useOps } from '@/features/ops/OpsProvider';
import { computeActiveAndNext, formatHm, getBoliviaClock } from '@/lib/time/bolivia';
import type { ScheduleItem, ScheduleTrack } from '@/lib/types/ops';

const TRACK_TABS: Array<{
  id: ScheduleTrack;
  label: string;
  mobileLabel: string;
  icon: typeof CalendarClock;
}> = [
  { id: 'staff', label: 'Operativo Staff', mobileLabel: 'Staff', icon: CalendarClock },
  { id: 'main_stage', label: 'Charlas (Principal)', mobileLabel: 'Charlas', icon: Megaphone },
  { id: 'workshops', label: 'Talleres (260)', mobileLabel: 'Talleres', icon: Wrench },
];

export function ScheduleView({
  track,
  onTrackChange,
  onOpenAdminEdit,
}: {
  track: ScheduleTrack;
  onTrackChange: (next: ScheduleTrack) => void;
  onOpenAdminEdit?: () => void;
}) {
  const { me, scheduleItems } = useOps();
  const [clock, setClock] = useState(() => getBoliviaClock());
  const [selectedItem, setSelectedItem] = useState<ScheduleItem | null>(null);

  useEffect(() => {
    const id = setInterval(() => setClock(getBoliviaClock()), 30_000);
    return () => clearInterval(id);
  }, []);

  const trackItems = useMemo(
    () => scheduleItems.filter((item) => item.track === track),
    [scheduleItems, track]
  );

  const live = useMemo(() => computeActiveAndNext(trackItems, clock), [trackItems, clock]);

  return (
    <div className="space-y-5">
      {/* Encabezado EN VIVO + Tabs en layout editorial de 2 columnas en Desktop */}
      <section className="brutal-box overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-3 py-2 sm:px-4 sm:py-2.5">
          <span className="brutal-stamp inline-flex items-center gap-1.5 bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[var(--accent-primary-fg)] sm:px-2.5 sm:text-[11px]">
            <span className="live-dot inline-block h-2 w-2 bg-[var(--accent-live)]" />
            {live.statusLabel === 'en_curso'
              ? 'EN CURSO AHORA'
              : live.statusLabel === 'proximo'
                ? 'PRÓXIMO BLOQUE'
                : 'JORNADA COMPLETADA'}
          </span>
          <span className="font-mono-num inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--text-primary)] sm:gap-1.5 sm:text-xs">
            <Clock className="h-3.5 w-3.5 text-[var(--accent-warn)]" />
            {clock.timeHm} · {clock.dateIso}
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Bloque activo/próximo */}
          <div className="p-3.5 sm:p-5 lg:col-span-8">
            {live.current ? (
              <button
                type="button"
                onClick={() => setSelectedItem(live.current)}
                className="group w-full text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-sm font-black text-[var(--accent-warn)]">
                    {formatHm(live.current.start_time)} – {formatHm(live.current.end_time)}
                  </span>
                  {live.current.is_sponsor_priority && (
                    <span className="brutal-stamp inline-flex items-center gap-1 bg-[var(--accent-warn)] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[var(--accent-warn-fg)]">
                      <Sparkles className="h-3 w-3" />
                      PRIORIDAD SPONSOR
                    </span>
                  )}
                </div>
                <h1 className="font-display mt-1.5 text-xl font-extrabold uppercase text-[var(--text-primary)] group-hover:text-[var(--accent-live)] sm:text-2xl">
                  {live.current.title}
                </h1>
                {(live.current.speaker || live.current.org) && (
                  <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                    {live.current.speaker}
                    {live.current.speaker && live.current.org ? ' · ' : ''}
                    {live.current.org}
                  </p>
                )}
                {live.current.notes && (
                  <p className="mt-2 border-l-4 border-[var(--accent-live)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                    {live.current.notes}
                  </p>
                )}
              </button>
            ) : live.next ? (
              <button
                type="button"
                onClick={() => setSelectedItem(live.next)}
                className="group w-full text-left cursor-pointer"
              >
                <div className="font-mono-num text-xs font-extrabold uppercase text-[var(--accent-warn)]">
                  {live.next.event_day} · {formatHm(live.next.start_time)} – {formatHm(live.next.end_time)}
                </div>
                <h1 className="font-display mt-1 text-xl font-extrabold uppercase text-[var(--text-primary)] group-hover:text-[var(--accent-live)]">
                  {live.next.title}
                </h1>
                {live.next.notes && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{live.next.notes}</p>
                )}
              </button>
            ) : (
              <p className="text-sm font-semibold text-[var(--text-secondary)]">
                Todos los bloques de este cronograma han concluido.
              </p>
            )}
          </div>

          {/* Siguiente bloque + acceso rápido */}
          <div className="flex flex-col justify-between bg-[var(--bg-elevated)] px-3.5 py-3 sm:p-4 lg:col-span-4">
            {live.current && live.next ? (
              <div>
                <div className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  A CONTINUACIÓN
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(live.next)}
                  className="mt-1 text-left cursor-pointer"
                >
                  <div className="font-mono-num text-xs font-extrabold text-[var(--accent-live)]">
                    {formatHm(live.next.start_time)} – {formatHm(live.next.end_time)}
                  </div>
                  <div className="font-display text-sm font-extrabold text-[var(--text-primary)] hover:underline">
                    {live.next.title}
                  </div>
                </button>
              </div>
            ) : (
              <p className="hidden text-xs text-[var(--text-secondary)] lg:block">
                Toca cualquier bloque de la línea de tiempo abajo para ver detalle y fotos.
              </p>
            )}
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)] lg:mt-3 lg:border-t lg:border-[var(--border-subtle)] lg:pt-2">
              <span>{trackItems.length} bloques programados</span>
              <span>Toca un bloque para detalle</span>
            </div>
          </div>
        </div>
      </section>

      {/* Selector de 3 Pistas — etiquetas cortas limpias en móvil, completas en sm+ */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {TRACK_TABS.map((t) => {
          const Icon = t.icon;
          const active = track === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTrackChange(t.id)}
              className={`brutal-btn flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden px-1.5 py-2 text-[11px] font-extrabold uppercase sm:flex-row sm:gap-2 sm:px-3 sm:text-xs cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate sm:hidden">{t.mobileLabel}</span>
              <span className="hidden truncate sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Barra oficial de Descarga de Cronogramas PDF (Diseño Summit) — Grid 2x2 simétrico en móvil */}
      <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-2.5 sm:space-y-0 sm:px-3.5 sm:py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <FileText className="h-4 w-4 shrink-0 text-[var(--accent-warn)]" />
          <span className="font-bold text-[var(--text-primary)]">
            Cronograma Oficial (PDF Summit)
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
          <a
            href="/docs/Cronograma-Charlas-CriptoConferencia-2026.pdf"
            download="Cronograma-Charlas-CriptoConferencia-2026.pdf"
            className="brutal-btn inline-flex h-9 items-center justify-center gap-1.5 bg-[var(--bg-surface)] px-2.5 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] sm:h-8"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-[var(--accent-live)]" />
            <span className="truncate">Charlas PDF</span>
          </a>
          <a
            href="/docs/Cronograma-Talleres-CriptoConferencia-2026.pdf"
            download="Cronograma-Talleres-CriptoConferencia-2026.pdf"
            className="brutal-btn inline-flex h-9 items-center justify-center gap-1.5 bg-[var(--bg-surface)] px-2.5 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-warn)] sm:h-8"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-[var(--accent-warn)]" />
            <span className="truncate">Talleres PDF</span>
          </a>
          <a
            href="/docs/Cronograma-Completo-CriptoConferencia-2026.pdf"
            download="Cronograma-Completo-CriptoConferencia-2026.pdf"
            className="brutal-btn inline-flex h-9 items-center justify-center gap-1.5 bg-[var(--accent-primary)] px-2.5 text-[11px] font-extrabold text-[var(--accent-primary-fg)] sm:h-8 sm:px-3"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Completo</span>
          </a>
          <a
            href={`/cronograma/imprimir?scope=${track === 'staff' ? 'all' : track}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir versión en vivo desde la base de datos lista para imprimir o guardar PDF"
            className="brutal-btn inline-flex h-9 items-center justify-center gap-1.5 bg-[var(--bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-8"
          >
            <Printer className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">En vivo</span>
          </a>
        </div>
      </div>

      {/* Recordatorio contextual para Talleres */}
      {track === 'workshops' && (
        <div className="flex items-center gap-2.5 border-2 border-[var(--border-ink)] bg-[var(--accent-warn)] px-3.5 py-2.5 text-xs font-bold text-[var(--accent-warn-fg)]">
          <span className="font-mono-num border border-[#090F24] bg-white px-2 py-0.5 text-[10px] font-black text-[#090F24]">
            Z3 CONTROL
          </span>
          <span>
            Puerta única estricta: acceso <strong>solo con Gafete de Talleres o Manilla VIP</strong> (260 sillas: 120 + 140).
          </span>
        </div>
      )}

      {/* LÍNEA DE TIEMPO EDITORIAL REAL (Riel vertical a la izquierda — SIN sopa de cards) */}
      <StateView
        status={trackItems.length === 0 ? 'empty' : 'ready'}
        emptyTitle="Sin bloques cargados"
        emptyDescription="Aún no hay horarios registrados en esta pista."
      >
        <div className="brutal-box overflow-hidden">
          <div className="relative divide-y-2 divide-[var(--border-subtle)]">
            {trackItems.map((item) => {
              const isCurrent = live.current?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`group relative flex w-full items-stretch text-left transition hover:bg-[var(--bg-elevated)] cursor-pointer ${
                    isCurrent ? 'bg-[var(--bg-elevated)]' : 'bg-[var(--bg-surface)]'
                  }`}
                >
                  {/* Columna izquierda: Riel vertical + Hora (compacta en móvil) */}
                  <div className="relative flex w-[70px] shrink-0 flex-col justify-center border-r-2 border-[var(--border-subtle)] px-2 py-3 sm:w-32 sm:px-4 sm:py-3.5">
                    {/* Nodo del riel */}
                    <span
                      className={`absolute -right-[7px] top-1/2 h-3 w-3 -translate-y-1/2 border-2 border-[var(--border-ink)] ${
                        isCurrent
                          ? 'bg-[var(--status-ok)]'
                          : item.is_sponsor_priority
                            ? 'bg-[var(--accent-warn)]'
                            : 'bg-[var(--bg-surface)]'
                      }`}
                    />
                    <span className="font-mono-num text-xs font-black text-[var(--text-primary)] sm:text-sm">
                      {formatHm(item.start_time)}
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-[var(--text-muted)]">
                      a {formatHm(item.end_time)}
                    </span>
                    {item.event_day === '2026-12-11' && (
                      <span className="font-mono-num mt-0.5 text-[9px] font-extrabold uppercase text-[var(--accent-warn)]">
                        VIE 11
                      </span>
                    )}
                  </div>

                  {/* Columna derecha: Contenido editorial limpio */}
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-4 sm:py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isCurrent && (
                          <span className="brutal-stamp bg-[var(--status-ok)] px-1.5 py-0.5 text-[10px] font-black uppercase text-[#090F24]">
                            EN VIVO
                          </span>
                        )}
                        {item.is_sponsor_priority && (
                          <span className="brutal-stamp bg-[var(--accent-warn)] px-1.5 py-0.5 text-[10px] font-black uppercase text-[var(--accent-warn-fg)]">
                            PRIORIDAD SPONSOR
                          </span>
                        )}
                        {item.category && (
                          <span className="font-mono-num text-[10px] font-bold uppercase text-[var(--text-muted)]">
                            [{item.category}]
                          </span>
                        )}
                        {item.image_url && (
                          <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                            <ImageIcon className="h-3 w-3" /> FOTO
                          </span>
                        )}
                      </div>

                      <h3 className="font-display mt-1 text-sm font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-live)] sm:text-base">
                        {item.title}
                      </h3>

                      {(item.speaker || item.org) && (
                        <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                          {item.speaker}
                          {item.speaker && item.org ? ' · ' : ''}
                          {item.org}
                        </p>
                      )}

                      {item.notes && (
                        <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
                          {item.notes}
                        </p>
                      )}
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </StateView>

      {/* MODAL DE DETALLE COMPLETO AL HACER CLIC EN CUALQUIER BLOQUE */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Detalle del bloque"
        >
          <div className="brutal-box flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="font-mono-num text-xs font-extrabold uppercase text-[var(--accent-warn)]">
                {selectedItem.event_day} · {formatHm(selectedItem.start_time)} –{' '}
                {formatHm(selectedItem.end_time)}
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Cerrar detalle del bloque"
                className="brutal-btn inline-flex h-9 w-9 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {selectedItem.image_url && (
                <div className="overflow-hidden border-2 border-[var(--border-ink)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedItem.image_url}
                    alt={selectedItem.title}
                    className="max-h-60 w-full object-cover"
                  />
                </div>
              )}

              <div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedItem.category && (
                    <span className="brutal-stamp bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[var(--text-primary)]">
                      {selectedItem.category}
                    </span>
                  )}
                  {selectedItem.is_sponsor_priority && (
                    <span className="brutal-stamp bg-[var(--accent-warn)] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[var(--accent-warn-fg)]">
                      PRIORIDAD SPONSOR · LLENAR SALA
                    </span>
                  )}
                </div>
                <h2 className="font-display mt-2 text-xl font-extrabold uppercase text-[var(--text-primary)]">
                  {selectedItem.title}
                </h2>
                {(selectedItem.speaker || selectedItem.org) && (
                  <p className="mt-1 text-sm font-bold text-[var(--accent-live)]">
                    {selectedItem.speaker}
                    {selectedItem.speaker && selectedItem.org ? ' · ' : ''}
                    {selectedItem.org}
                  </p>
                )}
              </div>

              {selectedItem.notes && (
                <div className="border-l-4 border-[var(--accent-warn)] bg-[var(--bg-elevated)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
                  <div className="mb-1 font-mono-num text-[10px] font-extrabold uppercase text-[var(--accent-warn)]">
                    Indicaciones Operativas
                  </div>
                  {selectedItem.notes}
                </div>
              )}

              {selectedItem.details ? (
                <div className="whitespace-pre-line border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  {selectedItem.details}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Sin notas adicionales cargadas. El administrador puede añadir más información o fotos desde <strong>Panel Admin → Editar Contenido</strong>.
                </p>
              )}

              {me.role === 'admin' && onOpenAdminEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(null);
                    onOpenAdminEdit();
                  }}
                  className="brutal-btn inline-flex min-h-10 items-center gap-2 bg-[var(--accent-warn)] px-4 text-xs font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar bloque o subir foto (Admin)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
