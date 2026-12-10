'use client';

import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Droplets,
  MapPin,
  Megaphone,
  Navigation,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PabellonMapCanvas } from '@/components/map/PabellonMapCanvas';
import { StateView } from '@/components/StateView';
import { PushPrompt } from '@/features/alerts/PushPrompt';
import { useOps } from '@/features/ops/OpsProvider';
import {
  buildWhatsAppAlertText,
  canCreateAlert,
  canResolveAlert,
  PRIORITY_META,
} from '@/lib/alerts/rules';
import { formatRelativeTime } from '@/lib/time/bolivia';
import type {
  AlertItem,
  AlertPriority,
  AlertResponse,
  AlertType,
  TargetScope,
} from '@/lib/types/ops';

function getScopeLabel(
  alert: AlertItem,
  profiles: Array<{ id: string; nickname: string | null; full_name: string }>
): string {
  if (alert.target_scope === 'all') return 'Todo el equipo';
  if (alert.target_scope === 'zone') return `Área ${alert.target_zone_id || '—'}`;
  const u = profiles.find((p) => p.id === alert.target_user_id);
  return u ? `@${u.nickname || u.full_name}` : 'Voluntario específico';
}

export function LiveAlertAndReassignmentBanners({
  onOpenAlertsDrawer,
  onOpenMapForAlert,
}: {
  onOpenAlertsDrawer: () => void;
  onOpenMapForAlert?: (zoneId: string | null, alertId: string) => void;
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
        setReassignments((prev) => prev.map((r) => (r.id === id ? data.reassignment : r)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function quickRespond(alertId: string, status: 'en_camino' | 'en_sitio') {
    setBusyId(alertId);
    try {
      const res = await fetch(`/api/alerts/${alertId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responseStatus: status }),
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

  return (
    <div className="space-y-2.5">
      {/* Reasignaciones pendientes */}
      {pendingReassignments.map((r) => (
        <div
          key={r.id}
          role="alert"
          className="brutal-box flex flex-wrap items-center justify-between gap-3 border-[var(--accent-warn)] bg-[var(--bg-surface)] p-3.5"
        >
          <div className="flex items-start gap-2.5">
            <Navigation className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-warn)]" />
            <div>
              <div className="font-mono-num text-[11px] font-black uppercase text-[var(--accent-warn)]">
                CAMBIO DE PUESTO / REASIGNACIÓN
              </div>
              <p className="text-sm font-extrabold text-[var(--text-primary)]">
                Muévete a <span className="text-[var(--accent-live)]">{r.to_zone_id}</span> (Turno{' '}
                {r.to_shift})
              </p>
              {r.note && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{r.note}</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={busyId === r.id}
            onClick={() => void confirmReassignment(r.id)}
            className="brutal-btn min-h-10 bg-[var(--accent-warn)] px-4 text-xs font-extrabold uppercase text-[var(--accent-warn-fg)] disabled:opacity-50 cursor-pointer"
          >
            {busyId === r.id ? 'Confirmando...' : 'Entendido, voy para allá'}
          </button>
        </div>
      ))}

      {/* Alerta más reciente arriba (compacta + botón ver en mapa / detalle) */}
      {activeAlerts.slice(0, 2).map((alert) => {
        const responses = alertResponses.filter((r) => r.alert_id === alert.id);
        const myResp = responses.find((r) => r.user_id === me.id);
        const creator = profiles.find((p) => p.id === alert.created_by);
        const prio = PRIORITY_META[alert.priority || 'alta'];
        const loc = [alert.location_zone_id, alert.location_text].filter(Boolean).join(' · ') || 'Pabellón Brasil';

        return (
          <div
            key={alert.id}
            role="alert"
            className="brutal-box p-3.5"
            style={{ borderColor: prio.borderVar }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="brutal-stamp px-2 py-0.5 text-[10px] font-black uppercase"
                    style={{ backgroundColor: prio.bgVar, color: prio.fgVar }}
                  >
                    {prio.shortLabel}
                  </span>
                  <span className="font-mono-num text-[11px] font-extrabold text-[var(--text-primary)]">
                    <MapPin className="mr-0.5 inline h-3 w-3 text-[var(--accent-live)]" />
                    {loc}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-[var(--text-muted)]">
                    · @{creator?.nickname || 'staff'} · {responses.length}/{alert.needed_count} en camino
                  </span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-[var(--text-primary)]">
                  {alert.message}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {!myResp ? (
                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => void quickRespond(alert.id, 'en_camino')}
                    className="brutal-btn min-h-9 bg-[var(--status-ok)] px-3 text-xs font-extrabold uppercase text-[#090F24] cursor-pointer"
                  >
                    Ya voy
                  </button>
                ) : myResp.response_status === 'en_camino' ? (
                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => void quickRespond(alert.id, 'en_sitio')}
                    className="brutal-btn min-h-9 bg-[var(--accent-live)] px-3 text-xs font-extrabold uppercase text-[#090F24] cursor-pointer"
                  >
                    Ya llegué
                  </button>
                ) : (
                  <span className="brutal-stamp bg-[var(--status-ok)] px-2 py-1 text-[10px] font-extrabold uppercase text-[#090F24]">
                    En sitio
                  </span>
                )}

                {onOpenMapForAlert && (
                  <button
                    type="button"
                    onClick={() => onOpenMapForAlert(alert.location_zone_id, alert.id)}
                    className="brutal-btn min-h-9 bg-[var(--bg-elevated)] px-2.5 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                  >
                    Mapa
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenAlertsDrawer}
                  className="brutal-btn min-h-9 bg-[var(--bg-elevated)] px-2.5 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                >
                  Detalle ({activeAlerts.length})
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AlertsDrawer({
  open,
  onClose,
  onOpenMapForAlert,
}: {
  open: boolean;
  onClose: () => void;
  onOpenMapForAlert?: (zoneId: string | null, alertId: string) => void;
}) {
  const { me, zones, profiles, alerts, alertResponses, setAlerts, setAlertResponses } = useOps();
  const canUrgent = canCreateAlert(me.role, 'urgent_call');

  const [alertType, setAlertType] = useState<AlertType>(canUrgent ? 'urgent_call' : 'support_request');
  const [priority, setPriority] = useState<AlertPriority>(canUrgent ? 'alta' : 'media');
  const [incidentCategory, setIncidentCategory] = useState<string>('seguridad');
  const [targetScope, setTargetScope] = useState<TargetScope>('all');
  const [targetZoneId, setTargetZoneId] = useState<string>('Z8');
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [locationZoneId, setLocationZoneId] = useState<string>(me.zone_id || 'Z1');
  const [locationText, setLocationText] = useState('');
  const [pickedPoint, setPickedPoint] = useState<{ x: number; y: number } | null>(null);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [neededCount, setNeededCount] = useState(2);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResolved, setShowResolved] = useState(false);
  const [detailAlertId, setDetailAlertId] = useState<string | null>(null);

  if (!open) return null;

  const visibleAlerts = alerts.filter((a) => (showResolved ? true : a.status !== 'resuelta'));
  const detailAlert = detailAlertId ? alerts.find((a) => a.id === detailAlertId) ?? null : null;

  async function submitAlert(payload: Record<string, unknown>) {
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
        setError(data.error || 'No se pudo emitir la alerta.');
        return;
      }
      if (data.alert) {
        const created = data.alert as AlertItem;
        setAlerts((prev) => [created, ...prev.filter((a) => a.id !== created.id)]);
      }
      setMessage('');
      setLocationText('');
      setPickedPoint(null);
      setShowMapPicker(false);
    } catch {
      setError('Error de conexión al enviar alerta.');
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
      body: JSON.stringify({ resolutionNote: '' }),
    });
    const data = await res.json();
    if (res.ok && data.alert) {
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? (data.alert as AlertItem) : a)));
    }
  }

  function shareWhatsApp(alert: AlertItem) {
    const creator = profiles.find((p) => p.id === alert.created_by);
    const text = buildWhatsAppAlertText(alert, `@${creator?.nickname || creator?.full_name || 'staff'}`);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Centro de Alertas e Incidentes"
    >
      <div className="brutal-box flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-[var(--status-danger)]" />
            <h2 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)]">
              {detailAlert ? 'Detalle Completo de Alerta' : 'Centro de Alertas e Incidentes'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {detailAlert && (
              <button
                type="button"
                onClick={() => setDetailAlertId(null)}
                className="brutal-btn h-9 bg-[var(--bg-surface)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
              >
                ← Lista
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar alertas"
              className="brutal-btn inline-flex h-9 w-9 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* VISTA DE DETALLE COMPLETO DE UNA ALERTA */}
        {detailAlert ? (
          (() => {
            const creator = profiles.find((p) => p.id === detailAlert.created_by);
            const responses = alertResponses.filter((r) => r.alert_id === detailAlert.id);
            const myResp = responses.find((r) => r.user_id === me.id);
            const canClose = canResolveAlert(me.id, me.role, detailAlert);
            const prio = PRIORITY_META[detailAlert.priority || 'alta'];
            const loc =
              [detailAlert.location_zone_id, detailAlert.location_text].filter(Boolean).join(' · ') ||
              'Pabellón Brasil';

            return (
              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="brutal-stamp px-2.5 py-1 text-xs font-black uppercase"
                    style={{ backgroundColor: prio.bgVar, color: prio.fgVar }}
                  >
                    {prio.label}
                  </span>
                  <span className="brutal-stamp bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-extrabold uppercase text-[var(--text-primary)]">
                    {detailAlert.status.toUpperCase()}
                  </span>
                  {detailAlert.incident_category && (
                    <span className="brutal-stamp bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-extrabold uppercase text-[var(--accent-live)]">
                      {detailAlert.incident_category}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
                    {detailAlert.message}
                  </h3>
                  <p className="mt-1 font-mono-num text-xs text-[var(--text-secondary)]">
                    Emitida por <strong>@{creator?.nickname || creator?.full_name || 'staff'}</strong> ·{' '}
                    {formatRelativeTime(detailAlert.created_at)}
                  </p>
                </div>

                {/* Ficha estructurada */}
                <div className="grid grid-cols-1 gap-2 border-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] p-3 text-xs sm:grid-cols-3">
                  <div>
                    <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                      Ubicación
                    </div>
                    <div className="mt-0.5 font-bold text-[var(--text-primary)]">{loc}</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                      Dirigido a
                    </div>
                    <div className="mt-0.5 font-bold text-[var(--text-primary)]">
                      {getScopeLabel(detailAlert, profiles)}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                      Cobertura
                    </div>
                    <div className="mt-0.5 font-bold text-[var(--status-ok)]">
                      {responses.length} de {detailAlert.needed_count} persona(s)
                    </div>
                  </div>
                </div>

                {/* Mapa Reutilizable enfocado en el punto exacto de la alerta */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                      Ubicación en el Pabellón Brasil
                    </span>
                    {onOpenMapForAlert && (
                      <button
                        type="button"
                        onClick={() => onOpenMapForAlert(detailAlert.location_zone_id, detailAlert.id)}
                        className="brutal-btn h-8 bg-[var(--accent-primary)] px-3 text-[11px] font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
                      >
                        Abrir en Mapa Completo →
                      </button>
                    )}
                  </div>
                  <PabellonMapCanvas
                    key={`detail-map-${detailAlert.id}`}
                    zones={zones}
                    profiles={profiles}
                    alerts={[detailAlert]}
                    selectedZoneId={detailAlert.location_zone_id}
                    mode="focus"
                    focusAlert={detailAlert}
                    heightClassName="h-64"
                    allowFullscreen
                  />
                </div>

                {/* Lista de personas respondiendo */}
                <div className="border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="mb-2 flex items-center gap-1.5 font-mono-num text-xs font-extrabold uppercase text-[var(--text-secondary)]">
                    <Users className="h-3.5 w-3.5" />
                    Voluntarios en camino / en sitio ({responses.length})
                  </div>
                  {responses.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Nadie ha tomado esta alerta todavía. Toca &quot;Ya voy / En camino&quot; si estás cerca.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {responses.map((r) => {
                        const u = profiles.find((p) => p.id === r.user_id);
                        return (
                          <div
                            key={r.user_id}
                            className="flex items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                          >
                            <span className="font-bold text-[var(--text-primary)]">
                              @{u?.nickname || u?.full_name || 'staff'} ({u?.zone_id || '—'})
                            </span>
                            <span className="brutal-stamp bg-[var(--status-ok)] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#090F24]">
                              {r.response_status === 'en_sitio' ? 'En sitio' : 'En camino'} ·{' '}
                              {formatRelativeTime(r.responded_at)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Botones de acción */}
                <div className="flex flex-wrap gap-2">
                  {detailAlert.status !== 'resuelta' && !myResp && (
                    <button
                      type="button"
                      onClick={() => void respond(detailAlert.id, 'en_camino')}
                      className="brutal-btn min-h-11 bg-[var(--status-ok)] px-4 text-xs font-extrabold uppercase text-[#090F24] cursor-pointer"
                    >
                      Ya voy / En camino
                    </button>
                  )}
                  {detailAlert.status !== 'resuelta' && myResp?.response_status === 'en_camino' && (
                    <button
                      type="button"
                      onClick={() => void respond(detailAlert.id, 'en_sitio')}
                      className="brutal-btn min-h-11 bg-[var(--accent-live)] px-4 text-xs font-extrabold uppercase text-[#090F24] cursor-pointer"
                    >
                      Ya llegué al punto
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => shareWhatsApp(detailAlert)}
                    className="brutal-btn inline-flex min-h-11 items-center gap-1.5 bg-[var(--bg-elevated)] px-4 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Respaldo WhatsApp
                  </button>
                  {canClose && (
                    <button
                      type="button"
                      onClick={() => void resolve(detailAlert.id)}
                      className="brutal-btn inline-flex min-h-11 items-center gap-1.5 bg-[var(--bg-surface)] px-4 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                    >
                      <Check className="h-4 w-4 text-[var(--status-ok)]" />
                      Marcar Resuelta
                    </button>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          /* VISTA PRINCIPAL DEL CENTRO DE ALERTAS */
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {/* Web Push discreto solo aquí dentro */}
            <PushPrompt />

            {/* Atajos 1 toque */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void submitAlert({
                    alertType: 'support_request',
                    priority: 'media',
                    incidentCategory: 'relevo',
                    locationZoneId: me.zone_id || 'Z1',
                    neededCount: 1,
                    message: 'Necesito relevo de 5 minutos en mi puesto.',
                  })
                }
                className="brutal-btn flex min-h-12 flex-col items-center justify-center gap-1 bg-[var(--bg-elevated)] p-2 text-[11px] font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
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
                    priority: 'media',
                    incidentCategory: 'agua',
                    locationZoneId: me.zone_id || 'Z1',
                    neededCount: 1,
                    message: 'Necesito agua / hidratación en este sector.',
                  })
                }
                className="brutal-btn flex min-h-12 flex-col items-center justify-center gap-1 bg-[var(--bg-elevated)] p-2 text-[11px] font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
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
                    priority: 'critica',
                    incidentCategory: 'seguridad',
                    targetScope: 'all',
                    locationZoneId: me.zone_id || 'Z4',
                    neededCount: 1,
                    message: 'Se requiere apoyo inmediato de Seguridad / Guardia en este punto.',
                  })
                }
                className="brutal-btn flex min-h-12 flex-col items-center justify-center gap-1 bg-[var(--status-danger)] p-2 text-[11px] font-extrabold uppercase text-white cursor-pointer"
              >
                <ShieldAlert className="h-4 w-4" />
                Seguridad
              </button>
            </div>

            {/* Formulario completo de emisión con Prioridad + Selector de Punto en el Mapa */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitAlert({
                  alertType,
                  priority,
                  incidentCategory: alertType === 'incident' ? incidentCategory : '',
                  targetScope: alertType === 'urgent_call' ? targetScope : 'all',
                  targetZoneId: alertType === 'urgent_call' && targetScope === 'zone' ? targetZoneId : null,
                  targetUserId:
                    alertType === 'urgent_call' && targetScope === 'user' ? targetUserId || null : null,
                  locationZoneId: locationZoneId || null,
                  locationText,
                  mapX: pickedPoint?.x ?? null,
                  mapY: pickedPoint?.y ?? null,
                  neededCount,
                  message,
                });
              }}
              className="elevated-box space-y-3 p-3.5"
            >
              {/* Tipo */}
              <div className="flex flex-wrap gap-1.5">
                {canUrgent && (
                  <button
                    type="button"
                    onClick={() => {
                      setAlertType('urgent_call');
                      setPriority('alta');
                    }}
                    className={`brutal-btn min-h-9 px-3 text-xs font-extrabold uppercase cursor-pointer ${
                      alertType === 'urgent_call'
                        ? 'bg-[var(--status-danger)] text-white'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    <Megaphone className="mr-1 inline h-3.5 w-3.5" />
                    Necesito apoyo YA
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAlertType('support_request');
                    setPriority('media');
                  }}
                  className={`brutal-btn min-h-9 px-3 text-xs font-extrabold uppercase cursor-pointer ${
                    alertType === 'support_request'
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  Relevo / Agua (Z8)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAlertType('incident');
                    setPriority('critica');
                  }}
                  className={`brutal-btn min-h-9 px-3 text-xs font-extrabold uppercase cursor-pointer ${
                    alertType === 'incident'
                      ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                  Incidente
                </button>
              </div>

              {/* Prioridad */}
              <div>
                <div className="mb-1 font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                  Nivel de Prioridad
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['critica', 'alta', 'media', 'baja'] as AlertPriority[]).map((p) => {
                    const meta = PRIORITY_META[p];
                    const active = priority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className="brutal-btn h-8 font-mono-num text-[10px] font-black uppercase cursor-pointer"
                        style={
                          active
                            ? { backgroundColor: meta.bgVar, color: meta.fgVar }
                            : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }
                        }
                      >
                        {meta.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ubicación + Pin Exacto en el Mapa */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                    ¿Dónde estás? (Área)
                  </label>
                  <select
                    value={locationZoneId}
                    onChange={(e) => setLocationZoneId(e.target.value)}
                    className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--text-primary)]"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.id} · {z.short_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                    Punto exacto (opcional)
                  </label>
                  <input
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="Ej. Lado izquierdo escenario, fila VIP..."
                    className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowMapPicker((v) => !v)}
                  className="brutal-btn inline-flex h-9 items-center gap-1.5 bg-[var(--bg-surface)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5 text-[var(--accent-warn)]" />
                  {pickedPoint
                    ? `Pin fijado en mapa (${locationZoneId} · ${pickedPoint.x},${pickedPoint.y}) — Cambiar`
                    : showMapPicker
                      ? 'Ocultar plano'
                      : 'Marcar punto exacto en el mapa'}
                </button>
                {showMapPicker && (
                  <div className="mt-2">
                    <PabellonMapCanvas
                      zones={zones}
                      selectedZoneId={locationZoneId}
                      mode="pick"
                      pickedPoint={pickedPoint}
                      onPickPoint={(pt) => {
                        setPickedPoint({ x: pt.x, y: pt.y });
                        setLocationZoneId(pt.inferredZoneId);
                      }}
                      heightClassName="h-72"
                      allowFullscreen={false}
                    />
                  </div>
                )}
              </div>

              {alertType === 'urgent_call' && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                      Dirigido a
                    </label>
                    <select
                      value={targetScope}
                      onChange={(e) => setTargetScope(e.target.value as TargetScope)}
                      className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--text-primary)]"
                    >
                      <option value="all">Todo el equipo</option>
                      <option value="zone">Un área específica</option>
                      <option value="user">Voluntario específico</option>
                    </select>
                  </div>

                  {targetScope === 'zone' && (
                    <div>
                      <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                        Área destino
                      </label>
                      <select
                        value={targetZoneId}
                        onChange={(e) => setTargetZoneId(e.target.value)}
                        className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--text-primary)]"
                      >
                        {zones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.id} · {z.short_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {targetScope === 'user' && (
                    <div>
                      <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                        Voluntario
                      </label>
                      <select
                        value={targetUserId}
                        onChange={(e) => setTargetUserId(e.target.value)}
                        className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--text-primary)]"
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
                    <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                      Personas
                    </label>
                    <select
                      value={neededCount}
                      onChange={(e) => setNeededCount(Number(e.target.value))}
                      className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--text-primary)]"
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
                  <label className="mb-1 block font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-secondary)]">
                    Categoría de incidente
                  </label>
                  <select
                    value={incidentCategory}
                    onChange={(e) => setIncidentCategory(e.target.value)}
                    className="h-10 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 text-xs font-bold text-[var(--text-primary)]"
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
                  className="h-11 flex-1 border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting || message.trim().length < 2}
                  className="brutal-btn inline-flex h-11 items-center gap-1.5 bg-[var(--accent-primary)] px-4 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Enviar
                </button>
              </div>
              {error && <p className="text-xs font-bold text-[var(--status-danger)]">{error}</p>}
            </form>

            {/* Feed de alertas */}
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                Alertas en vivo ({visibleAlerts.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowResolved((v) => !v)}
                className="font-mono-num text-xs font-extrabold uppercase text-[var(--accent-live)] underline cursor-pointer"
              >
                {showResolved ? 'Ocultar resueltas' : 'Ver resueltas'}
              </button>
            </div>

            <StateView
              status={visibleAlerts.length === 0 ? 'empty' : 'ready'}
              emptyTitle="Sin alertas activas"
              emptyDescription="Todo fluye con normalidad en el Pabellón Brasil."
            >
              <div className="divide-y-2 divide-[var(--border-subtle)] border-2 border-[var(--border-ink)] bg-[var(--bg-surface)]">
                {visibleAlerts.map((a) => {
                  const creator = profiles.find((p) => p.id === a.created_by);
                  const responses = alertResponses.filter((r) => r.alert_id === a.id);
                  const myResp = responses.find((r) => r.user_id === me.id);
                  const canClose = canResolveAlert(me.id, me.role, a);
                  const prio = PRIORITY_META[a.priority || 'alta'];
                  const loc =
                    [a.location_zone_id, a.location_text].filter(Boolean).join(' · ') || 'Pabellón Brasil';

                  return (
                    <div
                      key={a.id}
                      className={`p-3.5 ${a.status === 'resuelta' ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailAlertId(a.id)}
                          className="group min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className="brutal-stamp px-1.5 py-0.5 font-black uppercase"
                              style={{ backgroundColor: prio.bgVar, color: prio.fgVar }}
                            >
                              {prio.shortLabel}
                            </span>
                            <span className="brutal-stamp bg-[var(--bg-elevated)] px-1.5 py-0.5 font-extrabold uppercase text-[var(--text-primary)]">
                              {a.status === 'abierta'
                                ? 'ABIERTA'
                                : a.status === 'en_atencion'
                                  ? `EN ATENCIÓN (${responses.length}/${a.needed_count})`
                                  : 'RESUELTA'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-mono-num font-extrabold text-[var(--text-primary)]">
                              <MapPin className="h-3 w-3 text-[var(--accent-live)]" />
                              {loc}
                            </span>
                            <span className="font-mono-num text-[var(--text-muted)]">
                              · {getScopeLabel(a, profiles)} · @{creator?.nickname || 'staff'} ·{' '}
                              {formatRelativeTime(a.created_at)}
                            </span>
                          </div>

                          <p className="mt-1.5 text-sm font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-live)]">
                            {a.message}
                          </p>
                          <span className="mt-1 inline-flex items-center gap-0.5 font-mono-num text-[10px] font-bold uppercase text-[var(--accent-live)]">
                            Ver detalle completo y ubicación en mapa <ChevronRight className="h-3 w-3" />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => shareWhatsApp(a)}
                          aria-label="Compartir en WhatsApp"
                          className="brutal-btn inline-flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {responses.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {responses.map((r) => {
                            const u = profiles.find((p) => p.id === r.user_id);
                            return (
                              <span
                                key={r.user_id}
                                className="brutal-stamp inline-flex items-center gap-1 bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--status-ok)]"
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
                              className="brutal-btn min-h-9 bg-[var(--status-ok)] px-3.5 text-xs font-extrabold uppercase text-[#090F24] cursor-pointer"
                            >
                              Ya voy / En camino
                            </button>
                          ) : myResp.response_status === 'en_camino' ? (
                            <button
                              type="button"
                              onClick={() => void respond(a.id, 'en_sitio')}
                              className="brutal-btn min-h-9 bg-[var(--accent-live)] px-3.5 text-xs font-extrabold uppercase text-[#090F24] cursor-pointer"
                            >
                              Ya llegué al punto
                            </button>
                          ) : null}

                          {onOpenMapForAlert && (
                            <button
                              type="button"
                              onClick={() => onOpenMapForAlert(a.location_zone_id, a.id)}
                              className="brutal-btn min-h-9 bg-[var(--bg-elevated)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
                            >
                              Ver en Mapa
                            </button>
                          )}

                          {canClose && (
                            <button
                              type="button"
                              onClick={() => void resolve(a.id)}
                              className="brutal-btn inline-flex min-h-9 items-center gap-1 bg-[var(--bg-surface)] px-3.5 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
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
        )}
      </div>
    </div>
  );
}
