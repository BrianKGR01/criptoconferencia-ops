# Bitácora de Progreso — Cripto Conferencia 2026 Ops

## Sesión 1 — 2026-12-10 · Checkpoints 1, 2 y 3 SDD

### Qué se hizo
- **Checkpoint 1 (Aprobado 2026-12-10):**
  - Se creó el proyecto local y el repositorio público `BrianKGR01/criptoconferencia-ops`.
  - Se aprobaron `docs/01-spec-funcional.md` y `docs/02-design-system.md` (Summit Dark + Light).
- **Checkpoint 2 y 3 (Completados para revisión humana):**
  - Se verificaron en vivo las últimas versiones estables en npm (`Node 22.23.1`, `pnpm 12.16.1`, `next 16.5.1`, `react 19.3.1`, `tailwindcss 4.3.5`, `@supabase/supabase-js 2.120.0`, `@supabase/ssr 0.12.7`, `zod 4.6.7`, `lucide-react 1.89.0`, `web-push 4.0.0`, `vitest 5.1.2`, `@playwright/test 1.65.2`).
  - Se redactó `docs/03-spec-tecnica.md` (5 preguntas obligatorias, $0/mes, esquema PostgreSQL de 17 tablas con RLS, puente seguro Google OAuth + PIN `scrypt` + `generateLink`/`verifyOtp`, contratos API y mini modelo de amenazas).
  - Se redactaron 4 ADRs cerrados: `ADR-001` (Stack y Hosting), `ADR-002` (Auth Google + PIN + Rate-Limit 3/180s), `ADR-003` (Realtime + PWA + Web Push VAPID) y `ADR-004` (Higiene de Repo Público y RLS).
  - Se redactaron `AGENTS.md` (13 secciones + regla dura anti-trampa de tests) y `CLAUDE.md`.
  - Se redactó `docs/roadmap.md` con **5 Hitos Verticales** (`Hito 1` a `Hito 5`).

### Qué sigue (tras aprobación humana de Checkpoints 2 y 3)
- Iniciar **Checkpoint 4 / Fase 5 — Hito 1** en rama `feat/hito-1-base-auth-pwa`: inicializar Next.js 16 + Tailwind 4 tokens Dark/Light + migraciones SQL + Auth Google/PIN/Rate-Limit + Shell PWA + tests en verde.

### Bloqueos / Dependencias externas
- **Supabase:** Pendiente de que Kevin conecte su cuenta/proyecto de Supabase para aplicar `supabase/migrations/0001_initial_schema.sql` y activar Google OAuth. (El Hito 1 puede avanzar en paralelo escribiendo el código, migraciones SQL y tests unitarios locales).
