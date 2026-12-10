# AGENTS.md — Contrato Operativo (Cripto Conferencia 2026 Ops)

> Todo agente de IA o desarrollador DEBE leer este archivo antes de modificar código, migraciones o tests.

---

## 1. Contexto y Fuentes de Verdad (Orden de Prioridad)

Este repositorio sigue estrictamente **Spec-Driven Development (SDD)**. Si un requisito cambia, primero se actualiza la especificación, luego los tests y recién después el código.

Orden de prioridad de fuentes de verdad:
1. [`docs/01-spec-funcional.md`](docs/01-spec-funcional.md) — Qué hace el sistema (`CU-`, `RN-`, `CA-`).
2. [`docs/02-design-system.md`](docs/02-design-system.md) — Tokens visuales Summit (Dark + Light), layouts y 4 estados obligatorios.
3. [`docs/03-spec-tecnica.md`](docs/03-spec-tecnica.md) — Arquitectura, esquema PostgreSQL, RLS y contratos API.
4. [`docs/decisiones/`](docs/decisiones/) — ADRs cerrados (no reabrir sin cumplirse su disparador).
5. [`docs/roadmap.md`](docs/roadmap.md) — Hito vertical activo y criterios de terminado.
6. [`docs/progreso.md`](docs/progreso.md) — Memoria persistente entre sesiones.

---

## 2. Stack, Versiones Fijadas y Política de Dependencias

- **Runtime:** Node.js `22.23.1` LTS · **Gestor:** `pnpm 12.16.1` (`pnpm-lock.yaml` obligatorio).
- **Framework:** Next.js `16.5.1` (App Router) + React `19.3.1` + TypeScript strict.
- **Estilos:** Tailwind CSS `4.3.5` + `lucide-react 1.89.0`.
- **Backend / Datos:** `@supabase/supabase-js 2.120.0`, `@supabase/ssr 0.12.7`.
- **Validación y Push:** `zod 4.6.7`, `web-push 4.0.0`.
- **Testing:** `vitest 5.1.2` (unit/integration) + `@playwright/test 1.65.2` (E2E).
- **Regla dura:** Prohibido instalar nuevas librerías o frameworks sin justificación explícita y ADR en `docs/decisiones/`.

---

## 3. Comandos Exactos

```bash
pnpm install              # Instalar dependencias respetando pnpm-lock.yaml
pnpm dev                  # Servidor de desarrollo local
pnpm lint                 # Linter (ESLint)
pnpm typecheck            # Verificación estricta de TypeScript (tsc --noEmit)
pnpm test                 # Tests unitarios y de integración (Vitest)
pnpm test:e2e             # Tests End-to-End (Playwright)
pnpm build                # Build de producción Next.js
```

---

## 4. Reglas de Arquitectura

- Separar dominio en `src/features/<dominio>/` y utilidades compartidas en `src/lib/`.
- Toda fecha/hora en base de datos se guarda en **UTC (`timestamptz`)**; toda visualización o cálculo de "Ahora / Siguiente" usa **`America/La_Paz` (`UTC-4`)**.
- Operaciones críticas (reasignación masiva, creación de alerta + push, login con PIN + rate-limit) deben ejecutarse en servidor de forma atómica/consistente.
- Toda pantalla o componente con datos debe implementar los **4 estados obligatorios**: `loading` (skeleton), `empty` (con acción), `error` (con reintento) y `ready`.

---

## 5. Estándares de Código

- TypeScript con `"strict": true`; prohibido `any` sin justificación comentada.
- **Validación Zod 4 obligatoria** en todas las fronteras (Route Handlers, Server Actions y formularios críticos).
- Cero código muerto, cero `console.log` de depuración en código commiteado.
- Credenciales oficiales del evento consistentes en toda la UI: **Manilla solo VIP/Speakers/Sponsors**, **Gafete para Talleres y General**, **Polera + Gafete para Staff** (`RN-04`).

---

## 6. Git y Versionamiento

- **Commits convencionales:** `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
- Trabajar cada hito/feature en rama dedicada (`feat/hito-1-auth-shell`, etc.) o con validación limpia antes de integrar a `main`.
- **Nunca** hacer `git push --force` sobre `main` ni subir archivos ignorados por `.gitignore`.

---

## 7. Tests y Regla Anti-Trampa

- Los tests derivan directamente de los criterios de aceptación **`CA-`** de `docs/01-spec-funcional.md` y se redactan antes o en paralelo al código.
- **REGLA DURA ANTI-TRAMPA:** **Nunca modifiques ni borres un test existente sin aprobación explícita del humano.** Si un test falla, corrige el código; si crees que el test está mal o desactualizado respecto a la spec, detente y explica exactamente por qué antes de tocarlo.
- Cubrir casos límite obligatorios: 3 intentos fallidos → bloqueo 180 s, `fuera_otro` sin motivo rechazado, cierre de alerta por no-creador rechazado, Capitán reasignando con `captains_can_reassign = false` rechazado, respuestas concurrentes `"Ya voy"`.

---

## 8. Seguridad y Zonas de Revisión Humana Obligatoria

- **REPOSITORIO PÚBLICO:** Prohibido commitear `.env*`, claves `SUPABASE_SERVICE_ROLE_KEY`, claves `VAPID_PRIVATE_KEY`, correos reales de voluntarios, teléfonos personales o referencias a eventos privados de dirección (ej. Closing Party).
- **RLS obligatorio:** Toda tabla en `public` tiene `ENABLE ROW LEVEL SECURITY` y políticas de mínimo privilegio. `user_pins` y `auth_rate_limits` no tienen políticas accesibles desde el cliente.
- **Zonas de revisión humana obligatoria antes de producción:**
  1. Autenticación (Google OAuth + Whitelist + PIN `scrypt` + bloqueo 3/3min).
  2. Políticas RLS y permisos (`admin` vs `capitan` vs `voluntario`).
  3. Gestión de datos personales (correos, teléfonos, dietas).

---

## 9. Design System (Summit Dark & Light)

- Usar exclusivamente los tokens semánticos de `docs/02-design-system.md` (CSS variables `--bg-*`, `--text-*`, `--accent-*`, `--status-*`, `--zone-z*`).
- **Prohibido** escribir hexadecimales sueltos o tamaños arbitrarios fuera de la escala de tokens.
- Verificar visualmente cada pantalla en **Modo Dark** y **Modo Light** y en viewport móvil (`390×844`).

---

## 10. Flujo por Hitos Verticales

- Trabajar **únicamente en el hito activo** de `docs/roadmap.md`. No adelantar código de hitos futuros.
- Al cerrar cada tarea o sesión, actualizar `docs/roadmap.md` (`[x]` con fecha) y `docs/progreso.md` (qué se hizo, archivos tocados, qué sigue y bloqueos).

---

## 11. Qué NO Hacer Nunca (Líneas Rojas)

- ❌ Nunca subir secretos, PII real de voluntarios ni menciones a Closing Party al repositorio.
- ❌ Nunca desactivar RLS ni usar `SUPABASE_SERVICE_ROLE_KEY` en código cliente (`"use client"`).
- ❌ Nunca modificar ni borrar tests existentes para forzar un verde sin permiso explícito.
- ❌ Nunca escribir código de un hito sin haber aprobado los checkpoints previos.
- ❌ Nunca inventar estilos fuera de `docs/02-design-system.md`.

---

## 12. Definición de Terminado (DoD de un Hito)

Un hito solo se marca `[x]` cuando cumple todo lo siguiente:
1. UI + lógica + datos + RLS del hito implementados con los 4 estados (`loading`, `empty`, `error`, `ready`).
2. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y E2E del hito pasan en verde.
3. Validado en Modo Dark y Modo Light en viewport móvil (`390×844`) y desktop.
4. `docs/roadmap.md` y `docs/progreso.md` actualizados y cambio verificado en preview/staging.

---

## 13. Mapa de Documentación

- `docs/01-spec-funcional.md` — Spec funcional (`CU-`, `RN-`, `CA-`, Mermaid).
- `docs/02-design-system.md` — Design System Summit Dark & Light.
- `docs/03-spec-tecnica.md` — Arquitectura, Postgres/RLS, API y Modelo de Amenazas.
- `docs/decisiones/ADR-*.md` — Decisiones arquitectónicas cerradas.
- `docs/roadmap.md` — Plan por hitos verticales.
- `docs/progreso.md` — Bitácora persistente de avance.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
