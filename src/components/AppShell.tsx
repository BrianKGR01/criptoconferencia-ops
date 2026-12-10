'use client';

import {
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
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
import { PushPrompt } from '@/features/alerts/PushPrompt';
import { DirectoryView } from '@/features/directory/DirectoryView';
import { PabellonMapView } from '@/features/map/PabellonMapView';
import { MarketingView } from '@/features/marketing/MarketingView';
import { useOps } from '@/features/ops/OpsProvider';
import { PresenceSheet } from '@/features/presence/PresenceSheet';
import { MyRoleView } from '@/features/roles/MyRoleView';
import { ScheduleView } from '@/features/schedule/ScheduleView';
import { PRESENCE_INFO } from '@/lib/presence/rules';
import type { Profile, ScheduleTrack } from '@/lib/types/ops';

type TabId = 'ahora' | 'mapa' | 'rol' | 'redes' | 'guia' | 'admin';

export function AppShell() {
  const router = useRouter();
  const { me, alerts, reassignments, connectionState, refreshAll, setProfiles } = useOps();

  const isMarketing = me.role === 'marketing' || me.zone_id === 'Z6';
  const [activeTab, setActiveTab] = useState<TabId>('ahora');
  const [scheduleTrack, setScheduleTrack] = useState<ScheduleTrack>('staff');
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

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

  async function handleQuickCheckIn() {
    setCheckingIn(true);
    try {
      const res = await fetch('/api/presence', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'en_puesto', reason: '' }),
      });
      const data = await res.json();
      if (res.ok && data.profile) {
        const updated = data.profile as Profile;
        setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
    } finally {
      setCheckingIn(false);
    }
  }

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

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] lg:flex-row">
      {/* Sidebar Desktop (>=1024px) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)]">
        <div className="summit-bar" />
        <div className="flex items-center justify-between px-5 py-4">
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

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Navegación principal desktop">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}

          {me.role === 'admin' && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`mt-3 flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] px-3.5 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[var(--accent-warn)] text-[var(--accent-warn-fg)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              <Shield className="h-4 w-4" />
              Panel Admin
            </button>
          )}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                @{me.nickname || 'staff'}
              </div>
              <div className="font-mono-num text-[11px] uppercase text-[var(--text-muted)]">
                {me.role} · {me.zone_id || 'Sin célula'} · {me.shift}
              </div>
            </div>
            <ThemeToggle />
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? 'Saliendo...' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex flex-1 flex-col">
        <div className="summit-bar lg:hidden" />

        {/* Top Bar fija */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 backdrop-blur sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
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
            <button
              type="button"
              onClick={() => setPresenceOpen(true)}
              aria-label="Cambiar mi estado de presencia"
              className="inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-live)] cursor-pointer"
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: presence.colorVar }}
              />
              <span className="truncate">{presence.shortLabel}</span>
            </button>

            <span
              className={`hidden items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-flex ${
                connectionState === 'live'
                  ? 'text-[var(--status-ok)]'
                  : connectionState === 'reconnecting'
                    ? 'text-[var(--status-warn)]'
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
                  ? 'Reconectando...'
                  : 'Sin señal'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {me.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold lg:hidden cursor-pointer ${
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
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label="Abrir centro de alertas"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {openAlertsCount > 0 && (
                <span className="font-mono-num absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--status-danger)] px-1 text-[10px] font-bold text-white">
                  {openAlertsCount}
                </span>
              )}
            </button>
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Cerrar sesión"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] lg:hidden cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Contenido Principal */}
        <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 pb-24 pt-4 lg:px-8 lg:pb-10">
          {/* Check-in rápido de 1 toque si aún está Sin llegar */}
          {me.presence_status === 'sin_llegar' && (
            <div className="surface-card flex flex-wrap items-center justify-between gap-2 border-[var(--accent-live)] p-3.5">
              <div className="text-xs">
                <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                  ¿Ya estás en el Pabellón Brasil?
                </div>
                <p className="text-[var(--text-secondary)]">
                  Registra tu llegada en 1 toque para que coordinación te vea activo dentro de Fexpocruz.
                </p>
              </div>
              <button
                type="button"
                disabled={checkingIn}
                onClick={() => void handleQuickCheckIn()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--status-ok)] px-4 text-xs font-bold text-[var(--brand-midnight)] disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                {checkingIn ? 'Registrando...' : 'Ya llegué · En puesto'}
              </button>
            </div>
          )}

          {/* Banners de alertas abiertas y reasignaciones pendientes */}
          <LiveAlertAndReassignmentBanners onOpenAlertsDrawer={() => setAlertsOpen(true)} />

          {/* Banner de activación Web Push */}
          <PushPrompt />

          {/* Vista activa */}
          {activeTab === 'ahora' && (
            <ScheduleView track={scheduleTrack} onTrackChange={setScheduleTrack} />
          )}
          {activeTab === 'mapa' && <PabellonMapView onJumpToTab={handleJumpFromMap} />}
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
              className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition cursor-pointer ${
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
      <AlertsDrawer open={alertsOpen} onClose={() => setAlertsOpen(false)} />
      <ContactFab onOpenAlerts={() => setAlertsOpen(true)} />
    </div>
  );
}
