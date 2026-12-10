# Bitácora de Progreso — Cripto Conferencia 2026 Ops

## Sesión 1 — 2026-12-10 · Inicio SDD (Checkpoint 1)

### Qué se hizo
- Se inicializó la estructura SDD en `f:/Project/Stellar/CriptoConferencia/criptoconferencia-ops/`.
- Se redactó [`docs/01-spec-funcional.md`](01-spec-funcional.md) incorporando:
  - Especificación base de voluntarios (`Cronogramas 3 tabs`, `Mapa Pabellón Brasil`, `Mi Rol + Checklist + Modal otros roles`, `Playbook 5 Dinámicas + Buzón con switch`, `Directorio`, `FAB Kevin`, `Almuerzos afuera`).
  - Requerimientos críticos del usuario: **Alertas/Emergencias e Incidentes en tiempo real** con multi-respuesta persistente ("Ya voy") y cierre por creador/Admin, **Reasignación y rotación masiva en vivo** con confirmación y feature flag para Capitanes, **5 estados de Presencia (Dentro/Fuera Fexpocruz)** con motivo obligatorio y override Admin, **Autenticación Google OAuth (1ra vez) + PIN 6 dígitos + bloqueo 3 intentos / 3 min**, **PWA + Web Push + sonido/vibración**, y **Modo Dark + Modo Light**.
- Se redactó [`docs/02-design-system.md`](02-design-system.md) alineado 100% con la línea gráfica **Summit (`LINEA_GRAFICA.md`)** en **Dark Mode y Light Mode**.
- Se preparó repositorio público en GitHub bajo la cuenta `BrianKGR01/criptoconferencia-ops`.

### Decisiones cerradas en esta sesión
- `DP-01`: Repositorio público (`BrianKGR01/criptoconferencia-ops`) para despliegue en Vercel Free → prohibido commitear secretos, correos reales o datos confidenciales de Closing Party.
- `DP-02`: Autenticación híbrida: Google OAuth obligatorio en primer ingreso (contra lista blanca) → creación de Nickname + PIN 6 dígitos; re-ingreso táctil con PIN; 3 intentos fallidos bloquean 3 minutos.
- `DP-03`: Supabase se conectará a una cuenta elegida por Kevin antes de crear migraciones en nube.

### Qué sigue (pendiente de aprobación humana de Checkpoint 1)
1. Validación humana de `docs/01-spec-funcional.md` y `docs/02-design-system.md`.
2. **Checkpoint 2:** Redactar `docs/03-spec-tecnica.md` (Next.js App Router + Supabase + RLS + Realtime + Web Push), ADRs en `docs/decisiones/`, y `AGENTS.md` (13 secciones + `CLAUDE.md`).
3. **Checkpoint 3:** Redactar `docs/roadmap.md` con hitos verticales enfocados en llegar listos al sábado 12 de diciembre.

### Bloqueos / Dependencias externas
- **Supabase:** Esperando que Kevin conecte su cuenta/proyecto de Supabase para ejecutar migraciones y probar Realtime/Auth en nube.
