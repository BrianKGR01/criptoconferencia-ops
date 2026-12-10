# Cripto Conferencia 2026 — Ops & Voluntarios

Aplicación web **Mobile-First + PWA** para la coordinación operativa en tiempo real de los **25–30 voluntarios** y la **gestión de alertas e incidentes** durante **Cripto Conferencia 2026 (Pabellón Brasil, Fexpocruz — Santa Cruz, Bolivia)**.

Este proyecto sigue estrictamente **Spec-Driven Development (SDD)**: ninguna línea de código se escribe sin especificación, design system, arquitectura, ADRs y roadmap aprobados.

## Estado actual (Checkpoints SDD)

- [~] **Checkpoint 1 — Spec Funcional + Design System** (`docs/01-spec-funcional.md`, `docs/02-design-system.md`) — *En revisión*
- [ ] **Checkpoint 2 — Spec Técnica + Seguridad + ADRs + `AGENTS.md`**
- [ ] **Checkpoint 3 — Roadmap por Hitos Verticales** (`docs/roadmap.md`)
- [ ] **Checkpoint 4 — Implementación por Hitos + Tests + Deploy (Vercel + Supabase)**

## Mapa de documentación

- [`docs/01-spec-funcional.md`](docs/01-spec-funcional.md) — Actores, Casos de Uso (`CU-`), Reglas de Negocio (`RN-`), Criterios de Aceptación (`CA-`), máquina de estados y diagramas Mermaid.
- [`docs/02-design-system.md`](docs/02-design-system.md) — Identidad Summit en **Modo Dark + Modo Light**, tokens, tipografía, arquitectura mobile-first y los 4 estados obligatorios de pantalla.
- [`docs/decisiones/`](docs/decisiones/) — Architecture Decision Records (ADRs).
- [`docs/progreso.md`](docs/progreso.md) — Bitácora persistente de avance y decisiones.

> **Nota de seguridad (repositorio público):** Nunca commitear credenciales, claves de Supabase/VAPID, listas reales de correos/teléfonos de voluntarios ni documentos privados de dirección.
