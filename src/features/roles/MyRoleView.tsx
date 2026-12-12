'use client';

import {
  ArrowRightLeft,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Compass,
  Layers,
  Search,
  ShieldCheck,
  Square,
  UserCheck,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { useOps } from '@/features/ops/OpsProvider';
import { PRESENCE_INFO } from '@/lib/presence/rules';
import type { Profile, ReassignmentItem, ShiftType } from '@/lib/types/ops';

const PHASE_LABELS: Record<string, string> = {
  pre_evento: '1. Pre-evento / Briefing 07:00',
  apertura: '2. Apertura (08:00–09:00)',
  evento: '3. Durante la Jornada',
  cierre: '4. Cierre y Sorteo (18:30)',
};

type RoleControlTab = 'mine' | 'by_area' | 'by_volunteer';
type VolunteerFilter = 'all' | 'pending' | 'inside' | 'not_arrived';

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

  const isAdmin = me.role === 'admin';
  const isCaptain = me.role === 'capitan' || me.is_captain;

  const [controlTab, setControlTab] = useState<RoleControlTab>('mine');
  const [openAreaIds, setOpenAreaIds] = useState<string[]>(['Z1']);
  const [openVolIds, setOpenVolIds] = useState<string[]>([]);
  const [volSearch, setVolSearch] = useState('');
  const [volFilter, setVolFilter] = useState<VolunteerFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [exploreZoneId, setExploreZoneId] = useState<string>('Z1');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [capSelectedIds, setCapSelectedIds] = useState<string[]>([]);
  const [capTargetZone, setCapTargetZone] = useState<string>('Z8');
  const [capTargetShift, setCapTargetShift] = useState<string>('');
  const [capNote, setCapNote] = useState('');
  const [capBusy, setCapBusy] = useState(false);
  const [capMsg, setCapMsg] = useState<string | null>(null);

  const canCaptainReassign =
    settings.captains_can_reassign && isCaptain && Boolean(me.zone_id);
  const myTeamMembers = useMemo(
    () => profiles.filter((p) => p.zone_id === me.zone_id && p.id !== me.id),
    [profiles, me.zone_id, me.id]
  );

  // Admin sin zona explícita cae automáticamente a Z0 (Coordinación General)
  const effectiveZoneId = me.zone_id || (isAdmin ? 'Z0' : null);
  const myZone = zones.find((z) => z.id === effectiveZoneId) ?? null;

  const myZoneCaptain = useMemo(
    () =>
      profiles.find(
        (p) => p.zone_id === effectiveZoneId && (p.is_captain || p.role === 'capitan')
      ),
    [profiles, effectiveZoneId]
  );

  const myTasks = useMemo(
    () => taskTemplates.filter((t) => t.zone_id === effectiveZoneId),
    [taskTemplates, effectiveZoneId]
  );

  const completionMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const c of taskCompletions) {
      let set = map.get(c.user_id);
      if (!set) {
        set = new Set<string>();
        map.set(c.user_id, set);
      }
      set.add(c.task_template_id);
    }
    return map;
  }, [taskCompletions]);

  const myCompletedSet = useMemo(
    () => completionMap.get(me.id) ?? new Set<string>(),
    [completionMap, me.id]
  );

  const completedCount = myTasks.filter((t) => myCompletedSet.has(t.id)).length;
  const pct = myTasks.length > 0 ? Math.round((completedCount / myTasks.length) * 100) : 0;

  // Áreas supervisables: Admin ve Z0–Z8; Capitán ve su propia área
  const supervisedZones = useMemo(() => {
    if (isAdmin) return zones;
    if (isCaptain && effectiveZoneId) return zones.filter((z) => z.id === effectiveZoneId);
    return [];
  }, [isAdmin, isCaptain, zones, effectiveZoneId]);

  const areaSummaries = useMemo(() => {
    return supervisedZones.map((z) => {
      const zStaff = profiles
        .filter((p) => p.zone_id === z.id)
        .sort((a, b) => Number(b.is_captain) - Number(a.is_captain) || a.full_name.localeCompare(b.full_name));
      const zTasks = taskTemplates.filter((t) => t.zone_id === z.id);
      const captain = zStaff.find((p) => p.is_captain || p.role === 'capitan') ?? null;
      const insideCount = zStaff.filter(
        (p) => p.presence_status === 'en_puesto' || p.presence_status === 'en_movimiento'
      ).length;
      const totalPossible = zStaff.length * zTasks.length;
      let totalDone = 0;
      for (const p of zStaff) {
        const doneSet = completionMap.get(p.id);
        if (!doneSet) continue;
        for (const t of zTasks) {
          if (doneSet.has(t.id)) totalDone++;
        }
      }
      const areaPct = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;
      return {
        zone: z,
        staff: zStaff,
        tasks: zTasks,
        captain,
        insideCount,
        totalDone,
        totalPossible,
        areaPct,
      };
    });
  }, [supervisedZones, profiles, taskTemplates, completionMap]);

  // Lista de voluntarios supervisados para pestaña "Por Voluntario"
  const supervisedVolunteers = useMemo(() => {
    const base: Profile[] = isAdmin
      ? profiles
      : isCaptain && effectiveZoneId
        ? profiles.filter((p) => p.zone_id === effectiveZoneId)
        : [];

    const q = volSearch.trim().toLowerCase();

    return base
      .map((p) => {
        const pZoneId = p.zone_id || (p.role === 'admin' ? 'Z0' : '');
        const tasks = taskTemplates.filter((t) => t.zone_id === pZoneId);
        const doneSet = completionMap.get(p.id) ?? new Set<string>();
        const done = tasks.filter((t) => doneSet.has(t.id)).length;
        const pPct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
        return { profile: p, tasks, doneSet, done, total: tasks.length, pct: pPct };
      })
      .filter(({ profile: p, done, total }) => {
        if (volFilter === 'pending' && total > 0 && done >= total) return false;
        if (
          volFilter === 'inside' &&
          p.presence_status !== 'en_puesto' &&
          p.presence_status !== 'en_movimiento'
        ) {
          return false;
        }
        if (volFilter === 'not_arrived' && p.presence_status !== 'sin_llegar') return false;
        if (!q) return true;
        return (
          p.full_name.toLowerCase().includes(q) ||
          (p.nickname || '').toLowerCase().includes(q) ||
          (p.zone_id || '').toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const za = a.profile.zone_id || 'Z9';
        const zb = b.profile.zone_id || 'Z9';
        if (za !== zb) return za.localeCompare(zb);
        return (
          Number(b.profile.is_captain) - Number(a.profile.is_captain) ||
          a.profile.full_name.localeCompare(b.profile.full_name)
        );
      });
  }, [isAdmin, isCaptain, effectiveZoneId, profiles, taskTemplates, completionMap, volSearch, volFilter]);

  // Resumen global para Admin (cuántas tareas completadas en todo el equipo)
  const globalStats = useMemo(() => {
    const totalStaff = profiles.filter((p) => p.role !== 'admin').length;
    const insideStaff = profiles.filter(
      (p) =>
        p.role !== 'admin' &&
        (p.presence_status === 'en_puesto' || p.presence_status === 'en_movimiento')
    ).length;
    let totalDone = 0;
    let totalPossible = 0;
    for (const a of areaSummaries) {
      if (a.zone.id === 'Z0') continue;
      totalDone += a.totalDone;
      totalPossible += a.totalPossible;
    }
    const globalPct = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0;
    return { totalStaff, insideStaff, totalDone, totalPossible, globalPct };
  }, [profiles, areaSummaries]);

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

  async function toggleTaskForUser(userId: string, taskId: string) {
    const currentSet = completionMap.get(userId) ?? new Set<string>();
    const nextDone = !currentSet.has(taskId);
    const key = `${userId}:${taskId}`;
    setTogglingKey(key);
    try {
      const payload: Record<string, unknown> = {
        taskTemplateId: taskId,
        completed: nextDone,
      };
      if (userId !== me.id) payload.targetUserId = userId;

      const res = await fetch('/api/tasks/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        if (nextDone) {
          setTaskCompletions((prev) => [
            ...prev,
            { user_id: userId, task_template_id: taskId, completed_at: new Date().toISOString() },
          ]);
        } else {
          setTaskCompletions((prev) =>
            prev.filter((c) => !(c.user_id === userId && c.task_template_id === taskId))
          );
        }
      }
    } finally {
      setTogglingKey(null);
    }
  }

  function toggleAreaOpen(zoneId: string) {
    setOpenAreaIds((prev) =>
      prev.includes(zoneId) ? prev.filter((id) => id !== zoneId) : [...prev, zoneId]
    );
  }

  function toggleVolOpen(userId: string) {
    setOpenVolIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  function jumpToVolunteer(userId: string) {
    setControlTab('by_volunteer');
    setVolFilter('all');
    setVolSearch('');
    setOpenVolIds((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
  }

  const exploreZone = zones.find((z) => z.id === exploreZoneId) ?? zones[0] ?? null;
  const exploreStaff = profiles.filter((p) => p.zone_id === exploreZone?.id);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* COLUMNA IZQUIERDA (4 cols en desktop): MI ÁREA + ALMUERZO + RESUMEN */}
      <div className="space-y-5 lg:col-span-4">
        <section className="brutal-box overflow-hidden">
          <div
            className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-4 py-2.5"
            style={{ backgroundColor: myZone?.color_hex || 'var(--accent-primary)' }}
          >
            <span className="font-mono-num text-xs font-black uppercase text-[#090F24]">
              {myZone ? `MI ÁREA · ${myZone.id}` : 'MI ÁREA DE TRABAJO'}
            </span>
            <span className="font-mono-num border border-[#090F24] bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#090F24]">
              {isAdmin ? 'ADMIN · Z0' : `TURNO ${me.shift}`}
            </span>
          </div>

          <div className="space-y-3 p-4">
            <div>
              <h1 className="font-display text-xl font-extrabold uppercase text-[var(--text-primary)]">
                {myZone ? myZone.name : 'Área pendiente de asignación'}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isAdmin ? (
                  <>
                    Rol: <strong className="text-[var(--text-primary)]">Coordinación General (Z0–Z8)</strong>
                  </>
                ) : (
                  <>
                    Responsable de área:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {myZoneCaptain
                        ? `@${myZoneCaptain.nickname || myZoneCaptain.full_name}`
                        : 'Por confirmar'}
                    </strong>
                  </>
                )}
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

            {isAdmin && (
              <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <div className="rounded bg-[var(--bg-elevated)] p-2.5">
                  <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--text-muted)]">
                    Equipo en sede
                  </div>
                  <div className="font-mono-num mt-0.5 text-lg font-black text-[var(--text-primary)]">
                    {globalStats.insideStaff}/{globalStats.totalStaff}
                  </div>
                </div>
                <div className="rounded bg-[var(--bg-elevated)] p-2.5">
                  <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--text-muted)]">
                    Avance Z1–Z8
                  </div>
                  <div className="font-mono-num mt-0.5 text-lg font-black text-[var(--status-ok)]">
                    {globalStats.globalPct}%
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setExploreZoneId(effectiveZoneId || 'Z1');
                setModalOpen(true);
              }}
              className="brutal-btn inline-flex min-h-10 w-full items-center justify-center gap-2 bg-[var(--bg-elevated)] px-3.5 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[var(--accent-live)]" />
              Explorar todas las áreas (Z0–Z8)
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
              Mi Tanda de Almuerzo: {me.lunch_batch || (isAdmin ? 'Supervisión Tandas 1–3' : 'Por asignar (12:00–14:00)')}
            </div>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              {settings.restaurant_name} · <strong>No está permitido ingresar comida a Fexpocruz</strong>; al salir marca tu estado en <strong>&quot;En almuerzo (Fuera)&quot;</strong>.
            </p>
            {(me.lunch_relief_note || me.diet_note) && (
              <p className="mt-1 font-bold text-[var(--text-primary)]">
                {me.lunch_relief_note ? `Nota: ${me.lunch_relief_note}` : ''}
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
                    {zones
                      .filter((z) => z.id !== 'Z0')
                      .map((z) => (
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

      {/* COLUMNA DERECHA (8 cols): CHECKLIST PROPIO + SUPERVISIÓN DESPLEGABLE POR ÁREA Y VOLUNTARIO */}
      <div className="space-y-4 lg:col-span-8">
        {/* Selector de vistas para Admin (3 vistas) o Capitán (2 vistas) — etiquetas cortas en móvil */}
        {(isAdmin || isCaptain) && (
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setControlTab('mine')}
              className={`brutal-btn flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden px-1.5 py-2 text-[11px] font-extrabold uppercase sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-xs cursor-pointer ${
                controlTab === 'mine'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <CheckSquare className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate sm:hidden">Mis Tareas</span>
              <span className="hidden truncate sm:inline">Mis Tareas ({effectiveZoneId || 'Z0'})</span>
            </button>
            <button
              type="button"
              onClick={() => setControlTab('by_area')}
              className={`brutal-btn flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden px-1.5 py-2 text-[11px] font-extrabold uppercase sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-xs cursor-pointer ${
                controlTab === 'by_area'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate sm:hidden">{isAdmin ? 'Por Área' : effectiveZoneId}</span>
              <span className="hidden truncate sm:inline">{isAdmin ? 'Por Área (Z0–Z8)' : `Avance ${effectiveZoneId}`}</span>
            </button>
            <button
              type="button"
              onClick={() => setControlTab('by_volunteer')}
              className={`brutal-btn flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden px-1.5 py-2 text-[11px] font-extrabold uppercase sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-xs cursor-pointer ${
                controlTab === 'by_volunteer'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate sm:hidden">Equipo ({supervisedVolunteers.length})</span>
              <span className="hidden truncate sm:inline">Por Voluntario ({supervisedVolunteers.length})</span>
            </button>
          </div>
        )}

        {/* VISTA 1: MIS TAREAS (Z0 para Admin, o su Z1–Z8 para Voluntarios/Capitanes) */}
        {controlTab === 'mine' && (
          <section className="brutal-box overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div>
                <h2 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
                  {isAdmin ? 'Checklist Maestro — Coordinación General (Z0)' : 'Checklist de Mis Tareas'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {isAdmin
                    ? 'Tus hitos de dirección general. Usa las pestañas "Por Área" y "Por Voluntario" para supervisar a todo el equipo.'
                    : 'Marca cada paso completado para que coordinación vea tu avance en vivo.'}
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
                emptyDescription="Cuando coordinación te asigne a una de las áreas de trabajo (Z1–Z8), verás aquí tus tareas tiqueables."
                emptyActionLabel="Explorar las áreas de trabajo"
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
                            const key = `${me.id}:${t.id}`;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                disabled={togglingKey === key}
                                onClick={() => void toggleTaskForUser(me.id, t.id)}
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
        )}

        {/* VISTA 2: DESPLEGABLES POR ÁREA (Z0–Z8) */}
        {controlTab === 'by_area' && (isAdmin || isCaptain) && (
          <section className="brutal-box overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div>
                <h2 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
                  Control Desplegable por Áreas
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Despliega cada área para revisar el avance de sus tareas y el cumplimiento de cada integrante en vivo.
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setOpenAreaIds(supervisedZones.map((z) => z.id))}
                  className="brutal-btn min-h-8 bg-[var(--bg-surface)] px-2.5 text-[11px] font-bold uppercase text-[var(--text-primary)] cursor-pointer"
                >
                  Abrir todas
                </button>
                <button
                  type="button"
                  onClick={() => setOpenAreaIds([])}
                  className="brutal-btn min-h-8 bg-[var(--bg-surface)] px-2.5 text-[11px] font-bold uppercase text-[var(--text-primary)] cursor-pointer"
                >
                  Contraer
                </button>
              </div>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {areaSummaries.map(
                ({ zone, staff, tasks, captain, insideCount, totalDone, totalPossible, areaPct }) => {
                  const isOpen = openAreaIds.includes(zone.id);
                  return (
                    <div key={zone.id} className="bg-[var(--bg-surface)]">
                      <button
                        type="button"
                        onClick={() => toggleAreaOpen(zone.id)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-3 text-left transition hover:bg-[var(--bg-elevated)] sm:gap-3 sm:px-4 sm:py-3.5 cursor-pointer"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--accent-live)]" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          )}
                          <span
                            className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[11px] font-black text-[#090F24] sm:px-2 sm:text-xs"
                            style={{ backgroundColor: zone.color_hex }}
                          >
                            {zone.id}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-display text-xs font-extrabold uppercase text-[var(--text-primary)] sm:text-sm">
                              {zone.name}
                            </div>
                            <div className="truncate text-[11px] text-[var(--text-secondary)]">
                              {captain ? `Cap: @${captain.nickname || captain.full_name}` : 'Sin capitán'}
                              {' · '}
                              {insideCount}/{staff.length} sede
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center">
                          <div className="w-16 sm:w-24">
                            <div className="flex justify-between font-mono-num text-[10px] font-bold">
                              <span className="text-[var(--text-muted)]">
                                {totalDone}/{totalPossible}
                              </span>
                              <span className="text-[var(--text-primary)]">{areaPct}%</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                              <div
                                className="h-full transition-all"
                                style={{ width: `${areaPct}%`, backgroundColor: zone.color_hex }}
                              />
                            </div>
                          </div>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="space-y-4 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-4">
                          {/* Sub-bloque A: Tareas del área con quién la cumplió */}
                          <div>
                            <div className="mb-2 font-mono-num text-[10px] font-black uppercase tracking-wider text-[var(--accent-live)]">
                              Tareas de {zone.id} ({tasks.length})
                            </div>
                            {tasks.length === 0 ? (
                              <p className="text-xs text-[var(--text-muted)]">Sin tareas configuradas.</p>
                            ) : (
                              <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                                {tasks.map((t) => {
                                  const doneBy = staff.filter((p) => completionMap.get(p.id)?.has(t.id));
                                  const pendingBy = staff.filter((p) => !completionMap.get(p.id)?.has(t.id));
                                  return (
                                    <div key={t.id} className="p-3 text-xs">
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                          <span className="font-mono-num mr-1.5 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                                            [{PHASE_LABELS[t.phase]?.split('.')[0] || t.phase}]
                                          </span>
                                          <strong className="text-[var(--text-primary)]">{t.title}</strong>
                                        </div>
                                        <span className="font-mono-num shrink-0 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--text-primary)]">
                                          {doneBy.length}/{staff.length} listos
                                        </span>
                                      </div>
                                      {staff.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-1">
                                          {doneBy.map((p) => (
                                            <span
                                              key={p.id}
                                              className="inline-flex items-center gap-1 rounded bg-[var(--status-ok)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-ok)]"
                                            >
                                              ✓ @{p.nickname || p.full_name}
                                            </span>
                                          ))}
                                          {pendingBy.map((p) => (
                                            <span
                                              key={p.id}
                                              className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                                            >
                                              ○ @{p.nickname || p.full_name}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Sub-bloque B: Integrantes del área con acceso rápido */}
                          <div>
                            <div className="mb-2 flex items-center gap-1.5 font-mono-num text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                              <Users className="h-3.5 w-3.5" />
                              Voluntarios asignados a {zone.id} ({staff.length})
                            </div>
                            {staff.length === 0 ? (
                              <p className="text-xs text-[var(--text-muted)]">Sin perfiles activos aún en esta área.</p>
                            ) : (
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {staff.map((p) => {
                                  const st = PRESENCE_INFO[p.presence_status];
                                  const doneSet = completionMap.get(p.id) ?? new Set<string>();
                                  const done = tasks.filter((t) => doneSet.has(t.id)).length;
                                  const pPct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
                                  return (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => jumpToVolunteer(p.id)}
                                      className="flex items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left text-xs transition hover:border-[var(--accent-primary)] cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div className="truncate font-bold text-[var(--text-primary)]">
                                          @{p.nickname || p.full_name}
                                          {p.is_captain && (
                                            <span className="ml-1 text-[var(--accent-warn)]">★</span>
                                          )}
                                        </div>
                                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-secondary)]">
                                          <span
                                            className="inline-block h-2 w-2 rounded-full"
                                            style={{ backgroundColor: st.colorVar }}
                                          />
                                          <span>{st.shortLabel}</span>
                                          <span>· {p.shift}</span>
                                        </div>
                                      </div>
                                      <span className="font-mono-num shrink-0 text-[11px] font-black text-[var(--text-primary)]">
                                        {done}/{tasks.length} ({pPct}%)
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
              )}
            </div>
          </section>
        )}

        {/* VISTA 3: CONTROL INDIVIDUAL POR VOLUNTARIO */}
        {controlTab === 'by_volunteer' && (isAdmin || isCaptain) && (
          <section className="brutal-box overflow-hidden">
            <div className="space-y-3 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
                    Control Individual por Voluntario
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Revisa el checklist exacto de cada persona en vivo. {isAdmin ? 'Como Admin puedes marcar o corregir tareas directamente.' : ''}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-[var(--text-primary)]">
                  {supervisedVolunteers.length} visibles
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={volSearch}
                    onChange={(e) => setVolSearch(e.target.value)}
                    placeholder="Buscar por nombre, @usuario o área (ej. Z1)..."
                    className="min-h-9 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] pl-8 pr-3 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: 'Todos' },
                      { id: 'pending', label: 'Con pendientes' },
                      { id: 'inside', label: 'En sede' },
                      { id: 'not_arrived', label: 'Sin llegar' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setVolFilter(f.id)}
                      className={`min-h-8 rounded px-2.5 text-[11px] font-bold transition cursor-pointer ${
                        volFilter === f.id
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {supervisedVolunteers.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                  No hay voluntarios que coincidan con este filtro.
                </div>
              ) : (
                supervisedVolunteers.map(({ profile: p, tasks, doneSet, done, total, pct: pPct }) => {
                  const isOpen = openVolIds.includes(p.id);
                  const st = PRESENCE_INFO[p.presence_status];
                  return (
                    <div key={p.id} className="bg-[var(--bg-surface)]">
                      <button
                        type="button"
                        onClick={() => toggleVolOpen(p.id)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-3 text-left transition hover:bg-[var(--bg-elevated)] sm:px-4 cursor-pointer"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--accent-live)]" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                          )}
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: st.colorVar }}
                            title={st.label}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="truncate text-xs font-extrabold text-[var(--text-primary)] sm:text-sm">
                                {p.full_name}
                              </span>
                              <span className="font-mono-num rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--text-primary)]">
                                {p.zone_id || 'Z0'} · {p.shift}
                              </span>
                              {p.is_captain && (
                                <span className="font-mono-num rounded bg-[var(--accent-warn)]/20 px-1.5 py-0.5 text-[10px] font-black text-[var(--accent-warn)]">
                                  ★ CAP
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                              {st.shortLabel}
                              {p.lunch_batch ? ` · ${p.lunch_batch}` : ''}
                              {p.diet_note ? ` · ${p.diet_note}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center">
                          <div className="w-14 sm:w-20">
                            <div className="flex justify-between font-mono-num text-[10px] font-bold">
                              <span className="text-[var(--text-muted)]">
                                {done}/{total}
                              </span>
                              <span
                                className={
                                  pPct === 100
                                    ? 'text-[var(--status-ok)]'
                                    : 'text-[var(--text-primary)]'
                                }
                              >
                                {pPct}%
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                              <div
                                className="h-full bg-[var(--status-ok)] transition-all"
                                style={{ width: `${pPct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
                          {p.lunch_relief_note && (
                            <p className="mb-2 text-[11px] text-[var(--text-secondary)]">
                              <strong>Asignación / Relevo:</strong> {p.lunch_relief_note}
                            </p>
                          )}
                          {tasks.length === 0 ? (
                            <p className="text-xs text-[var(--text-muted)]">
                              Sin tareas asignadas a su área.
                            </p>
                          ) : (
                            <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                              {tasks.map((t) => {
                                const doneTask = doneSet.has(t.id);
                                const key = `${p.id}:${t.id}`;
                                return (
                                  <button
                                    key={t.id}
                                    type="button"
                                    disabled={!isAdmin && p.id !== me.id ? true : togglingKey === key}
                                    onClick={() => void toggleTaskForUser(p.id, t.id)}
                                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-xs transition ${
                                      isAdmin || p.id === me.id
                                        ? 'hover:bg-[var(--bg-elevated)] cursor-pointer'
                                        : 'cursor-default'
                                    } ${doneTask ? 'opacity-75' : ''}`}
                                  >
                                    {doneTask ? (
                                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-ok)]" />
                                    ) : (
                                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                                    )}
                                    <div>
                                      <div
                                        className={`font-bold ${
                                          doneTask
                                            ? 'text-[var(--text-secondary)] line-through'
                                            : 'text-[var(--text-primary)]'
                                        }`}
                                      >
                                        {t.title}
                                      </div>
                                      {t.description && (
                                        <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                          {t.description}
                                        </div>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>

      {/* MODAL EXPLORAR OTROS ROLES Y ÁREAS (Z0–Z8) */}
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
                  Explorar Roles y Áreas (Z0–Z8)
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
                          {p.is_captain ? ' ★' : ''}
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
