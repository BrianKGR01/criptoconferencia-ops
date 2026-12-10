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
      {/* Sidebar Desktop FIJA (h-screen sticky top-0 para que nunca desaparezca al hacer scroll) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r-2 lg:border-[var(--border-ink)] lg:bg-[var(--bg-surface)]">
        <div className="summit-bar" />
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-5 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo-dark.png"
            alt="Cripto Conferencia"
            className="logo-for-dark h-8 w-auto"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo-light.png"
            alt="Cripto Conferencia"
            className="logo-for-light h-8 w-auto"
          />
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-4" aria-label="Navegación principal desktop">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`brutal-btn flex min-h-11 w-full items-center gap-3 px-3.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}

          {me.role === 'admin' && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`brutal-btn mt-4 flex min-h-11 w-full items-center gap-3 px-3.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              Panel Admin
            </button>
          )}
        </nav>

        {/* Footer del Sidebar SIEMPRE visible en Desktop */}
        <div className="border-t-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-extrabold text-[var(--text-primary)]">
                @{me.nickname || 'staff'}
              </div>
              <div className="font-mono-num truncate text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                {me.role} · {me.zone_id || 'Sin área'} · {me.shift}
              </div>
            </div>
            <ThemeToggle />
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="brutal-btn flex min-h-10 w-full items-center justify-center gap-2 bg-[var(--bg-surface)] text-xs font-extrabold uppercase text-[var(--text-primary)] hover:bg-[var(--status-danger)] hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? 'Saliendo...' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="summit-bar lg:hidden" />

        {/* Top Bar FIJA — Controles completos SIEMPRE accesibles tanto en Desktop como en Móvil */}
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/isotipo-dark.png"
              alt="Logo"
              className="logo-for-dark h-7 w-auto shrink-0 lg:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/isotipo-light.png"
              alt="Logo"
              className="logo-for-light h-7 w-auto shrink-0 lg:hidden"
            />

            {/* Píldora compacta de Estado / Check-in (reemplaza el banner molesto en todas las páginas) */}
            <button
              type="button"
              onClick={() => setPresenceOpen(true)}
              aria-label="Cambiar mi estado de presencia"
              className="brutal-btn inline-flex h-10 max-w-[185px] items-center gap-2 bg-[var(--bg-elevated)] px-3 text-xs font-extrabold uppercase text-[var(--text-primary)] sm:max-w-none cursor-pointer"
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 border border-[var(--brand-midnight)]"
                style={{ backgroundColor: presence.colorVar }}
              />
              <span className="truncate">
                {me.presence_status === 'sin_llegar' ? 'Sin llegar · Check-in' : presence.shortLabel}
              </span>
            </button>

            <span
              className={`brutal-stamp hidden items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold uppercase md:inline-flex ${
                connectionState === 'live'
                  ? 'bg-[var(--bg-elevated)] text-[var(--status-ok)]'
                  : connectionState === 'reconnecting'
                    ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                    : 'bg-[var(--status-danger)] text-white'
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {me.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`brutal-btn inline-flex h-10 items-center gap-1.5 px-3 text-xs font-extrabold uppercase lg:hidden cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </button>
            )}

            <button
              type="button"
              onClick={() => void refreshAll()}
              aria-label="Actualizar datos ahora"
              title="Sincronizar ahora"
              className="brutal-btn hidden h-10 w-10 items-center justify-center bg-[var(--bg-elevated)] text-[var(--text-primary)] sm:inline-flex cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label="Abrir centro de alertas"
              title="Alertas e incidentes"
              className="brutal-btn relative inline-flex h-10 items-center justify-center gap-1.5 bg-[var(--bg-elevated)] px-2.5 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              <span className="hidden md:inline">Alertas</span>
              {openAlertsCount > 0 && (
                <span className="font-mono-num flex h-5 min-w-5 items-center justify-center border border-[var(--brand-midnight)] bg-[var(--status-danger)] px-1 text-[10px] font-extrabold text-white">
                  {openAlertsCount}
                </span>
              )}
            </button>

            {/* ThemeToggle SIEMPRE visible en Top Bar (Desktop y Móvil) */}
            <ThemeToggle />

            {/* Cerrar sesión SIEMPRE visible en Top Bar (Desktop y Móvil) */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="brutal-btn inline-flex h-10 items-center justify-center gap-1.5 bg-[var(--bg-elevated)] px-2.5 text-xs font-extrabold uppercase text-[var(--text-primary)] hover:bg-[var(--status-danger)] hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden xl:inline">Salir</span>
            </button>
          </div>
        </header>

        {/* Contenido Principal: ancho real de centro de comando en Desktop (max-w-7xl) */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10">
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
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-4 text-[10px] font-extrabold uppercase transition cursor-pointer ${
                active
                  ? 'border-[var(--accent-warn)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)]'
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
