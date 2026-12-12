'use client';

import {
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LogOut,
  Map as MapIcon,
  RefreshCw,
  Shield,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ContactFab } from '@/components/ContactFab';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AdminPanel } from '@/features/admin/AdminPanel';
import { AlertsDrawer, LiveAlertAndReassignmentBanners } from '@/features/alerts/AlertsCenter';
import { DirectoryView } from '@/features/directory/DirectoryView';
import { PabellonMapView } from '@/features/map/PabellonMapView';
import { MarketingView } from '@/features/marketing/MarketingView';
import { useOps } from '@/features/ops/OpsProvider';
import { PresenceSheet } from '@/features/presence/PresenceSheet';
import { MyRoleView } from '@/features/roles/MyRoleView';
import { ScheduleView } from '@/features/schedule/ScheduleView';
import { PRESENCE_INFO } from '@/lib/presence/rules';
import type { ScheduleTrack } from '@/lib/types/ops';

export type TabId = 'ahora' | 'mapa' | 'rol' | 'redes' | 'guia' | 'admin';

export function AppShell() {
  const router = useRouter();
  const { me, alerts, reassignments, connectionState, refreshAll } = useOps();

  const isMarketing = me.role === 'marketing' || me.zone_id === 'Z6';
  const [activeTab, setActiveTab] = useState<TabId>('ahora');
  const [scheduleTrack, setScheduleTrack] = useState<ScheduleTrack>('staff');
  const [mapFocusZone, setMapFocusZone] = useState<string | null>(null);
  const [mapFocusAlertId, setMapFocusAlertId] = useState<string | null>(null);
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems: Array<{ id: TabId; label: string; icon: typeof CalendarClock }> = isMarketing
    ? [
        { id: 'ahora', label: 'Ahora', icon: CalendarClock },
        { id: 'redes', label: 'Redes', icon: Sparkles },
        { id: 'mapa', label: 'Mapa', icon: MapIcon },
        { id: 'rol', label: 'Mi Rol', icon: CheckSquare },
        { id: 'guia', label: 'Guía', icon: BookOpen },
      ]
    : [
        { id: 'ahora', label: 'Ahora', icon: CalendarClock },
        { id: 'mapa', label: 'Mapa', icon: MapIcon },
        { id: 'rol', label: 'Mi Rol', icon: CheckSquare },
        { id: 'redes', label: 'Redes', icon: Sparkles },
        { id: 'guia', label: 'Guía', icon: BookOpen },
      ];

  const openAlertsCount = useMemo(() => {
    const open = alerts.filter((a) => a.status !== 'resuelta').length;
    const pendingReas = reassignments.filter((r) => r.user_id === me.id && !r.confirmed_at).length;
    return open + pendingReas;
  }, [alerts, reassignments, me.id]);

  const presence = PRESENCE_INFO[me.presence_status];

  async function handleLogout() {
    setLoggingOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  function handleJumpFromMap(tab: 'ahora' | 'redes' | 'guia', track?: ScheduleTrack) {
    if (track) setScheduleTrack(track);
    setActiveTab(tab);
  }

  function handleOpenMapForAlert(zoneId: string | null, alertId: string) {
    setMapFocusZone(zoneId);
    setMapFocusAlertId(alertId);
    setAlertsOpen(false);
    setActiveTab('mapa');
  }

  function handleJumpToAdminContent() {
    setActiveTab('admin');
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Sidebar Desktop FIJA y LIMPIA (estilo Linear / Vercel, sin cajas pesadas) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)]">
        <div className="summit-bar" />
        <div className="flex h-14 items-center px-4 border-b border-[var(--border-subtle)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo-dark.png"
            alt="Cripto Conferencia"
            className="logo-for-dark h-7 w-auto"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo-light.png"
            alt="Cripto Conferencia"
            className="logo-for-light h-7 w-auto"
          />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3" aria-label="Navegación principal desktop">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}

          {me.role === 'admin' && (
            <div className="pt-3 mt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Shield className="h-4 w-4 shrink-0 text-[var(--accent-warn)]" />
                Panel Admin
              </button>
            </div>
          )}
        </nav>

        {/* Footer del Sidebar SIEMPRE visible en Desktop */}
        <div className="border-t border-[var(--border-subtle)] p-3">
          <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                @{me.nickname || 'staff'}
              </div>
              <div className="font-mono-num truncate text-[10px] font-medium uppercase text-[var(--text-muted)]">
                {me.role} · {me.zone_id || 'Sin área'} · {me.shift}
              </div>
            </div>
            <ThemeToggle />
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 hover:text-[var(--status-danger)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? 'Saliendo...' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <div className="summit-bar lg:hidden" />

        {/* Top Bar limpia y minimalista — cero solapamiento en móviles 320px–430px */}
        <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 backdrop-blur sm:h-14 sm:gap-2 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden sm:gap-2">
            <div className="shrink-0 lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/isotipo-dark.png"
                alt="Logo"
                className="logo-for-dark h-6 w-auto sm:h-7"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/isotipo-light.png"
                alt="Logo"
                className="logo-for-light h-6 w-auto sm:h-7"
              />
            </div>

            <button
              type="button"
              onClick={() => setPresenceOpen(true)}
              aria-label="Cambiar mi estado de presencia"
              className="inline-flex h-8 min-w-0 max-w-full items-center gap-1.5 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] sm:h-9 sm:gap-2 sm:px-3 sm:text-xs cursor-pointer"
            >
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: presence.colorVar }}
              />
              <span className="truncate sm:hidden">
                {me.presence_status === 'sin_llegar' ? 'Check-in' : presence.shortLabel}
              </span>
              <span className="hidden truncate sm:inline">
                {me.presence_status === 'sin_llegar' ? 'Sin llegar · Check-in' : presence.shortLabel}
              </span>
            </button>

            <span
              className={`hidden items-center gap-1 rounded-full px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase md:inline-flex ${
                connectionState === 'live'
                  ? 'text-[var(--status-ok)]'
                  : connectionState === 'reconnecting'
                    ? 'text-[var(--accent-warn)]'
                    : 'text-[var(--status-danger)]'
              }`}
              title="Estado de conexión Realtime"
            >
              {connectionState === 'offline' ? (
                <WifiOff className="h-3 w-3" />
              ) : (
                <Wifi className="h-3 w-3" />
              )}
              {connectionState === 'live'
                ? 'En vivo'
                : connectionState === 'reconnecting'
                  ? 'Reconectando'
                  : 'Sin señal'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {me.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-bold lg:hidden sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                }`}
              >
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void refreshAll()}
              aria-label="Actualizar datos ahora"
              title="Sincronizar ahora"
              className="hidden h-9 w-9 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:inline-flex cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label="Abrir centro de alertas"
              title="Alertas e incidentes"
              className="relative inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] sm:h-9 sm:w-auto sm:px-2.5 cursor-pointer"
            >
              <Bell className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Alertas</span>
              {openAlertsCount > 0 && (
                <span className="font-mono-num absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--status-danger)] px-1 text-[9px] font-bold text-white sm:static sm:h-5 sm:min-w-5 sm:px-1.5 sm:text-[10px]">
                  {openAlertsCount}
                </span>
              )}
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--status-danger)]/10 hover:text-[var(--status-danger)] sm:h-9 sm:w-auto sm:px-2.5 cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="hidden xl:inline">Salir</span>
            </button>
          </div>
        </header>

        {/* Contenido Principal: ancho real de centro de comando en Desktop (max-w-7xl) */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3 pb-28 pt-3.5 sm:space-y-5 sm:px-6 sm:pt-5 lg:px-8 lg:pb-10">
          {/* Banners compactos SOLO cuando hay alertas urgentes o reasignaciones reales */}
          <LiveAlertAndReassignmentBanners
            onOpenAlertsDrawer={() => setAlertsOpen(true)}
            onOpenMapForAlert={handleOpenMapForAlert}
          />

          {/* Vistas */}
          {activeTab === 'ahora' && (
            <ScheduleView
              track={scheduleTrack}
              onTrackChange={setScheduleTrack}
              onOpenAdminEdit={handleJumpToAdminContent}
            />
          )}
          {activeTab === 'mapa' && (
            <PabellonMapView
              onJumpToTab={handleJumpFromMap}
              focusZoneId={mapFocusZone}
              focusAlertId={mapFocusAlertId}
              onClearFocus={() => {
                setMapFocusZone(null);
                setMapFocusAlertId(null);
              }}
            />
          )}
          {activeTab === 'rol' && <MyRoleView />}
          {activeTab === 'redes' && <MarketingView />}
          {activeTab === 'guia' && <DirectoryView />}
          {activeTab === 'admin' && <AdminPanel />}
        </main>
      </div>

      {/* Bottom Navigation Bar fija (Móvil <1024px) */}
      <nav
        aria-label="Navegación inferior móvil"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition cursor-pointer ${
                active ? 'text-[var(--accent-live)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modales y FAB globales */}
      <PresenceSheet open={presenceOpen} onClose={() => setPresenceOpen(false)} />
      <AlertsDrawer
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        onOpenMapForAlert={handleOpenMapForAlert}
      />
      <ContactFab onOpenAlerts={() => setAlertsOpen(true)} />
    </div>
  );
}
