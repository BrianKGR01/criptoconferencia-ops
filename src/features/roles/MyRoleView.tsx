'use client';

import { ArrowRightLeft, CheckSquare, Compass, ShieldCheck, Square, Utensils, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { useOps } from '@/features/ops/OpsProvider';
import type { ReassignmentItem, ShiftType } from '@/lib/types/ops';

const PHASE_LABELS: Record<string, string> = {
  pre_evento: '1. Pre-evento / Briefing 07:00',
  apertura: '2. Apertura (08:00–09:00)',
  evento: '3. Durante la Jornada',
  cierre: '4. Cierre y Sorteo (18:30)',
};

export function MyRoleView() {
  const {
    me,
    zones,
    profiles,
    taskTemplates,
    taskCompletions,
    settings,
    setTaskCompletions,
    setProfiles,
    setReassignments,
  } = useOps();
  const [modalOpen, setModalOpen] = useState(false);
  const [exploreZoneId, setExploreZoneId] = useState<string>('Z1');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [capSelectedIds, setCapSelectedIds] = useState<string[]>([]);
  const [capTargetZone, setCapTargetZone] = useState<string>('Z8');
  const [capTargetShift, setCapTargetShift] = useState<string>('');
  const [capNote, setCapNote] = useState('');
  const [capBusy, setCapBusy] = useState(false);
  const [capMsg, setCapMsg] = useState<string | null>(null);

  const canCaptainReassign =
    settings.captains_can_reassign && (me.role === 'capitan' || me.is_captain) && Boolean(me.zone_id);
  const myTeamMembers = useMemo(
    () => profiles.filter((p) => p.zone_id === me.zone_id && p.id !== me.id),
    [profiles, me.zone_id, me.id]
  );

  const myZone = zones.find((z) => z.id === me.zone_id) ?? null;
  const myZoneCaptain = useMemo(
    () => profiles.find((p) => p.zone_id === me.zone_id && (p.is_captain || p.role === 'capitan')),
    [profiles, me.zone_id]
  );

  const myTasks = useMemo(
    () => taskTemplates.filter((t) => t.zone_id === me.zone_id),
    [taskTemplates, me.zone_id]
  );

  const myCompletedSet = useMemo(
    () => new Set(taskCompletions.filter((c) => c.user_id === me.id).map((c) => c.task_template_id)),
    [taskCompletions, me.id]
  );

  const completedCount = myTasks.filter((t) => myCompletedSet.has(t.id)).length;
  const pct = myTasks.length > 0 ? Math.round((completedCount / myTasks.length) * 100) : 0;

  async function runCaptainReassign() {
    if (capSelectedIds.length === 0) return;
    setCapBusy(true);
    setCapMsg(null);
    try {
      const payload: Record<string, unknown> = {
        userIds: capSelectedIds,
        toZoneId: capTargetZone,
        note: capNote.trim(),
      };
      if (capTargetShift) payload.toShift = capTargetShift;
      const res = await fetch('/api/reassignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setCapMsg(data.error || 'No se pudo reasignar.');
        return;
      }
      if (Array.isArray(data.reassignments)) {
        setReassignments((prev) => [...(data.reassignments as ReassignmentItem[]), ...prev]);
      }
      setProfiles((prev) =>
        prev.map((p) =>
          capSelectedIds.includes(p.id)
            ? { ...p, zone_id: capTargetZone, shift: (capTargetShift as ShiftType) || p.shift }
            : p
        )
      );
      setCapSelectedIds([]);
      setCapNote('');
      setCapMsg(`Reasignación enviada hacia ${capTargetZone}.`);
    } finally {
      setCapBusy(false);
    }
  }

  async function toggleTask(taskId: string) {
    const nextDone = !myCompletedSet.has(taskId);
    setTogglingId(taskId);
    try {
      const res = await fetch('/api/tasks/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskTemplateId: taskId, completed: nextDone }),
      });
      if (res.ok) {
        if (nextDone) {
          setTaskCompletions((prev) => [
            ...prev,
            { user_id: me.id, task_template_id: taskId, completed_at: new Date().toISOString() },
          ]);
        } else {
          setTaskCompletions((prev) =>
            prev.filter((c) => !(c.user_id === me.id && c.task_template_id === taskId))
          );
        }
      }
    } finally {
      setTogglingId(null);
    }
  }

  const exploreZone = zones.find((z) => z.id === exploreZoneId) ?? zones[0] ?? null;
  const exploreStaff = profiles.filter((p) => p.zone_id === exploreZone?.id);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* COLUMNA IZQUIERDA (5 cols): MI ÁREA + ALMUERZO + HERRAMIENTA CAPITÁN */}
      <div className="space-y-5 lg:col-span-5">
        <section className="brutal-box overflow-hidden">
          <div
            className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-4 py-2.5"
            style={{ backgroundColor: myZone?.color_hex || 'var(--accent-primary)' }}
          >
            <span className="font-mono-num text-xs font-black uppercase text-[#090F24]">
              {myZone ? `MI ÁREA · ${myZone.id}` : 'MI ÁREA DE TRABAJO'}
            </span>
            <span className="font-mono-num border border-[#090F24] bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#090F24]">
              TURNO {me.shift}
            </span>
          </div>

          <div className="space-y-3 p-4">
            <div>
              <h1 className="font-display text-xl font-extrabold uppercase text-[var(--text-primary)]">
                {myZone ? myZone.name : 'Área pendiente de asignación'}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Responsable de área:{' '}
                <strong className="text-[var(--text-primary)]">
                  {myZoneCaptain ? `@${myZoneCaptain.nickname || myZoneCaptain.full_name}` : 'Por confirmar'}
                </strong>
              </p>
            </div>

            {myZone && (
              <div className="space-y-2 text-xs">
                <div className="border-l-4 border-[var(--accent-warn)] bg-[var(--bg-elevated)] px-3 py-2">
                  <strong className="uppercase text-[var(--accent-warn)]">Regla de oro:</strong>{' '}
                  {myZone.golden_rule}
                </div>
                <div className="border-l-4 border-[var(--accent-live)] bg-[var(--bg-elevated)] px-3 py-2">
                  <strong className="uppercase text-[var(--accent-live)]">Credenciales:</strong>{' '}
                  {myZone.access_rule}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setExploreZoneId(me.zone_id || 'Z1');
                setModalOpen(true);
              }}
              className="brutal-btn inline-flex min-h-10 w-full items-center justify-center gap-2 bg-[var(--bg-elevated)] px-3.5 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[var(--accent-live)]" />
              Explorar otros roles y áreas (Z1–Z8)
            </button>
          </div>
        </section>

        {/* Tanda de Almuerzo */}
        <section className="brutal-box flex items-start gap-3 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]">
            <Utensils className="h-5 w-5" />
          </div>
          <div className="text-xs">
            <div className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
              Mi Tanda de Almuerzo: {me.lunch_batch || 'Por asignar (12:00–14:00)'}
            </div>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              {settings.restaurant_name} · <strong>No está permitido ingresar comida a Fexpocruz</strong>; al salir marca tu estado en <strong>&quot;En almuerzo (Fuera)&quot;</strong>.
            </p>
            {(me.lunch_relief_note || me.diet_note) && (
              <p className="mt-1 font-bold text-[var(--text-primary)]">
                {me.lunch_relief_note ? `Relevo: ${me.lunch_relief_note}` : ''}
                {me.lunch_relief_note && me.diet_note ? ' · ' : ''}
                {me.diet_note ? `Dieta: ${me.diet_note}` : ''}
              </p>
            )}
          </div>
        </section>

        {/* Herramienta de Reasignación para Capitán (solo si Admin la activó) */}
        {canCaptainReassign && (
          <section className="brutal-box border-[var(--accent-live)] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[var(--text-primary)]">
              <ArrowRightLeft className="h-4 w-4 text-[var(--accent-live)]" />
              Reasignar Equipo de Mi Área ({me.zone_id})
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              El administrador activó el permiso temporal de reasignación para Capitanes.
            </p>
            {myTeamMembers.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                No hay otros voluntarios registrados en {me.zone_id}.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {myTeamMembers.map((m) => {
                    const selected = capSelectedIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setCapSelectedIds((prev) =>
                            prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                          )
                        }
                        className={`brutal-btn min-h-9 px-3 text-xs font-extrabold cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                            : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                        }`}
                      >
                        @{m.nickname || m.full_name} ({m.shift})
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={capTargetZone}
                    onChange={(e) => setCapTargetZone(e.target.value)}
                    className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        Mover a {z.id}
                      </option>
                    ))}
                  </select>
                  <select
                    value={capTargetShift}
                    onChange={(e) => setCapTargetShift(e.target.value)}
                    className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                  >
                    <option value="">Mantener turno</option>
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                    <option value="Jornada">Jornada</option>
                  </select>
                  <button
                    type="button"
                    disabled={capSelectedIds.length === 0 || capBusy}
                    onClick={() => void runCaptainReassign()}
                    className="brutal-btn min-h-10 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] disabled:opacity-40 cursor-pointer"
                  >
                    {capBusy ? 'Enviando...' : `Mover (${capSelectedIds.length})`}
                  </button>
                </div>
                <input
                  type="text"
                  value={capNote}
                  onChange={(e) => setCapNote(e.target.value)}
                  placeholder="Motivo breve (opcional)"
                  className="min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
                {capMsg && <p className="text-xs font-bold text-[var(--accent-live)]">{capMsg}</p>}
              </div>
            )}
          </section>
        )}
      </div>

      {/* COLUMNA DERECHA (7 cols): CHECKLIST TIQUEABLE LIMPIO */}
      <section className="brutal-box overflow-hidden lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
          <div>
            <h2 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
              Checklist de Mis Tareas
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Marca cada paso completado para que coordinación vea tu avance en vivo.
            </p>
          </div>
          <span className="brutal-stamp bg-[var(--status-ok)] px-3 py-1 text-xs font-black text-[#090F24]">
            {completedCount}/{myTasks.length} ({pct}%)
          </span>
        </div>

        <div className="h-2.5 w-full border-b-2 border-[var(--border-ink)] bg-[var(--bg-canvas)]">
          <div className="h-full bg-[var(--status-ok)] transition-all" style={{ width: `${pct}%` }} />
        </div>

        <div className="p-4">
          <StateView
            status={myTasks.length === 0 ? 'empty' : 'ready'}
            emptyTitle="Aún no tienes un área asignada"
            emptyDescription="Cuando Kevin o Robson te asignen a una de las 8 áreas de trabajo (Z1–Z8), verás aquí tus tareas tiqueables."
            emptyActionLabel="Explorar las 8 áreas de trabajo"
            onEmptyAction={() => setModalOpen(true)}
          >
            <div className="space-y-5">
              {(['pre_evento', 'apertura', 'evento', 'cierre'] as const).map((phase) => {
                const items = myTasks.filter((t) => t.phase === phase);
                if (items.length === 0) return null;
                return (
                  <div key={phase}>
                    <div className="mb-2 border-b-2 border-[var(--border-subtle)] pb-1 font-mono-num text-[11px] font-black uppercase tracking-wider text-[var(--accent-live)]">
                      {PHASE_LABELS[phase]}
                    </div>
                    <div className="divide-y-2 divide-[var(--border-subtle)] border-2 border-[var(--border-subtle)]">
                      {items.map((t) => {
                        const done = myCompletedSet.has(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            disabled={togglingId === t.id}
                            onClick={() => void toggleTask(t.id)}
                            className={`flex min-h-13 w-full items-start gap-3 p-3 text-left transition hover:bg-[var(--bg-elevated)] cursor-pointer ${
                              done ? 'bg-[var(--bg-elevated)] opacity-80' : 'bg-[var(--bg-surface)]'
                            }`}
                          >
                            {done ? (
                              <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]" />
                            ) : (
                              <Square className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                            )}
                            <div>
                              <div
                                className={`text-sm font-extrabold ${
                                  done
                                    ? 'text-[var(--text-secondary)] line-through'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {t.title}
                              </div>
                              {t.description && (
                                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                  {t.description}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </StateView>
        </div>
      </section>

      {/* MODAL EXPLORAR OTROS ROLES Y ÁREAS (Z1–Z8) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Explorar otros roles"
        >
          <div className="brutal-box flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[var(--accent-live)]" />
                <h3 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
                  Explorar Otros Roles y Áreas (Z1–Z8)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar modal de roles"
                className="brutal-btn inline-flex h-9 w-9 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto border-b-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-4 py-2.5">
              {zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setExploreZoneId(z.id)}
                  className={`brutal-btn font-mono-num min-h-9 shrink-0 px-3 text-xs font-extrabold cursor-pointer ${
                    exploreZone?.id === z.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  {z.id} · {z.short_name}
                </button>
              ))}
            </div>

            {exploreZone && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
                <div>
                  <span
                    className="brutal-stamp px-2 py-0.5 text-xs font-black text-[#090F24]"
                    style={{ backgroundColor: exploreZone.color_hex }}
                  >
                    {exploreZone.id} · {exploreZone.staff_target}
                  </span>
                  <h4 className="font-display mt-2 text-lg font-extrabold uppercase text-[var(--text-primary)]">
                    {exploreZone.name}
                  </h4>
                  <p className="text-[var(--text-secondary)]">{exploreZone.location}</p>
                </div>

                <div className="border-l-4 border-[var(--accent-live)] bg-[var(--bg-elevated)] p-3">
                  <strong className="uppercase text-[var(--accent-live)]">Control de acceso:</strong>{' '}
                  {exploreZone.access_rule}
                </div>

                <ul className="list-disc space-y-1.5 pl-4 text-[var(--text-primary)]">
                  {exploreZone.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>

                <div className="border-l-4 border-[var(--accent-warn)] bg-[var(--bg-elevated)] p-3">
                  <strong className="uppercase text-[var(--accent-warn)]">Regla de oro:</strong>{' '}
                  {exploreZone.golden_rule}
                </div>

                <div>
                  <div className="mb-1.5 font-mono-num font-extrabold uppercase text-[var(--text-secondary)]">
                    Equipo asignado en {exploreZone.id} ({exploreStaff.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {exploreStaff.length === 0 ? (
                      <span className="text-[var(--text-muted)]">Sin registros aún.</span>
                    ) : (
                      exploreStaff.map((p) => (
                        <span
                          key={p.id}
                          className="brutal-stamp bg-[var(--bg-elevated)] px-2.5 py-1 font-bold text-[var(--text-primary)]"
                        >
                          @{p.nickname || p.full_name} ({p.shift})
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
