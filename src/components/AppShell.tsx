'use client';

import {
  Bell,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LogOut,
  Map as MapIcon,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { StateView } from '@/components/StateView';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { UserProfile } from '@/lib/auth/session';

type TabId = 'ahora' | 'mapa' | 'rol' | 'redes' | 'guia' | 'admin';

const PRESENCE_META: Record<
  UserProfile['presence_status'],
  { label: string; dotVar: string }
> = {
  sin_llegar: { label: 'Sin llegar', dotVar: 'var(--text-muted)' },
  en_puesto: { label: 'En puesto (Dentro)', dotVar: 'var(--status-ok)' },
  en_movimiento: { label: 'En movimiento', dotVar: 'var(--accent-live)' },
  en_almuerzo: { label: 'Almuerzo (Fuera)', dotVar: 'var(--status-out)' },
  fuera_otro: { label: 'Fuera Fexpocruz', dotVar: 'var(--status-danger)' },
};

export function AppShell({ profile }: { profile: UserProfile }) {
  const router = useRouter();
  const isMarketing = profile.role === 'marketing' || profile.zone_id === 'Z6';
  const [activeTab, setActiveTab] = useState<TabId>('ahora');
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

  const presence = PRESENCE_META[profile.presence_status];

  async function handleLogout() {
    setLoggingOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] lg:flex-row">
      {/* Sidebar Desktop (>=1024px) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)]">
        <div className="summit-bar" />
        <div className="flex items-center justify-between px-5 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logos/logo-dark.png" alt="Cripto Conferencia" className="logo-for-dark h-8 w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logos/logo-light.png" alt="Cripto Conferencia" className="logo-for-light h-8 w-auto" />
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

          {profile.role === 'admin' && (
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
                @{profile.nickname || 'staff'}
              </div>
              <div className="font-mono-num text-[11px] uppercase text-[var(--text-muted)]">
                {profile.role} · {profile.zone_id || 'Sin célula'}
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
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logos/isotipo-dark.png" alt="Logo" className="logo-for-dark h-7 w-auto lg:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logos/isotipo-light.png" alt="Logo" className="logo-for-light h-7 w-auto lg:hidden" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: presence.dotVar }}
              />
              {presence.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {profile.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent-warn)] px-3 text-xs font-bold text-[var(--accent-warn-fg)] lg:hidden cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </button>
            )}
            <button
              type="button"
              aria-label="Centro de alertas"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Cerrar sesión"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] lg:hidden cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Contenido */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 lg:px-8 lg:pb-10">
          <div className="surface-card mb-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
                  SESIÓN ACTIVA · PABELLÓN BRASIL · FEXPOCRUZ
                </div>
                <h1 className="font-display mt-1 text-xl font-bold text-[var(--text-primary)]">
                  Bienvenido, @{profile.nickname || profile.full_name}
                </h1>
                <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                  Rol: <strong className="uppercase text-[var(--text-primary)]">{profile.role}</strong> · Célula:{' '}
                  <strong className="text-[var(--text-primary)]">{profile.zone_id || 'Por asignar'}</strong> · Turno:{' '}
                  <strong className="text-[var(--text-primary)]">{profile.shift}</strong>
                </p>
              </div>
              <span className="font-mono-num rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--status-ok)]">
                Hito 1 · Auth & Shell PWA OK
              </span>
            </div>
          </div>

          <StateView
            status="empty"
            emptyTitle={`Módulo "${activeTab.toUpperCase()}" listo para el siguiente hito`}
            emptyDescription="La sesión segura con Supabase Auth, RLS, teclado PIN de 6 dígitos, bloqueo 3/3 min y tema Summit Dark/Light ya están activos. En los Hitos 2–5 conectaremos Cronogramas, Mapa SVG, Presencia en vivo, Alertas/Reasignaciones y Panel Admin."
          />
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
    </div>
  );
}
