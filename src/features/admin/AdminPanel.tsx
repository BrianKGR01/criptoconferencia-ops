'use client';

import {
  AlertTriangle,
  ArrowRightLeft,
  Car,
  Check,
  CheckCircle2,
  KeyRound,
  MailPlus,
  Pencil,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Sliders,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Utensils,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { AdminContentEditor } from '@/features/admin/AdminContentEditor';
import { useOps } from '@/features/ops/OpsProvider';
import { PRESENCE_INFO, PRESENCE_STATUSES } from '@/lib/presence/rules';
import { formatRelativeTime } from '@/lib/time/bolivia';
import type {
  AppSettings,
  PresenceStatus,
  Profile,
  ReassignmentItem,
  ShiftType,
  UserRole,
} from '@/lib/types/ops';

type AdminSubTab = 'operativo' | 'contenido' | 'whitelist' | 'config';

interface WhitelistEntry {
  email: string;
  full_name: string;
  assigned_role: UserRole;
  assigned_zone_id: string | null;
  shift: ShiftType;
  is_captain: boolean;
  is_ticketeg_trained: boolean;
  has_car: boolean;
  attends_friday: boolean;
  arrives_early: boolean;
  diet_note: string;
  lunch_batch: string;
  lunch_relief_note: string;
  active: boolean;
}

export function AdminPanel() {
  const {
    me,
    zones,
    profiles,
    alerts,
    reassignments,
    taskTemplates,
    taskCompletions,
    settings,
    setProfiles,
    setReassignments,
    setSettings,
    refreshAll,
  } = useOps();

  const [subTab, setSubTab] = useState<AdminSubTab>('operativo');
  const [zoneFilter, setZoneFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetZone, setTargetZone] = useState<string>('Z1');
  const [targetShift, setTargetShift] = useState<string>('');
  const [reassignNote, setReassignNote] = useState('');
  const [reassignBusy, setReassignBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [overrideUserId, setOverrideUserId] = useState<string | null>(null);
  const [overrideStatus, setOverrideStatus] = useState<PresenceStatus>('en_puesto');
  const [overrideReason, setOverrideReason] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Whitelist state
  const [whitelist, setWhitelist] = useState<WhitelistEntry[]>([]);
  const [wlLoading, setWlLoading] = useState(false);
  const [wlError, setWlError] = useState<string | null>(null);
  const [wlEmail, setWlEmail] = useState('');
  const [wlName, setWlName] = useState('');
  const [wlRole, setWlRole] = useState<UserRole>('voluntario');
  const [wlZone, setWlZone] = useState<string>('Z1');
  const [wlShift, setWlShift] = useState<ShiftType>('Jornada');
  const [wlCaptain, setWlCaptain] = useState(false);
  const [wlTicketeg, setWlTicketeg] = useState(false);
  const [wlCar, setWlCar] = useState(false);
  const [wlDiet, setWlDiet] = useState('');
  const [wlLunchBatch, setWlLunchBatch] = useState('');
  const [wlRelief, setWlRelief] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkZone, setBulkZone] = useState<string>('');
  const [wlSaving, setWlSaving] = useState(false);

  // Settings form state
  const [cfgKevin, setCfgKevin] = useState(settings.contact_kevin_phone);
  const [cfgRobson, setCfgRobson] = useState(settings.contact_robson_phone);
  const [cfgRestaurant, setCfgRestaurant] = useState(settings.restaurant_name);
  const [cfgMaps, setCfgMaps] = useState(settings.restaurant_maps_url);
  const [cfgSecurity, setCfgSecurity] = useState(settings.security_note);
  const [cfgSaving, setCfgSaving] = useState(false);

  const loadWhitelist = useCallback(async () => {
    setWlLoading(true);
    setWlError(null);
    try {
      const res = await fetch('/api/admin/whitelist');
      const data = await res.json();
      if (!res.ok) {
        setWlError(data.error || 'No se pudo cargar la whitelist.');
        return;
      }
      setWhitelist((data.entries ?? []) as WhitelistEntry[]);
    } catch {
      setWlError('Error de conexión al cargar whitelist.');
    } finally {
      setWlLoading(false);
    }
  }, []);

  const kpis = useMemo(() => {
    const total = profiles.length;
    const inside = profiles.filter(
      (p) => p.presence_status === 'en_puesto' || p.presence_status === 'en_movimiento'
    ).length;
    const arrived = profiles.filter((p) => Boolean(p.checked_in_at) || p.presence_status !== 'sin_llegar').length;
    const lunch = profiles.filter((p) => p.presence_status === 'en_almuerzo').length;
    const outside = profiles.filter((p) => p.presence_status === 'fuera_otro');
    const openAlerts = alerts.filter((a) => a.status !== 'resuelta').length;
    return { total, inside, arrived, lunch, outside, openAlerts };
  }, [profiles, alerts]);

  const zoneProgress = useMemo(() => {
    return zones.map((z) => {
      const zStaff = profiles.filter((p) => p.zone_id === z.id);
      const zTasks = taskTemplates.filter((t) => t.zone_id === z.id);
      const totalPossible = zStaff.length * zTasks.length;
      const done =
        totalPossible > 0
          ? taskCompletions.filter(
              (c) =>
                zStaff.some((p) => p.id === c.user_id) &&
                zTasks.some((t) => t.id === c.task_template_id)
            ).length
          : 0;
      const pct = totalPossible > 0 ? Math.round((done / totalPossible) * 100) : 0;
      return { zone: z, staffCount: zStaff.length, pct, done, totalPossible };
    });
  }, [zones, profiles, taskTemplates, taskCompletions]);

  const filteredProfiles = useMemo(
    () =>
      profiles.filter((p) => {
        if (zoneFilter === 'ALL') return true;
        if (zoneFilter === 'OUT')
          return p.presence_status === 'en_almuerzo' || p.presence_status === 'fuera_otro';
        if (zoneFilter === 'NONE') return !p.zone_id;
        return p.zone_id === zoneFilter;
      }),
    [profiles, zoneFilter]
  );

  if (me.role !== 'admin') {
    return (
      <StateView
        status="error"
        errorMessage="Acceso restringido: solo administradores pueden operar este panel."
      />
    );
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function executeBulkReassign() {
    if (selectedIds.length === 0) return;
    setReassignBusy(true);
    setFeedback(null);
    try {
      const payload: Record<string, unknown> = {
        userIds: selectedIds,
        toZoneId: targetZone,
        note: reassignNote.trim(),
      };
      if (targetShift) payload.toShift = targetShift;

      const res = await fetch('/api/reassignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo reasignar.' });
        return;
      }
      if (Array.isArray(data.reassignments)) {
        setReassignments((prev) => [...(data.reassignments as ReassignmentItem[]), ...prev]);
      }
      setProfiles((prev) =>
        prev.map((p) =>
          selectedIds.includes(p.id)
            ? { ...p, zone_id: targetZone, shift: (targetShift as ShiftType) || p.shift }
            : p
        )
      );
      setFeedback({
        kind: 'ok',
        text: `${selectedIds.length} voluntario(s) reasignado(s) a ${targetZone}. Se envió notificación.`,
      });
      setSelectedIds([]);
      setReassignNote('');
    } catch {
      setFeedback({ kind: 'err', text: 'Error de red al reasignar.' });
    } finally {
      setReassignBusy(false);
    }
  }

  async function savePresenceOverride(userId: string) {
    setBusyActionId(userId);
    setFeedback(null);
    try {
      const res = await fetch('/api/presence', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: userId,
          status: overrideStatus,
          reason: overrideReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo cambiar el estado.' });
        return;
      }
      if (data.profile) {
        const updated = data.profile as Profile;
        setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      setOverrideUserId(null);
      setOverrideReason('');
      setFeedback({ kind: 'ok', text: 'Estado de presencia actualizado manualmente.' });
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleResetPin(userId: string, label: string) {
    setBusyActionId(userId);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/reset-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo resetear el PIN.' });
        return;
      }
      setFeedback({
        kind: 'ok',
        text: `PIN de ${label} reseteado. En su próximo acceso creará uno nuevo.`,
      });
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleSaveWhitelistOne(e: React.FormEvent) {
    e.preventDefault();
    setWlSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/whitelist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: wlEmail.trim().toLowerCase(),
          fullName: wlName.trim(),
          assignedRole: wlRole,
          assignedZoneId: wlZone || null,
          shift: wlShift,
          isCaptain: wlCaptain,
          isTicketegTrained: wlTicketeg,
          hasCar: wlCar,
          dietNote: wlDiet.trim(),
          lunchBatch: wlLunchBatch,
          lunchReliefNote: wlRelief.trim(),
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo guardar en whitelist.' });
        return;
      }
      setWlEmail('');
      setWlName('');
      setWlDiet('');
      setWlRelief('');
      setWlCaptain(false);
      setWlTicketeg(false);
      setWlCar(false);
      setFeedback({ kind: 'ok', text: `Autorizado: ${data.entry?.email}` });
      await loadWhitelist();
      await refreshAll();
    } finally {
      setWlSaving(false);
    }
  }

  async function handleBulkImport() {
    if (!bulkText.trim()) return;
    setWlSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/whitelist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bulkText,
          defaultZoneId: bulkZone || null,
          defaultRole: 'voluntario',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo importar correos.' });
        return;
      }
      setBulkText('');
      setFeedback({ kind: 'ok', text: `${data.count} correo(s) cargados en la whitelist.` });
      await loadWhitelist();
    } finally {
      setWlSaving(false);
    }
  }

  async function handleDeactivateEmail(email: string) {
    setWlSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/whitelist?email=${encodeURIComponent(email)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo desactivar.' });
        return;
      }
      setFeedback({ kind: 'ok', text: `Correo desactivado: ${email}` });
      await loadWhitelist();
    } finally {
      setWlSaving(false);
    }
  }

  async function toggleSetting(patch: Partial<AppSettings>) {
    setCfgSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: 'err', text: data.error || 'No se pudo guardar la configuración.' });
        return;
      }
      if (data.settings) setSettings(data.settings as AppSettings);
      setFeedback({ kind: 'ok', text: 'Configuración operativa actualizada en tiempo real.' });
    } finally {
      setCfgSaving(false);
    }
  }

  async function saveContactsAndVenue(e: React.FormEvent) {
    e.preventDefault();
    await toggleSetting({
      contact_kevin_phone: cfgKevin.trim(),
      contact_robson_phone: cfgRobson.trim(),
      restaurant_name: cfgRestaurant.trim(),
      restaurant_maps_url: cfgMaps.trim(),
      security_note: cfgSecurity.trim(),
    });
  }

  return (
    <div className="space-y-5">
      {/* Header Admin + 4 Sub-tabs grandes incluyendo EDITAR CONTENIDO */}
      <section className="brutal-box overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] p-3 sm:gap-3 sm:p-4">
          <div className="min-w-0">
            <div className="font-mono-num flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--accent-warn)] sm:text-[11px]">
              <Shield className="h-3.5 w-3.5 shrink-0" />
              CENTRO DE CONTROL · ADMIN
            </div>
            <h1 className="font-display mt-0.5 text-lg font-extrabold uppercase text-[var(--text-primary)] sm:text-xl">
              Panel Operativo de Coordinación
            </h1>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setSubTab('contenido')}
              className="brutal-btn inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 bg-[var(--accent-warn)] px-3 text-[11px] font-black uppercase text-[var(--accent-warn-fg)] sm:min-h-10 sm:flex-initial sm:px-4 sm:text-xs cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" />
              Editar Contenido
            </button>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="brutal-btn inline-flex min-h-9 items-center justify-center gap-1.5 bg-[var(--bg-surface)] px-3 text-[11px] font-extrabold uppercase text-[var(--text-primary)] sm:min-h-10 sm:text-xs cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              Sincronizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg-canvas)] p-2 sm:grid-cols-4 sm:gap-2">
          {[
            { id: 'operativo' as const, label: 'Equipo y Turnos', icon: Users },
            { id: 'contenido' as const, label: 'Editar Contenido', icon: Pencil },
            { id: 'whitelist' as const, label: 'Whitelist Correos', icon: MailPlus },
            { id: 'config' as const, label: 'Configuración', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSubTab(t.id);
                  if (t.id === 'whitelist') void loadWhitelist();
                }}
                className={`brutal-btn flex min-h-10 items-center justify-center gap-1.5 px-2 text-xs font-extrabold uppercase cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`border-2 px-4 py-2.5 text-xs font-extrabold ${
            feedback.kind === 'ok'
              ? 'border-[var(--status-ok)] bg-[var(--bg-surface)] text-[var(--status-ok)]'
              : 'border-[var(--status-danger)] bg-[var(--bg-surface)] text-[var(--status-danger)]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* SUB-TAB 2: EDITAR CONTENIDO + FOTOS SUPABASE STORAGE */}
      {subTab === 'contenido' && <AdminContentEditor onFeedback={setFeedback} />}

      {/* SUB-TAB 1: EQUIPO Y TURNOS EN VIVO */}
      {subTab === 'operativo' && (
        <div className="space-y-5">
          {/* KPIs en tira estructural (4 columnas) */}
          <div className="brutal-box grid grid-cols-2 divide-x-2 divide-y-2 divide-[var(--border-ink)] overflow-hidden sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4">
              <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                Check-in Staff
              </div>
              <div className="font-mono-num mt-1 text-2xl font-black text-[var(--text-primary)]">
                {kpis.arrived}/{kpis.total}
              </div>
              <div className="text-xs font-bold text-[var(--status-ok)]">{kpis.inside} dentro ahora</div>
            </div>
            <div className="p-4">
              <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                En almuerzo (Fuera)
              </div>
              <div className="font-mono-num mt-1 text-2xl font-black text-[var(--status-out)]">
                {kpis.lunch}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">Restaurante aliado</div>
            </div>
            <div className="p-4">
              <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                Fuera (Otro motivo)
              </div>
              <div className="font-mono-num mt-1 text-2xl font-black text-[var(--status-danger)]">
                {kpis.outside.length}
              </div>
              <div className="truncate text-xs text-[var(--text-secondary)]">
                {kpis.outside[0]?.presence_reason || 'Ninguno fuera'}
              </div>
            </div>
            <div className="p-4">
              <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                Alertas abiertas
              </div>
              <div className="font-mono-num mt-1 text-2xl font-black text-[var(--accent-warn)]">
                {kpis.openAlerts}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">Tiempo real</div>
            </div>
          </div>

          {kpis.outside.length > 0 && (
            <div className="brutal-box border-[var(--status-danger)] bg-[var(--bg-elevated)] p-3.5 text-xs">
              <div className="font-mono-num font-black uppercase text-[var(--status-danger)]">
                <AlertTriangle className="mr-1 inline h-4 w-4" />
                Voluntarios fuera de Fexpocruz ahora:
              </div>
              <ul className="mt-1.5 space-y-1 text-[var(--text-primary)]">
                {kpis.outside.map((p) => (
                  <li key={p.id}>
                    <strong>@{p.nickname || p.full_name}</strong> ({p.zone_id || 'Sin área'}):{' '}
                    {p.presence_reason || 'Sin motivo'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Cumplimiento por Área (Z0–Z8) */}
          <div className="brutal-box p-4">
            <div className="mb-3 font-mono-num text-xs font-black uppercase tracking-wider text-[var(--text-secondary)]">
              Cumplimiento de Tareas por Área (Z0–Z8) · Toca para filtrar
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
              {zoneProgress.map(({ zone, staffCount, pct }) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setZoneFilter(zoneFilter === zone.id ? 'ALL' : zone.id)}
                  className={`brutal-btn p-2.5 text-left cursor-pointer ${
                    zoneFilter === zone.id
                      ? 'bg-[var(--bg-elevated)]'
                      : 'bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="brutal-stamp px-1.5 py-0.5 text-[10px] font-black text-[#090F24]"
                      style={{ backgroundColor: zone.color_hex }}
                    >
                      {zone.id}
                    </span>
                    <span className="font-mono-num text-xs font-black text-[var(--text-primary)]">
                      {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 truncate text-[11px] font-bold text-[var(--text-primary)]">
                    {staffCount} pers.
                  </div>
                  <div className="mt-1.5 h-2 w-full border border-[var(--border-ink)] bg-[var(--bg-surface)]">
                    <div
                      className="h-full"
                      style={{ width: `${pct}%`, backgroundColor: zone.color_hex }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Barra de Reasignación Masiva */}
          <div className="brutal-box border-[var(--accent-primary)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono-num text-xs font-black uppercase text-[var(--text-primary)]">
                <ArrowRightLeft className="h-4 w-4 text-[var(--accent-live)]" />
                Reasignación Masiva de Puestos / Turnos
              </div>
              <span className="brutal-stamp bg-[var(--accent-primary)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--accent-primary-fg)]">
                {selectedIds.length} SELECCIONADO(S)
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={targetZone}
                onChange={(e) => setTargetZone(e.target.value)}
                aria-label="Área destino"
                className="min-h-11 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)]"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    Mover a {z.id} · {z.name}
                  </option>
                ))}
              </select>

              <select
                value={targetShift}
                onChange={(e) => setTargetShift(e.target.value)}
                aria-label="Turno destino"
                className="min-h-11 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)]"
              >
                <option value="">Mantener turno actual</option>
                <option value="AM">Turno AM</option>
                <option value="PM">Turno PM</option>
                <option value="Jornada">Jornada completa</option>
                <option value="Pico">Pico 08:00–10:15</option>
              </select>

              <input
                type="text"
                value={reassignNote}
                onChange={(e) => setReassignNote(e.target.value)}
                placeholder="Nota breve (ej. Rebalanceo 10:15)"
                className="min-h-11 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />

              <button
                type="button"
                disabled={selectedIds.length === 0 || reassignBusy}
                onClick={() => void executeBulkReassign()}
                className="brutal-btn min-h-11 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] disabled:opacity-40 cursor-pointer"
              >
                {reassignBusy ? 'Moviendo...' : `Reasignar (${selectedIds.length})`}
              </button>
            </div>
          </div>

          {/* Lista tabular de voluntarios */}
          <div className="brutal-box overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                Equipo Activo ({filteredProfiles.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: 'Todos' },
                  { id: 'OUT', label: 'Fuera / Almuerzo' },
                  { id: 'NONE', label: 'Sin área' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setZoneFilter(f.id)}
                    className={`brutal-btn min-h-8 px-2.5 text-[11px] font-extrabold uppercase cursor-pointer ${
                      zoneFilter === f.id
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y-2 divide-[var(--border-subtle)]">
              {filteredProfiles.map((p) => {
                const checked = selectedIds.includes(p.id);
                const info = PRESENCE_INFO[p.presence_status];
                const isEditingPresence = overrideUserId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`p-3.5 ${checked ? 'bg-[var(--bg-elevated)]' : 'bg-[var(--bg-surface)]'}`}
                  >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <label className="flex min-w-0 items-start gap-2.5 sm:items-center sm:gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(p.id)}
                          className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent-primary)] sm:mt-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-extrabold text-[var(--text-primary)]">
                              @{p.nickname || p.full_name}
                            </span>
                            <span className="brutal-stamp bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
                              {p.zone_id || 'SIN ÁREA'} · {p.shift}
                            </span>
                            <span className="brutal-stamp bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[var(--accent-live)]">
                              {p.role}
                            </span>
                            {p.is_ticketeg_trained && (
                              <span className="brutal-stamp bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--accent-primary-fg)]">
                                TICKETEG
                              </span>
                            )}
                            {p.has_car && (
                              <span className="brutal-stamp inline-flex items-center gap-0.5 bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-bold">
                                <Car className="h-3 w-3" /> AUTO
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <span className="inline-flex items-center gap-1.5 font-bold">
                              <span
                                className="inline-block h-2.5 w-2.5 border border-[#090F24]"
                                style={{ backgroundColor: info.colorVar }}
                              />
                              {info.label}
                            </span>
                            {p.presence_reason && (
                              <span className="font-bold text-[var(--status-danger)]">
                                ({p.presence_reason})
                              </span>
                            )}
                            {p.lunch_batch && (
                              <span className="inline-flex items-center gap-0.5">
                                <Utensils className="h-3 w-3" /> {p.lunch_batch}
                              </span>
                            )}
                            {p.diet_note && <span>Dieta: {p.diet_note}</span>}
                          </div>
                        </div>
                      </label>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOverrideUserId(isEditingPresence ? null : p.id);
                            setOverrideStatus(p.presence_status);
                            setOverrideReason(p.presence_reason || '');
                          }}
                          className="brutal-btn min-h-9 bg-[var(--bg-elevated)] px-3 text-[11px] font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                        >
                          Estado
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() => void handleResetPin(p.id, `@${p.nickname || p.full_name}`)}
                          className="brutal-btn inline-flex min-h-9 items-center gap-1 bg-[var(--bg-elevated)] px-3 text-[11px] font-extrabold uppercase text-[var(--text-primary)] hover:bg-[var(--accent-warn)] hover:text-[var(--accent-warn-fg)] cursor-pointer"
                        >
                          <KeyRound className="h-3 w-3" />
                          Reset PIN
                        </button>
                      </div>
                    </div>

                    {isEditingPresence && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-[var(--border-subtle)] pt-3">
                        <select
                          value={overrideStatus}
                          onChange={(e) => setOverrideStatus(e.target.value as PresenceStatus)}
                          aria-label="Nuevo estado manual"
                          className="min-h-9 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                        >
                          {PRESENCE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {PRESENCE_INFO[st].label}
                            </option>
                          ))}
                        </select>
                        {overrideStatus === 'fuera_otro' && (
                          <input
                            type="text"
                            value={overrideReason}
                            onChange={(e) => setOverrideReason(e.target.value)}
                            placeholder="Motivo de salida"
                            className="min-h-9 flex-1 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
                          />
                        )}
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() => void savePresenceOverride(p.id)}
                          className="brutal-btn min-h-9 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {reassignments.length > 0 && (
            <div className="brutal-box p-4">
              <div className="mb-2 font-mono-num text-xs font-black uppercase text-[var(--text-secondary)]">
                Últimas Reasignaciones (Confirmación de lectura)
              </div>
              <div className="divide-y divide-[var(--border-subtle)] text-xs">
                {reassignments.slice(0, 10).map((r) => {
                  const target = profiles.find((p) => p.id === r.user_id);
                  return (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div>
                        <strong className="text-[var(--text-primary)]">
                          @{target?.nickname || target?.full_name || 'Voluntario'}
                        </strong>{' '}
                        <span className="text-[var(--text-secondary)]">
                          {r.from_zone_id || '—'} → <strong>{r.to_zone_id}</strong> ({r.to_shift})
                        </span>
                        {r.note && <span className="ml-1.5 text-[var(--text-muted)]">· {r.note}</span>}
                      </div>
                      <span
                        className={`brutal-stamp inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          r.confirmed_at
                            ? 'bg-[var(--status-ok)] text-[#090F24]'
                            : 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                        }`}
                      >
                        {r.confirmed_at ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Confirmado
                          </>
                        ) : (
                          `Pendiente · ${formatRelativeTime(r.created_at)}`
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: WHITELIST */}
      {subTab === 'whitelist' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <form onSubmit={handleSaveWhitelistOne} className="brutal-box space-y-3 p-4">
              <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                <UserPlus className="h-4 w-4 text-[var(--accent-live)]" />
                Autorizar / Editar Voluntario
              </div>

              <input
                type="email"
                required
                value={wlEmail}
                onChange={(e) => setWlEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="min-h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={wlName}
                onChange={(e) => setWlName(e.target.value)}
                placeholder="Nombre completo"
                className="min-h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={wlRole}
                  onChange={(e) => setWlRole(e.target.value as UserRole)}
                  aria-label="Rol"
                  className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value="voluntario">Voluntario</option>
                  <option value="capitan">Capitán</option>
                  <option value="marketing">Marketing (Z6)</option>
                  <option value="admin">Admin</option>
                </select>

                <select
                  value={wlZone}
                  onChange={(e) => setWlZone(e.target.value)}
                  aria-label="Área"
                  className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value="">Sin área</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.id}
                    </option>
                  ))}
                </select>

                <select
                  value={wlShift}
                  onChange={(e) => setWlShift(e.target.value as ShiftType)}
                  aria-label="Turno"
                  className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value="Jornada">Jornada</option>
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                  <option value="Pico">Pico</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={wlLunchBatch}
                  onChange={(e) => setWlLunchBatch(e.target.value)}
                  aria-label="Tanda almuerzo"
                  className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value="">Tanda almuerzo</option>
                  <option value="Tanda 1 (12:00)">Tanda 1 (12:00)</option>
                  <option value="Tanda 2 (12:40)">Tanda 2 (12:40)</option>
                  <option value="Tanda 3 (13:20)">Tanda 3 (13:20)</option>
                </select>
                <input
                  type="text"
                  value={wlDiet}
                  onChange={(e) => setWlDiet(e.target.value)}
                  placeholder="Dieta (ej. Sin lácteos)"
                  className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </div>

              <input
                type="text"
                value={wlRelief}
                onChange={(e) => setWlRelief(e.target.value)}
                placeholder="Relevo almuerzo (ej. Z8)"
                className="min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />

              <div className="flex flex-wrap gap-3 text-xs font-bold text-[var(--text-primary)]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={wlCaptain} onChange={(e) => setWlCaptain(e.target.checked)} />
                  Capitán
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={wlTicketeg} onChange={(e) => setWlTicketeg(e.target.checked)} />
                  Ticketeg
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={wlCar} onChange={(e) => setWlCar(e.target.checked)} />
                  Auto propio
                </label>
              </div>

              <button
                type="submit"
                disabled={wlSaving}
                className="brutal-btn inline-flex min-h-11 w-full items-center justify-center gap-2 bg-[var(--accent-primary)] px-5 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {wlSaving ? 'Guardando...' : 'Guardar en Whitelist'}
              </button>
            </form>

            <div className="brutal-box space-y-2.5 p-4">
              <div className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                Carga Masiva (pegar correos)
              </div>
              <textarea
                rows={3}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'voluntario1@gmail.com\nvoluntario2@gmail.com'}
                className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkZone}
                  onChange={(e) => setBulkZone(e.target.value)}
                  aria-label="Área por defecto"
                  className="min-h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value="">Sin área</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      Asignar a {z.id}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={wlSaving || !bulkText.trim()}
                  onClick={() => void handleBulkImport()}
                  className="brutal-btn min-h-10 bg-[var(--accent-warn)] px-4 text-xs font-extrabold uppercase text-[var(--accent-warn-fg)] disabled:opacity-40 cursor-pointer"
                >
                  Importar lista
                </button>
              </div>
            </div>
          </div>

          <div className="brutal-box overflow-hidden lg:col-span-7">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                Correos Registrados ({whitelist.length})
              </div>
              <button
                type="button"
                onClick={() => void loadWhitelist()}
                className="font-mono-num text-xs font-extrabold uppercase text-[var(--accent-live)] underline cursor-pointer"
              >
                Recargar
              </button>
            </div>
            <div className="p-3">
              <StateView
                status={wlLoading ? 'loading' : wlError ? 'error' : whitelist.length === 0 ? 'empty' : 'ready'}
                errorMessage={wlError ?? undefined}
                onRetry={() => void loadWhitelist()}
                emptyTitle="Sin correos en whitelist"
                emptyDescription="Agrega los correos de tus voluntarios a la izquierda."
              >
                <div className="divide-y-2 divide-[var(--border-subtle)]">
                  {whitelist.map((entry) => (
                    <div
                      key={entry.email}
                      className={`flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs ${
                        entry.active ? '' : 'opacity-50'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {entry.email}{' '}
                          {!entry.active && (
                            <span className="text-[var(--status-danger)]">(Inactivo)</span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {entry.full_name || 'Sin nombre'} ·{' '}
                          <strong className="uppercase">{entry.assigned_role}</strong> ·{' '}
                          {entry.assigned_zone_id || 'Sin área'} · {entry.shift}
                          {entry.is_ticketeg_trained ? ' · Ticketeg' : ''}
                          {entry.diet_note ? ` · Dieta: ${entry.diet_note}` : ''}
                        </div>
                      </div>
                      {entry.active && entry.email !== me.email && (
                        <button
                          type="button"
                          disabled={wlSaving}
                          onClick={() => void handleDeactivateEmail(entry.email)}
                          aria-label={`Desactivar ${entry.email}`}
                          className="brutal-btn inline-flex min-h-8 items-center gap-1 bg-[var(--bg-elevated)] px-2.5 text-[11px] font-extrabold uppercase text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Desactivar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </StateView>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CONFIGURACIÓN */}
      {subTab === 'config' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="brutal-box space-y-3 p-4 lg:col-span-6">
            <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
              <Sliders className="h-4 w-4 text-[var(--accent-live)]" />
              Interruptores en Vivo (Feature Flags)
            </div>

            <div className="flex items-center justify-between gap-3 border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div>
                <div className="text-xs font-extrabold uppercase text-[var(--text-primary)]">
                  Permitir a Capitanes reasignar en su área
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Por defecto apagado (solo Admin reasigna).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.captains_can_reassign}
                disabled={cfgSaving}
                onClick={() =>
                  void toggleSetting({ captains_can_reassign: !settings.captains_can_reassign })
                }
                className={`brutal-btn min-h-10 min-w-22 shrink-0 px-3 text-xs font-black uppercase cursor-pointer ${
                  settings.captains_can_reassign
                    ? 'bg-[var(--status-ok)] text-[#090F24]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {settings.captains_can_reassign ? 'ACTIVO' : 'APAGADO'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div>
                <div className="text-xs font-extrabold uppercase text-[var(--text-primary)]">
                  Buzón de sugerencias en Redes / Dinámicas
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Habilita o pausa el formulario de ideas de los voluntarios.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.suggestions_enabled}
                disabled={cfgSaving}
                onClick={() =>
                  void toggleSetting({ suggestions_enabled: !settings.suggestions_enabled })
                }
                className={`brutal-btn min-h-10 min-w-22 shrink-0 px-3 text-xs font-black uppercase cursor-pointer ${
                  settings.suggestions_enabled
                    ? 'bg-[var(--status-ok)] text-[#090F24]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {settings.suggestions_enabled ? 'ACTIVO' : 'PAUSADO'}
              </button>
            </div>
          </div>

          <form onSubmit={saveContactsAndVenue} className="brutal-box space-y-3 p-4 lg:col-span-6">
            <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
              <UserCheck className="h-4 w-4 text-[var(--accent-warn)]" />
              Teléfonos de Coordinación y Restaurante Aliado
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-xs font-bold text-[var(--text-secondary)]">
                WhatsApp / Teléfono Kevin
                <input
                  type="text"
                  value={cfgKevin}
                  onChange={(e) => setCfgKevin(e.target.value)}
                  placeholder="+591 7XXXXXXX"
                  className="mt-1 min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
              <label className="text-xs font-bold text-[var(--text-secondary)]">
                WhatsApp / Teléfono Robson
                <input
                  type="text"
                  value={cfgRobson}
                  onChange={(e) => setCfgRobson(e.target.value)}
                  placeholder="+591 7XXXXXXX"
                  className="mt-1 min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-xs font-bold text-[var(--text-secondary)]">
                Restaurante Aliado (Afuera)
                <input
                  type="text"
                  value={cfgRestaurant}
                  onChange={(e) => setCfgRestaurant(e.target.value)}
                  className="mt-1 min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
              <label className="text-xs font-bold text-[var(--text-secondary)]">
                Link Google Maps Restaurante
                <input
                  type="text"
                  value={cfgMaps}
                  onChange={(e) => setCfgMaps(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="mt-1 min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-[var(--text-secondary)]">
              Nota rápida de Seguridad (2 guardias)
              <input
                type="text"
                value={cfgSecurity}
                onChange={(e) => setCfgSecurity(e.target.value)}
                className="mt-1 min-h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
            </label>

            <button
              type="submit"
              disabled={cfgSaving}
              className="brutal-btn inline-flex min-h-11 items-center gap-2 bg-[var(--accent-primary)] px-5 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {cfgSaving ? 'Guardando...' : 'Guardar configuración'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
