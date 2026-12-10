# Cripto Conferencia 2026 — Ops & Voluntarios

Aplicación web **Mobile-First + PWA** para la coordinación operativa en tiempo real de los **25–30 voluntarios** y la **gestión de alertas e incidentes** durante **Cripto Conferencia 2026 (Pabellón Brasil, Fexpocruz — Santa Cruz, Bolivia)**.

Este proyecto sigue estrictamente **Spec-Driven Development (SDD)**: ninguna línea de código se escribe sin especificación, design system, arquitectura, ADRs y roadmap aprobados.

## Estado actual (Checkpoints SDD)

- [x] **Checkpoint 1 — Spec Funcional + Design System** (`docs/01-spec-funcional.md`, `docs/02-design-system.md`) — *Aprobado 2026-12-10*
- [~] **Checkpoint 2 — Spec Técnica + Seguridad + ADRs + `AGENTS.md`** (`docs/03-spec-tecnica.md`, `docs/decisiones/`, `AGENTS.md`) — *En revisión*
- [~] **Checkpoint 3 — Roadmap por Hitos Verticales** (`docs/roadmap.md`) — *En revisión*
- [ ] **Checkpoint 4 — Implementación por Hitos + Tests + Deploy (Vercel + Supabase)**

## Mapa de documentación

- [`AGENTS.md`](AGENTS.md) — Contrato operativo de desarrollo, seguridad, tests y flujo por hitos.
- [`docs/01-spec-funcional.md`](docs/01-spec-funcional.md) — Actores, Casos de Uso (`CU-`), Reglas de Negocio (`RN-`), Criterios de Aceptación (`CA-`), máquina de estados y diagramas Mermaid.
- [`docs/02-design-system.md`](docs/02-design-system.md) — Identidad Summit en **Modo Dark + Modo Light**, tokens, tipografía, arquitectura mobile-first y los 4 estados obligatorios de pantalla.
- [`docs/03-spec-tecnica.md`](docs/03-spec-tecnica.md) — Arquitectura Next.js 16 + Supabase, modelo de datos + RLS, contratos API y mini modelo de amenazas.
- [`docs/roadmap.md`](docs/roadmap.md) — 5 Hitos Verticales (`R-1.1` a `R-5.4`) rumbo al sábado 12 de diciembre.
- [`docs/decisiones/`](docs/decisiones/) — Architecture Decision Records (`ADR-001` a `ADR-004`).
- [`docs/progreso.md`](docs/progreso.md) — Bitácora persistente de avance y decisiones.

> **Nota de seguridad (repositorio público):** Nunca commitear credenciales, claves de Supabase/VAPID, listas reales de correos/teléfonos de voluntarios ni documentos privados de dirección.
