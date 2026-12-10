'use client';

import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Droplets,
  MapPin,
  Megaphone,
  Navigation,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { useOps } from '@/features/ops/OpsProvider';
import { buildWhatsAppAlertText, canCreateAlert, canResolveAlert } from '@/lib/alerts/rules';
import { formatRelativeTime } from '@/lib/time/bolivia';
import type { AlertItem, AlertResponse, AlertType, TargetScope } from '@/lib/types/ops';

export function LiveAlertAndReassignmentBanners({
  onOpenAlertsDrawer,
}: {
  onOpenAlertsDrawer: () => void;
}) {
  const { me, alerts, alertResponses, reassignments, profiles, setAlertResponses, setReassignments } =
    useOps();
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingReassignments = useMemo(
    () => reassignments.filter((r) => r.user_id === me.id && !r.confirmed_at),
    [reassignments, me.id]
  );

  const activeAlerts = useMemo(
    () =>
      alerts.filter((a) => {
        if (a.status === 'resuelta') return false;
        if (me.role === 'admin') return true;
        if (a.created_by === me.id) return true;
        if (a.target_scope === 'all') return true;
        if (a.target_scope === 'zone' && a.target_zone_id === me.zone_id) return true;
        if (a.target_scope === 'user' && a.target_user_id === me.id) return true;
        return a.alert_type === 'incident';
      }),
    [alerts, me]
  );

  async function confirmReassignment(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/reassignments/${id}/confirm`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.reassignment) {
        setReassignments((prev) =>
          prev.map((r) => (r.id === id ? data.reassignment : r))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function quickRespond(alertId: string) {
    setBusyId(alertId);
    try {
      const res = await fetch(`/api/alerts/${alertId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responseStatus: 'en_camino' }),
      });
      const data = await res.json();
      if (res.ok && data.response) {
        const resp = data.response as AlertResponse;
        setAlertResponses((prev) => {
          const exists = prev.some((r) => r.alert_id === resp.alert_id && r.user_id === resp.user_id);
          return exists
            ? prev.map((r) => (r.alert_id === resp.alert_id && r.user_id === resp.user_id ? resp : r))
            : [...prev, resp];
        });
      }
    } finally {
      setBusyId(null);
    }
  }

  if (pendingReassignments.length === 0 && activeAlerts.length === 0) return null;

  const topAlert = activeAlerts[0];
  const topResponses = topAlert ? alertResponses.filter((r) => r.alert_id === topAlert.id) : [];
  const iResponded = topAlert ? topResponses.some((r) => r.user_id === me.id) : false;

  return (
    <div className="space-y-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
      {pendingReassignments.map((r) => (
        <div
          key={r.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--accent-warn)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
        >
          <div className="flex items-start gap-2.5">
            <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-warn)]" />
            <div className="text-xs">
              <div className="font-display font-bold text-[var(--text-primary)]">
                Reasignación en vivo → {r.to_zone_id}
                {r.to_shift ? ` (Turno ${r.to_shift})` : ''}
              </div>
              {r.note && <p className="text-[var(--text-secondary)]">{r.note}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={busyId === r.id}
            onClick={() => void confirmReassignment(r.id)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-warn)] px-4 text-xs font-bold text-[var(--accent-warn-fg)] cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            Entendido, voy para allá
          </button>
        </div>
      ))}

      {topAlert && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
          <button
            type="button"
            onClick={onOpenAlertsDrawer}
            className="flex flex-1 items-start gap-2.5 text-left cursor-pointer"
          >
            <BellRing className="live-dot mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger)]" />
            <div className="min-w-0 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-num rounded bg-[var(--status-danger)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  {topAlert.alert_type === 'urgent_call'
                    ? 'URGENTE'
                    : topAlert.alert_type === 'incident'
                      ? 'INCIDENTE'
                      : 'APOYO'}
                </span>
                <strong className="text-[var(--text-primary)]">
                  {[topAlert.location_zone_id, topAlert.location_text].filter(Boolean).join(' · ') ||
                    'Pabellón Brasil'}
                </strong>
                {activeAlerts.length > 1 && (
                  <span className="font-mono-num text-[10px] text-[var(--accent-warn)]">
                    +{activeAlerts.length - 1} más
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[var(--text-secondary)]">{topAlert.message}</p>
              {topResponses.length > 0 && (
                <p className="mt-0.5 text-[11px] font-semibold text-[var(--status-ok)]">
                  {topResponses.length}/{topAlert.needed_count} en camino:{' '}
                  {topResponses
                    .map((r) => {
                      const u = profiles.find((p) => p.id === r.user_id);
                      return `@${u?.nickname || 'voluntario'}`;
                    })
                    .join(', ')}
                </p>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            {!iResponded && topAlert.created_by !== me.id && (
              <button
                type="button"
                disabled={busyId === topAlert.id}
                onClick={() => void quickRespond(topAlert.id)}
                className="inline-flex min-h-10 items-center gap-1 rounded-full bg-[var(--status-ok)] px-3.5 text-xs font-bold text-[var(--brand-midnight)] cursor-pointer"
              >
                Ya voy
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAlertsDrawer}
              className="inline-flex min-h-10 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Ver todas ({activeAlerts.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AlertsDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    me,
    zones,
    profiles,
    alerts,
    alertResponses,
    settings,
    setAlerts,
    setAlertResponses,
  } = useOps();

  const canUrgent = canCreateAlert(me.role, 'urgent_call');
  const [alertType, setAlertType] = useState<AlertType>(canUrgent ? 'urgent_call' : 'support_request');
  const [incidentCategory, setIncidentCategory] = useState<string>('seguridad');
  const [targetScope, setTargetScope] = useState<TargetScope>('all');
  const [targetZoneId, setTargetZoneId] = useState<string>('Z8');
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [locationZoneId, setLocationZoneId] = useState<string>(me.zone_id || 'Z1');
  const [locationText, setLocationText] = useState<string>('');
  const [neededCount, setNeededCount] = useState<number>(2);
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResolved, setShowResolved] = useState(false);

  if (!open) return null;

  const visibleAlerts = alerts.filter((a) => (showResolved ? true : a.status !== 'resuelta'));

  async function submitAlert(payload: {
    alertType: AlertType;
    incidentCategory?: string;
    targetScope?: TargetScope;
    targetZoneId?: string | null;
    targetUserId?: string | null;
    locationZoneId?: string | null;
    locationText?: string;
    neededCount?: number;
    message: string;
  }) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo enviar la alerta.');
        return;
      }
      if (data.alert) {
        const created = data.alert as AlertItem;
        setAlerts((prev) => [created, ...prev.filter((a) => a.id !== created.id)]);
        setMessage('');
        setLocationText('');
      }
    } catch {
      setError('Sin conexión para emitir la alerta.');
    } finally {
      setSubmitting(false);
    }
  }

  async function respond(alertId: string, responseStatus: 'en_camino' | 'en_sitio') {
    const res = await fetch(`/api/alerts/${alertId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseStatus }),
    });
    const data = await res.json();
    if (res.ok && data.response) {
      const resp = data.response as AlertResponse;
      setAlertResponses((prev) => {
        const exists = prev.some((r) => r.alert_id === resp.alert_id && r.user_id === resp.user_id);
        return exists
          ? prev.map((r) => (r.alert_id === resp.alert_id && r.user_id === resp.user_id ? resp : r))
          : [...prev, resp];
      });
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId && a.status === 'abierta' ? { ...a, status: 'en_atencion' } : a))
      );
    }
  }

  async function resolve(alertId: string) {
    const res = await fetch(`/api/alerts/${alertId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutionNote: 'Atendido en piso' }),
    });
    const data = await res.json();
    if (res.ok && data.alert) {
      const updated = data.alert as AlertItem;
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
    }
  }

  function shareWhatsApp(alert: AlertItem) {
    const creator = profiles.find((p) => p.id === alert.created_by);
    const txt = buildWhatsAppAlertText(alert, `@${creator?.nickname || 'staff'}`);
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de Alertas e Incidentes"
    >
      <div className="surface-card flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden">
        <div className="summit-bar" />
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-[var(--status-danger)]" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Centro de Alertas e Incidentes
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar alertas"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Atajos 1 toque */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                void submitAlert({
                  alertType: 'support_request',
                  incidentCategory: 'relevo',
                  locationZoneId: me.zone_id || 'Z1',
                  neededCount: 1,
                  message: 'Necesito relevo de 5 minutos en mi puesto.',
                })
              }
              className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--accent-live)] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4 text-[var(--accent-live)]" />
              Relevo 5 min
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                void submitAlert({
                  alertType: 'support_request',
                  incidentCategory: 'agua',
                  locationZoneId: me.zone_id || 'Z1',
                  neededCount: 1,
                  message: 'Necesito agua / hidratación en este sector.',
                })
              }
              className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[11px] font-bold text-[var(--text-primary)] hover:border-[var(--zone-z8)] cursor-pointer"
            >
              <Droplets className="h-4 w-4 text-[var(--zone-z8)]" />
              Pedir Agua
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                void submitAlert({
                  alertType: 'incident',
                  incidentCategory: 'seguridad',
                  targetScope: 'all',
                  locationZoneId: me.zone_id || 'Z4',
                  neededCount: 1,
                  message: 'Se requiere apoyo de Seguridad / Guardia en este punto.',
                })
              }
              className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] p-2 text-[11px] font-bold text-[var(--status-danger)] cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              Seguridad
            </button>
          </div>

          {/* Formulario completo de emisión */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitAlert({
                alertType,
                incidentCategory: alertType === 'incident' ? incidentCategory : '',
                targetScope: alertType === 'urgent_call' ? targetScope : 'all',
                targetZoneId: alertType === 'urgent_call' && targetScope === 'zone' ? targetZoneId : null,
                targetUserId: alertType === 'urgent_call' && targetScope === 'user' ? targetUserId || null : null,
                locationZoneId: locationZoneId || null,
                locationText,
                neededCount,
                message,
              });
            }}
            className="elevated-box space-y-3 p-3.5"
          >
            <div className="flex flex-wrap gap-1.5">
              {canUrgent && (
                <button
                  type="button"
                  onClick={() => setAlertType('urgent_call')}
                  className={`min-h-9 rounded-full px-3 text-xs font-bold cursor-pointer ${
                    alertType === 'urgent_call'
                      ? 'bg-[var(--status-danger)] text-white'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Megaphone className="mr-1 inline h-3.5 w-3.5" />
                  Necesito apoyo YA
                </button>
              )}
              <button
                type="button"
                onClick={() => setAlertType('support_request')}
                className={`min-h-9 rounded-full px-3 text-xs font-bold cursor-pointer ${
                  alertType === 'support_request'
                    ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                Relevo / Agua (Z8)
              </button>
              <button
                type="button"
                onClick={() => setAlertType('incident')}
                className={`min-h-9 rounded-full px-3 text-xs font-bold cursor-pointer ${
                  alertType === 'incident'
                    ? 'bg-[var(--status-danger)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                Incidente
              </button>
            </div>

            {alertType === 'incident' && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--status-danger)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                <strong className="text-[var(--status-danger)]">Protocolo Seguridad:</strong>{' '}
                {settings.security_note}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  ¿Dónde estás? (Zona)
                </label>
                <select
                  value={locationZoneId}
                  onChange={(e) => setLocationZoneId(e.target.value)}
                  className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.id} · {z.short_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Punto exacto (opcional)
                </label>
                <input
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="Ej. Puerta Sur, Stand P1..."
                  className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>

            {alertType === 'urgent_call' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Dirigido a
                  </label>
                  <select
                    value={targetScope}
                    onChange={(e) => setTargetScope(e.target.value as TargetScope)}
                    className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    <option value="all">Todo el staff</option>
                    <option value="zone">Una célula</option>
                    <option value="user">Voluntario</option>
                  </select>
                </div>

                {targetScope === 'zone' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Célula
                    </label>
                    <select
                      value={targetZoneId}
                      onChange={(e) => setTargetZoneId(e.target.value)}
                      className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                    >
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.id}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {targetScope === 'user' && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Voluntario
                    </label>
                    <select
                      value={targetUserId}
                      onChange={(e) => setTargetUserId(e.target.value)}
                      className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                    >
                      <option value="">Elegir...</option>
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          @{p.nickname || p.full_name} ({p.zone_id || '—'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Personas
                  </label>
                  <select
                    value={neededCount}
                    onChange={(e) => setNeededCount(Number(e.target.value))}
                    className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} persona(s)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {alertType === 'incident' && (
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Categoría de incidente
                </label>
                <select
                  value={incidentCategory}
                  onChange={(e) => setIncidentCategory(e.target.value)}
                  className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  <option value="seguridad">Seguridad / Conflicto en puerta</option>
                  <option value="tecnico">Falla técnica (audio / LED / QR)</option>
                  <option value="medico">Médico / Primeros auxilios</option>
                  <option value="logistica">Aforo lleno / Logística</option>
                </select>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ej. Necesito 2 voluntarios YA en Puerta Sur para ordenar fila VIP..."
                className="h-11 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                disabled={submitting || message.trim().length < 2}
                className="inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Enviar
              </button>
            </div>
            {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}
          </form>

          {/* Feed de alertas */}
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Alertas en vivo ({visibleAlerts.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowResolved((v) => !v)}
              className="text-xs font-semibold text-[var(--accent-live)] cursor-pointer"
            >
              {showResolved ? 'Ocultar resueltas' : 'Ver resueltas'}
            </button>
          </div>

          <StateView
            status={visibleAlerts.length === 0 ? 'empty' : 'ready'}
            emptyTitle="Sin alertas activas"
            emptyDescription="Todo fluye con normalidad en el Pabellón Brasil."
          >
            <div className="space-y-2.5">
              {visibleAlerts.map((a) => {
                const creator = profiles.find((p) => p.id === a.created_by);
                const responses = alertResponses.filter((r) => r.alert_id === a.id);
                const myResp = responses.find((r) => r.user_id === me.id);
                const canClose = canResolveAlert(me.id, me.role, a);

                return (
                  <div
                    key={a.id}
                    className={`rounded-[var(--radius-md)] border p-3.5 ${
                      a.status === 'resuelta'
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-70'
                        : a.alert_type === 'urgent_call' || a.alert_type === 'incident'
                          ? 'border-[var(--status-danger)] bg-[var(--bg-elevated)]'
                          : 'border-[var(--accent-warn)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            a.status === 'resuelta'
                              ? 'bg-[var(--status-ok)] text-[var(--brand-midnight)]'
                              : a.status === 'en_atencion'
                                ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                                : 'bg-[var(--status-danger)] text-white'
                          }`}
                        >
                          {a.status === 'abierta'
                            ? 'ABIERTA'
                            : a.status === 'en_atencion'
                              ? `EN ATENCIÓN (${responses.length}/${a.needed_count})`
                              : 'RESUELTA'}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-bold text-[var(--text-primary)]">
                          <MapPin className="h-3 w-3 text-[var(--accent-live)]" />
                          {[a.location_zone_id, a.location_text].filter(Boolean).join(' · ') || 'Sede'}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          · @{creator?.nickname || 'staff'} · {formatRelativeTime(a.created_at)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => shareWhatsApp(a)}
                        aria-label="Compartir en WhatsApp"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">{a.message}</p>

                    {responses.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {responses.map((r) => {
                          const u = profiles.find((p) => p.id === r.user_id);
                          return (
                            <span
                              key={r.user_id}
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-ok)]"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              @{u?.nickname || 'staff'} ·{' '}
                              {r.response_status === 'en_sitio' ? 'En sitio' : 'En camino'}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {a.status !== 'resuelta' && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {!myResp ? (
                          <button
                            type="button"
                            onClick={() => void respond(a.id, 'en_camino')}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--status-ok)] px-4 text-xs font-bold text-[var(--brand-midnight)] cursor-pointer"
                          >
                            Ya voy / En camino
                          </button>
                        ) : myResp.response_status === 'en_camino' ? (
                          <button
                            type="button"
                            onClick={() => void respond(a.id, 'en_sitio')}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-live)] px-4 text-xs font-bold text-[var(--brand-midnight)] cursor-pointer"
                          >
                            Ya llegué al punto
                          </button>
                        ) : null}

                        {canClose && (
                          <button
                            type="button"
                            onClick={() => void resolve(a.id)}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                            Marcar Resuelta
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </StateView>
        </div>
      </div>
    </div>
  );
}
