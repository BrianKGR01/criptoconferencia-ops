'use client';

import { CalendarClock, Clock, Megaphone, Sparkles, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { useOps } from '@/features/ops/OpsProvider';
import { computeActiveAndNext, formatHm, getBoliviaClock } from '@/lib/time/bolivia';
import type { ScheduleTrack } from '@/lib/types/ops';

const TRACK_TABS: Array<{ id: ScheduleTrack; label: string; icon: typeof CalendarClock }> = [
  { id: 'staff', label: 'Operativo Staff', icon: CalendarClock },
  { id: 'main_stage', label: 'Charlas (Principal)', icon: Megaphone },
  { id: 'workshops', label: 'Talleres (~250)', icon: Wrench },
];

export function ScheduleView({
  track,
  onTrackChange,
}: {
  track: ScheduleTrack;
  onTrackChange: (next: ScheduleTrack) => void;
}) {
  const { scheduleItems } = useOps();
  const [clock, setClock] = useState(() => getBoliviaClock());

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
    <div className="space-y-4">
      {/* Tarjeta EN VIVO ("¿En qué estamos ahora?") */}
      <div className="surface-card overflow-hidden">
        <div className="summit-bar" />
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
              <span className="live-dot inline-block h-2 w-2 rounded-full bg-[var(--accent-live)]" />
              {live.statusLabel === 'en_curso'
                ? 'EN CURSO AHORA'
                : live.statusLabel === 'proximo'
                  ? 'PRÓXIMO BLOQUE'
                  : 'JORNADA COMPLETADA'}
            </span>
            <span className="font-mono-num inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-warn)]" />
              Bolivia {clock.timeHm} · {clock.dateIso}
            </span>
          </div>

          {live.current ? (
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-sm font-bold text-[var(--accent-warn)]">
                  {formatHm(live.current.start_time)} – {formatHm(live.current.end_time)}
                </span>
                {live.current.is_sponsor_priority && (
                  <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-[var(--accent-warn)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-warn-fg)]">
                    <Sparkles className="h-3 w-3" />
                    PRIORIDAD SPONSOR
                  </span>
                )}
              </div>
              <h2 className="font-display mt-1 text-lg font-bold text-[var(--text-primary)]">
                {live.current.title}
              </h2>
              {live.current.speaker && (
                <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
                  {live.current.speaker} {live.current.org ? `· ${live.current.org}` : ''}
                </p>
              )}
              {live.current.notes && (
                <p className="mt-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                  {live.current.notes}
                </p>
              )}
            </div>
          ) : live.next ? (
            <div className="mt-3">
              <div className="font-mono-num text-xs font-bold text-[var(--accent-warn)]">
                {live.next.event_day} · {formatHm(live.next.start_time)} – {formatHm(live.next.end_time)}
              </div>
              <h2 className="font-display mt-1 text-lg font-bold text-[var(--text-primary)]">
                {live.next.title}
              </h2>
              {live.next.notes && (
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{live.next.notes}</p>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              Todos los bloques de este cronograma han concluido.
            </p>
          )}

          {live.current && live.next && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
              <span className="text-[var(--text-muted)]">Siguiente:</span>
              <span className="truncate font-semibold text-[var(--text-primary)]">
                <span className="font-mono-num text-[var(--accent-live)]">
                  {formatHm(live.next.start_time)}
                </span>{' '}
                · {live.next.title}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Selector de 3 Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
        {TRACK_TABS.map((t) => {
          const Icon = t.icon;
          const active = track === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTrackChange(t.id)}
              className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] px-2 py-1.5 text-[11px] font-bold transition sm:flex-row sm:gap-2 sm:text-xs cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Recordatorio contextual para Talleres */}
      {track === 'workshops' && (
        <div className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--zone-z3)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
          <span className="font-mono-num rounded bg-[var(--zone-z3)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-midnight)]">
            Z3 CONTROL
          </span>
          <span>
            Puerta única estricta: acceso <strong>solo con Gafete de Talleres o Manilla VIP</strong> (~250 sillas).
          </span>
        </div>
      )}

      {/* Lista de bloques */}
      <StateView
        status={trackItems.length === 0 ? 'empty' : 'ready'}
        emptyTitle="Sin bloques cargados"
        emptyDescription="Aún no hay horarios registrados en esta pista."
      >
        <div className="space-y-2.5">
          {trackItems.map((item) => {
            const isCurrent = live.current?.id === item.id;
            return (
              <div
                key={item.id}
                className={`surface-card p-3.5 transition ${
                  isCurrent
                    ? 'border-[var(--accent-live)] ring-1 ring-[var(--accent-live)]'
                    : item.is_sponsor_priority
                      ? 'border-[var(--accent-warn)]'
                      : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[var(--accent-live)]">
                      {item.event_day === '2026-12-11' ? 'Vie 11 · ' : ''}
                      {formatHm(item.start_time)} – {formatHm(item.end_time)}
                    </span>
                    {item.category && (
                      <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                        {item.category}
                      </span>
                    )}
                    {isCurrent && (
                      <span className="font-mono-num rounded-full bg-[var(--status-ok)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--brand-midnight)]">
                        AHORA
                      </span>
                    )}
                  </div>
                  {item.is_sponsor_priority && (
                    <span className="font-mono-num shrink-0 rounded-full bg-[var(--accent-warn)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-warn-fg)]">
                      PRIORIDAD SPONSOR
                    </span>
                  )}
                </div>

                <h3 className="font-display mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                {(item.speaker || item.org) && (
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {item.speaker}
                    {item.speaker && item.org ? ' · ' : ''}
                    {item.org}
                  </p>
                )}
                {item.notes && (
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">{item.notes}</p>
                )}
              </div>
            );
          })}
        </div>
      </StateView>
    </div>
  );
}
