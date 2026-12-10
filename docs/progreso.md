# Bitácora de Progreso — Cripto Conferencia 2026 Ops

## Sesión 1 — 2026-12-10 · Checkpoints 1–3 + Hito 1 Cerrado

### Qué se hizo
- **Checkpoints 1, 2 y 3:** Aprobados y commiteados en `main`.
- **Delta SDD (`ADR-002` actualizada):** Google OAuth diferido (`[–]`) por velocidad operativa rumbo al sábado 12; acceso directo por Lista Blanca de correos → Onboarding Nickname + PIN 6 dígitos (`scrypt`) → sesión oficial Supabase Auth (`HttpOnly`) + bloqueo 3 fallos / 180 s.
- **Hito 1 (`feat/hito-1-base-auth-pwa`) — COMPLETADO Y VERIFICADO:**
  - Proyecto Next.js `16.5.1` + React `19.3.1` + Tailwind `4.3.5` + TypeScript strict + Vitest `5.1.2` + Playwright `1.65.2` con `pnpm-lock.yaml`.
  - Migración `supabase/migrations/0001_initial_schema.sql` aplicada en vivo en Supabase (`qksconzvymtqbgwgeljo`) con las 17 tablas, triggers, RLS estricto y Realtime + admin inicial habilitado en `whitelist_entries` (sin exponer PII en Git).
  - Design System Summit Dark & Light (`globals.css`), `ThemeToggle`, `StateView` (4 estados obligatorios), `manifest.webmanifest`, `public/sw.js` y logos oficiales en `public/logos/`.
  - Endpoints `/api/auth/check-email`, `/api/auth/register-pin`, `/api/auth/pin-login`, `/api/auth/logout` + `src/proxy.ts` (Next 16 session guard).
  - UI móvil `/login` (teclado táctil PIN 6 dígitos, onboarding 1ra vez, contador regresivo de bloqueo 3 min) y `AppShell` (Top Bar, Bottom Nav 5 tabs, Sidebar desktop, acceso Admin).
  - Verificación completa en verde: `pnpm typecheck` (0 errores), `pnpm lint` (0 errores), `pnpm test` (5/5), `pnpm build` (OK), `pnpm test:e2e` (2/2 en móvil `390×844` contra Supabase real).

### Qué sigue
- Revisión humana del **Hito 1** (y merge a `main` o continuación directa al **Hito 2**: Cronogramas en Vivo 3 tabs `UTC-4`, Mapa Aéreo SVG Interactivo del Pabellón Brasil, Control de Presencia 5 estados Dentro/Fuera y `supabase/seed.sql` con datos reales).

### Bloqueos / Notas
- Ninguno. Conexión IPv4 Pooler (`DATABASE_URL`) y Supabase Auth/RLS funcionando al 100%.
