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
  const myCellMembers = useMemo(
    () => profiles.filter((p) => p.zone_id === me.zone_id && p.id !== me.id),
    [profiles, me.zone_id, me.id]
  );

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
    <div className="space-y-4">
      {/* Tarjeta de Mi Rol */}
      <div className="surface-card overflow-hidden">
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: myZone?.color_hex || 'var(--accent-primary)' }}
        />
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                {myZone && (
                  <span
                    className="font-mono-num rounded px-2 py-0.5 text-xs font-bold text-[var(--brand-midnight)]"
                    style={{ backgroundColor: myZone.color_hex }}
                  >
                    {myZone.id}
                  </span>
                )}
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {myZone ? myZone.name : 'Célula pendiente de asignación'}
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Turno: <strong className="text-[var(--text-primary)]">{me.shift}</strong> · Capitán:{' '}
                <strong className="text-[var(--text-primary)]">
                  {myZoneCaptain ? `@${myZoneCaptain.nickname || myZoneCaptain.full_name}` : 'Por confirmar'}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setExploreZoneId(me.zone_id || 'Z1');
                setModalOpen(true);
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[var(--accent-live)]" />
              Explorar otros roles
            </button>
          </div>

          {myZone && (
            <div className="mt-3 space-y-2 text-xs">
              <div className="elevated-box px-3 py-2">
                <strong className="text-[var(--accent-warn)]">Regla de oro:</strong> {myZone.golden_rule}
              </div>
              <div className="elevated-box px-3 py-2">
                <strong className="text-[var(--accent-live)]">Acceso / Credenciales:</strong> {myZone.access_rule}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mi Tanda de Almuerzo (Afuera de Fexpocruz) */}
      <div className="surface-card flex items-start gap-3 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--status-out)]">
          <Utensils className="h-5 w-5" />
        </div>
        <div className="text-xs">
          <div className="font-display text-sm font-bold text-[var(--text-primary)]">
            Mi Tanda de Almuerzo: {me.lunch_batch || 'Por asignar (12:00–14:00)'}
          </div>
          <p className="mt-0.5 text-[var(--text-secondary)]">
            {settings.restaurant_name} · Recuerda que <strong>no se puede ingresar comida a Fexpocruz</strong>; marca tu estado en <strong>&quot;En almuerzo (Fuera)&quot;</strong> al salir.
          </p>
          {(me.lunch_relief_note || me.diet_note) && (
            <p className="mt-1 font-semibold text-[var(--text-primary)]">
              {me.lunch_relief_note ? `Relevo: ${me.lunch_relief_note}` : ''}
              {me.lunch_relief_note && me.diet_note ? ' · ' : ''}
              {me.diet_note ? `Dieta registrada: ${me.diet_note}` : ''}
            </p>
          )}
        </div>
      </div>

      {/* Herramienta de Reasignación de Célula (solo si Admin habilitó captains_can_reassign) */}
      {canCaptainReassign && (
        <div className="surface-card border-[var(--accent-live)] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <ArrowRightLeft className="h-4 w-4 text-[var(--accent-live)]" />
            Reasignar Voluntarios de Mi Célula ({me.zone_id})
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            El administrador activó el permiso temporal de reasignación para Capitanes.
          </p>
          {myCellMembers.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No hay otros voluntarios registrados en {me.zone_id}.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {myCellMembers.map((m) => {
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
                      className={`min-h-9 rounded-full border px-3 text-xs font-bold cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-live)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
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
                  className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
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
                  className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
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
                  className="min-h-10 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-primary-fg)] disabled:opacity-40 cursor-pointer"
                >
                  {capBusy ? 'Enviando...' : `Reasignar (${capSelectedIds.length})`}
                </button>
              </div>
              <input
                type="text"
                value={capNote}
                onChange={(e) => setCapNote(e.target.value)}
                placeholder="Motivo breve (opcional)"
                className="min-h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              {capMsg && <p className="text-xs font-semibold text-[var(--accent-live)]">{capMsg}</p>}
            </div>
          )}
        </div>
      )}

      {/* Checklist Tiqueable */}
      <div className="surface-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Checklist de Mis Tareas
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Tiquea cada hito conforme lo completes (se refleja en tiempo real en coordinación).
            </p>
          </div>
          <span className="font-mono-num rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-xs font-bold text-[var(--status-ok)]">
            {completedCount}/{myTasks.length} ({pct}%)
          </span>
        </div>

        <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full rounded-full bg-[var(--status-ok)] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <StateView
          status={myTasks.length === 0 ? 'empty' : 'ready'}
          emptyTitle="Aún no tienes una célula asignada"
          emptyDescription="Cuando Kevin o Robson te asignen tu célula (Z1–Z8), verás aquí tus tareas tiqueables."
          emptyActionLabel="Explorar las 8 células"
          onEmptyAction={() => setModalOpen(true)}
        >
          <div className="space-y-4">
            {(['pre_evento', 'apertura', 'evento', 'cierre'] as const).map((phase) => {
              const items = myTasks.filter((t) => t.phase === phase);
              if (items.length === 0) return null;
              return (
                <div key={phase}>
                  <div className="font-mono-num mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
                    {PHASE_LABELS[phase]}
                  </div>
                  <div className="space-y-2">
                    {items.map((t) => {
                      const done = myCompletedSet.has(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={togglingId === t.id}
                          onClick={() => void toggleTask(t.id)}
                          className={`flex min-h-13 w-full items-start gap-3 rounded-[var(--radius-md)] border p-3 text-left transition cursor-pointer ${
                            done
                              ? 'border-[var(--status-ok)] bg-[var(--bg-elevated)] opacity-80'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {done ? (
                            <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]" />
                          ) : (
                            <Square className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                          )}
                          <div>
                            <div
                              className={`text-sm font-bold ${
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

      {/* Modal Explorar Otros Roles (Z1–Z8) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-2 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Explorar otros roles"
        >
          <div className="surface-card flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden">
            <div className="summit-bar" />
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[var(--accent-live)]" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Explorar Otros Roles (Z1–Z8)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar modal de roles"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] px-4 py-2.5">
              {zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setExploreZoneId(z.id)}
                  className={`font-mono-num min-h-9 shrink-0 rounded-full px-3 text-xs font-bold cursor-pointer ${
                    exploreZone?.id === z.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {z.id}
                </button>
              ))}
            </div>

            {exploreZone && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
                <div>
                  <span
                    className="font-mono-num rounded px-2 py-0.5 text-xs font-bold text-[var(--brand-midnight)]"
                    style={{ backgroundColor: exploreZone.color_hex }}
                  >
                    {exploreZone.id} · {exploreZone.staff_target}
                  </span>
                  <h4 className="font-display mt-2 text-lg font-bold text-[var(--text-primary)]">
                    {exploreZone.name}
                  </h4>
                  <p className="text-[var(--text-secondary)]">{exploreZone.location}</p>
                </div>

                <div className="elevated-box p-3">
                  <strong className="text-[var(--accent-live)]">Acceso:</strong> {exploreZone.access_rule}
                </div>

                <ul className="list-disc space-y-1.5 pl-4 text-[var(--text-primary)]">
                  {exploreZone.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>

                <div className="elevated-box border-l-4 border-l-[var(--accent-warn)] p-3">
                  <strong>Regla de oro:</strong> {exploreZone.golden_rule}
                </div>

                <div>
                  <div className="mb-1 font-bold text-[var(--text-secondary)]">
                    Asignados en {exploreZone.id} ({exploreStaff.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {exploreStaff.length === 0 ? (
                      <span className="text-[var(--text-muted)]">Sin registros aún.</span>
                    ) : (
                      exploreStaff.map((p) => (
                        <span
                          key={p.id}
                          className="rounded-full bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold text-[var(--text-primary)]"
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
