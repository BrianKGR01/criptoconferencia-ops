'use client';

import {
  AlertTriangle,
  ArrowRightLeft,
  Car,
  Check,
  CheckCircle2,
  KeyRound,
  MailPlus,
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

type AdminSubTab = 'operativo' | 'whitelist' | 'config';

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
            ? {
                ...p,
                zone_id: targetZone,
                shift: (targetShift as ShiftType) || p.shift,
              }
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
    <div className="space-y-4">
      {/* Header Admin */}
      <div className="surface-card overflow-hidden">
        <div className="summit-bar" />
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <div className="font-mono-num flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-warn)]">
              <Shield className="h-3.5 w-3.5" />
              CENTRO DE CONTROL · ADMINISTRACIÓN
            </div>
            <h2 className="font-display mt-0.5 text-lg font-bold text-[var(--text-primary)]">
              Panel Operativo de Coordinación
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sincronizar
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5">
          {[
            { id: 'operativo' as const, label: 'Equipo y Turnos', icon: Users },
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
                className={`flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-[var(--radius-md)] border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.kind === 'ok'
              ? 'border-[var(--status-ok)] bg-[var(--bg-surface)] text-[var(--status-ok)]'
              : 'border-[var(--status-danger)] bg-[var(--bg-surface)] text-[var(--status-danger)]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* SUB-TAB 1: OPERATIVO LIVE + REASIGNACIÓN MASIVA */}
      {subTab === 'operativo' && (
        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Staff / Check-in</div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-[var(--text-primary)]">
                {kpis.arrived}/{kpis.total}
              </div>
              <div className="text-[11px] text-[var(--status-ok)]">{kpis.inside} dentro ahora</div>
            </div>
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-muted)]">En almuerzo (Fuera)</div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-[var(--status-out)]">
                {kpis.lunch}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">Restaurante aliado</div>
            </div>
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Fuera (Otro motivo)</div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-[var(--status-danger)]">
                {kpis.outside.length}
              </div>
              <div className="truncate text-[11px] text-[var(--text-secondary)]">
                {kpis.outside[0]?.presence_reason || 'Ninguno fuera'}
              </div>
            </div>
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Alertas abiertas</div>
              <div className="font-mono-num mt-0.5 text-xl font-bold text-[var(--accent-warn)]">
                {kpis.openAlerts}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">En vivo</div>
            </div>
          </div>

          {/* Alerta visual si hay alguien fuera_otro */}
          {kpis.outside.length > 0 && (
            <div className="rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-surface)] p-3 text-xs">
              <div className="font-bold text-[var(--status-danger)]">
                <AlertTriangle className="mr-1 inline h-4 w-4" />
                Voluntarios marcados &quot;Fuera de Fexpocruz (Otro)&quot;:
              </div>
              <ul className="mt-1.5 space-y-1 text-[var(--text-primary)]">
                {kpis.outside.map((p) => (
                  <li key={p.id}>
                    <strong>@{p.nickname || p.full_name}</strong> ({p.zone_id || 'Sin célula'}):{' '}
                    {p.presence_reason || 'Sin motivo'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Avance Checklist por Célula */}
          <div className="surface-card p-4">
            <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Cumplimiento de Tareas por Célula (Z1–Z8)
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {zoneProgress.map(({ zone, staffCount, pct }) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setZoneFilter(zoneFilter === zone.id ? 'ALL' : zone.id)}
                  className={`rounded-[var(--radius-sm)] border p-2.5 text-left transition cursor-pointer ${
                    zoneFilter === zone.id
                      ? 'border-[var(--accent-live)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand-midnight)]"
                      style={{ backgroundColor: zone.color_hex }}
                    >
                      {zone.id}
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-[var(--text-primary)]">
                      {pct}%
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[11px] font-semibold text-[var(--text-primary)]">
                    {staffCount} pers.
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: zone.color_hex }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Barra de Reasignación Masiva (1 o N voluntarios) */}
          <div className="surface-card border-[var(--accent-primary)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <ArrowRightLeft className="h-4 w-4 text-[var(--accent-live)]" />
                Reasignación Masiva de Puestos / Turnos
              </div>
              <span className="font-mono-num rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-live)]">
                {selectedIds.length} seleccionado(s)
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={targetZone}
                onChange={(e) => setTargetZone(e.target.value)}
                aria-label="Célula destino"
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)]"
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
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)]"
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
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />

              <button
                type="button"
                disabled={selectedIds.length === 0 || reassignBusy}
                onClick={() => void executeBulkReassign()}
                className="min-h-11 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-primary-fg)] disabled:opacity-40 cursor-pointer"
              >
                {reassignBusy ? 'Moviendo...' : `Reasignar (${selectedIds.length})`}
              </button>
            </div>
          </div>

          {/* Matriz de Voluntarios */}
          <div className="surface-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-[var(--text-primary)]">
                Voluntarios Activos ({filteredProfiles.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: 'Todos' },
                  { id: 'OUT', label: 'Fuera / Almuerzo' },
                  { id: 'NONE', label: 'Sin célula' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setZoneFilter(f.id)}
                    className={`min-h-8 rounded-full px-2.5 text-[11px] font-bold cursor-pointer ${
                      zoneFilter === f.id
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredProfiles.map((p) => {
                const checked = selectedIds.includes(p.id);
                const info = PRESENCE_INFO[p.presence_status];
                const isEditingPresence = overrideUserId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-[var(--radius-md)] border p-3 transition ${
                      checked
                        ? 'border-[var(--accent-live)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(p.id)}
                          className="h-4 w-4 accent-[var(--accent-primary)]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-[var(--text-primary)]">
                              @{p.nickname || p.full_name}
                            </span>
                            <span className="font-mono-num rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                              {p.zone_id || 'N/A'} · {p.shift}
                            </span>
                            <span className="font-mono-num rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-live)]">
                              {p.role}
                            </span>
                            {p.is_ticketeg_trained && (
                              <span className="rounded bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-primary-fg)]">
                                Ticketeg
                              </span>
                            )}
                            {p.has_car && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                                <Car className="h-3 w-3" /> Auto
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <span
                                className="inline-block h-2 w-2 rounded-full"
                                style={{ backgroundColor: info.colorVar }}
                              />
                              {info.label}
                            </span>
                            {p.presence_reason && (
                              <span className="text-[var(--status-danger)]">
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
                          className="min-h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-bold text-[var(--text-primary)] cursor-pointer"
                        >
                          Estado
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() => void handleResetPin(p.id, `@${p.nickname || p.full_name}`)}
                          title="Resetear PIN de 6 dígitos"
                          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--accent-warn)] cursor-pointer"
                        >
                          <KeyRound className="h-3 w-3" />
                          Reset PIN
                        </button>
                      </div>
                    </div>

                    {isEditingPresence && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                        <select
                          value={overrideStatus}
                          onChange={(e) => setOverrideStatus(e.target.value as PresenceStatus)}
                          aria-label="Nuevo estado manual"
                          className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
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
                            className="min-h-9 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                          />
                        )}
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() => void savePresenceOverride(p.id)}
                          className="min-h-9 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 text-xs font-bold text-[var(--accent-primary-fg)] cursor-pointer"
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

          {/* Historial de Reasignaciones + Confirmación */}
          {reassignments.length > 0 && (
            <div className="surface-card p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Últimas Reasignaciones (Confirmación de lectura)
              </div>
              <div className="space-y-1.5 text-xs">
                {reassignments.slice(0, 10).map((r) => {
                  const target = profiles.find((p) => p.id === r.user_id);
                  return (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] px-3 py-2"
                    >
                      <div>
                        <strong className="text-[var(--text-primary)]">
                          @{target?.nickname || target?.full_name || 'Voluntario'}
                        </strong>{' '}
                        <span className="text-[var(--text-secondary)]">
                          {r.from_zone_id || '—'} → <strong>{r.to_zone_id}</strong> ({r.to_shift})
                        </span>
                        {r.note && (
                          <span className="ml-1.5 text-[var(--text-muted)]">· {r.note}</span>
                        )}
                      </div>
                      <span
                        className={`font-mono-num inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.confirmed_at
                            ? 'bg-[var(--bg-elevated)] text-[var(--status-ok)]'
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

      {/* SUB-TAB 2: WHITELIST DE CORREOS */}
      {subTab === 'whitelist' && (
        <div className="space-y-4">
          {/* Agregar individual */}
          <form onSubmit={handleSaveWhitelistOne} className="surface-card space-y-3 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <UserPlus className="h-4 w-4 text-[var(--accent-live)]" />
              Autorizar / Editar Voluntario en Whitelist
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="email"
                required
                value={wlEmail}
                onChange={(e) => setWlEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={wlName}
                onChange={(e) => setWlName(e.target.value)}
                placeholder="Nombre completo"
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={wlRole}
                onChange={(e) => setWlRole(e.target.value as UserRole)}
                aria-label="Rol"
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
              >
                <option value="voluntario">Voluntario</option>
                <option value="capitan">Capitán</option>
                <option value="marketing">Marketing (Z6)</option>
                <option value="admin">Admin</option>
              </select>

              <select
                value={wlZone}
                onChange={(e) => setWlZone(e.target.value)}
                aria-label="Célula"
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
              >
                <option value="">Sin célula</option>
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
                className="min-h-11 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
              >
                <option value="Jornada">Jornada</option>
                <option value="AM">AM</option>
                <option value="PM">PM</option>
                <option value="Pico">Pico</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={wlLunchBatch}
                onChange={(e) => setWlLunchBatch(e.target.value)}
                aria-label="Tanda almuerzo"
                className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
              >
                <option value="">Tanda almuerzo (por definir)</option>
                <option value="Tanda 1 (12:00)">Tanda 1 (12:00)</option>
                <option value="Tanda 2 (12:40)">Tanda 2 (12:40)</option>
                <option value="Tanda 3 (13:20)">Tanda 3 (13:20)</option>
              </select>
              <input
                type="text"
                value={wlDiet}
                onChange={(e) => setWlDiet(e.target.value)}
                placeholder="Dieta (ej. Sin lácteos)"
                className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={wlRelief}
                onChange={(e) => setWlRelief(e.target.value)}
                placeholder="Relevo almuerzo (ej. Z8)"
                className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wlCaptain}
                  onChange={(e) => setWlCaptain(e.target.checked)}
                />
                Capitán de célula
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wlTicketeg}
                  onChange={(e) => setWlTicketeg(e.target.checked)}
                />
                Capacitado Ticketeg
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wlCar}
                  onChange={(e) => setWlCar(e.target.checked)}
                />
                Tiene auto propio
              </label>
            </div>

            <button
              type="submit"
              disabled={wlSaving}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 text-xs font-bold text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {wlSaving ? 'Guardando...' : 'Guardar en Whitelist'}
            </button>
          </form>

          {/* Pegado masivo de correos */}
          <div className="surface-card space-y-2.5 p-4">
            <div className="text-sm font-bold text-[var(--text-primary)]">
              Carga Rápida Masiva (pegar lista de correos)
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Pega correos separados por salto de línea, coma o punto y coma (ej. desde Google Forms).
            </p>
            <textarea
              rows={3}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'voluntario1@gmail.com\nvoluntario2@gmail.com'}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkZone}
                onChange={(e) => setBulkZone(e.target.value)}
                aria-label="Célula por defecto"
                className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
              >
                <option value="">Célula por defecto: Sin asignar</option>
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
                className="min-h-10 rounded-full bg-[var(--accent-warn)] px-4 text-xs font-bold text-[var(--accent-warn-fg)] disabled:opacity-40 cursor-pointer"
              >
                Importar lista
              </button>
            </div>
          </div>

          {/* Tabla de Whitelist */}
          <div className="surface-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold text-[var(--text-primary)]">
                Correos Registrados ({whitelist.length})
              </div>
              <button
                type="button"
                onClick={() => void loadWhitelist()}
                className="text-xs font-bold text-[var(--accent-live)] cursor-pointer"
              >
                Recargar
              </button>
            </div>
            <StateView
              status={wlLoading ? 'loading' : wlError ? 'error' : whitelist.length === 0 ? 'empty' : 'ready'}
              errorMessage={wlError ?? undefined}
              onRetry={() => void loadWhitelist()}
              emptyTitle="Sin correos en whitelist"
              emptyDescription="Agrega los correos de tus voluntarios arriba."
            >
              <div className="space-y-2">
                {whitelist.map((entry) => (
                  <div
                    key={entry.email}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border p-2.5 text-xs ${
                      entry.active
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-50'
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
                        {entry.assigned_zone_id || 'Sin célula'} · {entry.shift}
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
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--status-danger)] px-2.5 text-[11px] font-bold text-[var(--status-danger)] cursor-pointer"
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
      )}

      {/* SUB-TAB 3: CONFIGURACIÓN OPERATIVA */}
      {subTab === 'config' && (
        <div className="space-y-4">
          <div className="surface-card space-y-3 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Sliders className="h-4 w-4 text-[var(--accent-live)]" />
              Interruptores en Vivo (Feature Flags)
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Permitir a Capitanes reasignar en su célula
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Por defecto apagado (solo Admin reasigna). Si lo activas, cada Capitán puede mover voluntarios de su propia célula.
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
                className={`min-h-10 min-w-20 shrink-0 rounded-full px-3 text-xs font-bold transition cursor-pointer ${
                  settings.captains_can_reassign
                    ? 'bg-[var(--status-ok)] text-[var(--brand-midnight)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {settings.captains_can_reassign ? 'ACTIVO' : 'APAGADO'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Buzón de sugerencias en Redes / Dinámicas
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Habilita o pausa el formulario donde los voluntarios proponen nuevas dinámicas de redes.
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
                className={`min-h-10 min-w-20 shrink-0 rounded-full px-3 text-xs font-bold transition cursor-pointer ${
                  settings.suggestions_enabled
                    ? 'bg-[var(--status-ok)] text-[var(--brand-midnight)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {settings.suggestions_enabled ? 'ACTIVO' : 'PAUSADO'}
              </button>
            </div>
          </div>

          <form onSubmit={saveContactsAndVenue} className="surface-card space-y-3 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <UserCheck className="h-4 w-4 text-[var(--accent-warn)]" />
              Teléfonos de Coordinación y Restaurante Aliado
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                WhatsApp / Teléfono Kevin
                <input
                  type="text"
                  value={cfgKevin}
                  onChange={(e) => setCfgKevin(e.target.value)}
                  placeholder="+591 7XXXXXXX"
                  className="mt-1 min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                WhatsApp / Teléfono Robson
                <input
                  type="text"
                  value={cfgRobson}
                  onChange={(e) => setCfgRobson(e.target.value)}
                  placeholder="+591 7XXXXXXX"
                  className="mt-1 min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Nombre Restaurante Aliado (Afuera)
                <input
                  type="text"
                  value={cfgRestaurant}
                  onChange={(e) => setCfgRestaurant(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Link Google Maps Restaurante (opcional)
                <input
                  type="text"
                  value={cfgMaps}
                  onChange={(e) => setCfgMaps(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="mt-1 min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Nota rápida de Seguridad (2 guardias)
              <input
                type="text"
                value={cfgSecurity}
                onChange={(e) => setCfgSecurity(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
            </label>

            <button
              type="submit"
              disabled={cfgSaving}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 text-xs font-bold text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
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
