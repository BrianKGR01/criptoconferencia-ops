# Bitácora de Progreso — Cripto Conferencia 2026 Ops

## Sesión 1 — 2026-12-10 · Checkpoints 1–3 + Hitos 1 a 5 Completados y Verificados

### Qué se hizo
- **Checkpoints 1, 2 y 3:** Aprobados y commiteados en `main`.
- **Delta SDD (`ADR-002` actualizada):** Google OAuth diferido (`[–]`) por velocidad operativa rumbo al sábado 12; acceso directo por Lista Blanca de correos → Onboarding Nickname + PIN 6 dígitos (`scrypt`) → sesión oficial Supabase Auth (`HttpOnly`) + bloqueo 3 fallos / 180 s.
- **Hito 1 (`feat/hito-1-base-auth-pwa`) — COMPLETADO Y MERGEADO (`a495cc1`):**
  - Next.js `16.5.1` + React `19.3.1` + Tailwind `4.3.5` + TypeScript strict + Vitest `5.1.2` + Playwright `1.65.2`.
  - Migración `supabase/migrations/0001_initial_schema.sql` aplicada en vivo en Supabase (`qksconzvymtqbgwgeljo`) con las 17 tablas, triggers, RLS estricto y Realtime + admin inicial habilitado en `whitelist_entries`.
  - Design System Summit Dark & Light (`globals.css`), `ThemeToggle`, `StateView`, `manifest.webmanifest`, `public/sw.js` y logos oficiales en `public/logos/`.
  - Auth completo (`/api/auth/*`, `src/proxy.ts`, `/login` con teclado táctil PIN 6 dígitos).
- **Hitos 2, 3, 4 y 5 (`feat/hito-2-to-5-full-ops`) — COMPLETADOS Y VERIFICADOS:**
  - **Seed Real (`supabase/seed.sql`) aplicado en vivo:** 8 zonas `Z1–Z8` (Plan Operativo v2.0 con `Manilla VIP` vs `Gafetes General/Talleres`), 5 dinámicas de Marketing (`D1–D5`), 45 bloques reales en 3 pistas (`Operativo Staff`, `Charlas Escenario Principal`, `Sala de Talleres ~250`), 27 entradas en Directorio de Bolsillo y 40 tareas tiqueables por célula.
  - **Hito 2:** Motor horario Bolivia `America/La_Paz (UTC-4)`, Cronogramas en Vivo (3 tabs + `PRIORIDAD SPONSOR`), Mapa Aéreo SVG Interactivo del Pabellón Brasil con zoom táctil y Bottom Sheet en vivo, y Control de Presencia 5 estados (Dentro/Fuera Fexpocruz con motivo obligatorio en `fuera_otro` + check-in 1 toque).
  - **Hito 3:** Centro de Alertas/Emergencias e Incidentes en Tiempo Real (`urgent_call`, `support_request`, `incident`, atajos 1-toque Relevo/Agua/Seguridad, multi-respuesta `"Ya voy"` / `"En sitio"`, cierre exclusivo creador/Admin, fallback WhatsApp), Reasignación Masiva (1..N voluntarios con confirmación `"Entendido"` y permiso condicional de Capitanes vía `captains_can_reassign`), Web Push VAPID (`/api/push/subscribe`, `src/lib/push/sender.ts`) + sonido Web Audio y vibración in-app.
  - **Hito 4:** Mi Rol + Checklist tiqueable en vivo + Tanda de almuerzo afuera (sin ingresar comida a Fexpocruz) + Modal "Explorar otros roles (`Z1–Z8`)" + Herramienta de reasignación de Capitán (cuando el flag está activo), Playbook 5 Dinámicas de Marketing (`@cripto_conf` + `@criptoPP1`, doble chance sorteo 18:30, buzón sugerencias), Directorio buscable con filtros y FAB Contacto Directo (WhatsApp/Llamada Kevin, Robson, Seguridad).
  - **Hito 5:** Panel Admin completo (KPIs en vivo, alerta visual de voluntarios `fuera_otro`, barras de cumplimiento por célula, reasignación masiva 1..N, override manual de presencia, Reset PIN 1 clic, CRUD + pegado masivo de Whitelist, interruptores `captains_can_reassign` y `suggestions_enabled`, teléfonos/restaurante aliado) + Snapshot offline `localStorage` + indicador Realtime `En vivo / Reconectando / Sin señal`.
  - **Verificación completa en verde:**
    - `pnpm typecheck`: 0 errores
    - `pnpm lint`: 0 errores, 0 warnings
    - `pnpm test`: **16/16** unit tests (Vitest: auth + reloj UTC-4 + presencia + alertas + permisos Capitán)
    - `pnpm build`: **OK** (18 rutas + Proxy Middleware)
    - `pnpm test:e2e`: **3/3** Playwright móvil (`390×844` Edge Chromium contra Supabase real, con limpieza automática posterior)
    - Base de datos live limpia: solo el Admin inicial en `whitelist_entries` + seed oficial cargado, cero registros de prueba residuales.

### Qué sigue
- Revisión manual por Kevin en local (`pnpm dev`) o despliegue inmediato en **Vercel Hobby Free** importando `BrianKGR01/criptoconferencia-ops` con las variables documentadas en `README.md`.
- Cargar lista real de correos de los 25–30 voluntarios desde **Panel Admin → Whitelist Correos** (pegado masivo) y configurar teléfonos de Kevin/Robson y restaurante aliado en **Panel Admin → Configuración**.
- Opcional futuro: activar Google OAuth en Supabase si se decide agregarlo más adelante (`ADR-002`).

### Bloqueos / Notas
- Ninguno. Repositorio público auditado: cero secretos, cero PII real, cero referencias privadas.


---

## Sesión 2 — 2026-12-10 · Rediseño Integral v2 (Summit Neobrutalism, PIN Directo, Mapa 2D/3D, CMS Storage y Datos Demo)

### Qué se cambió a partir de la revisión real en móvil y web
- **Login PIN-first en cualquier dispositivo:** La pantalla `/login` abre directamente en el teclado táctil de 6 dígitos (`pin_fingerprint` HMAC-SHA256 + verificación `scrypt`, con auto-backfill para cuentas previas); abajo queda el acceso de primera vez por correo autorizado.
- **Summit Neobrutalism (Modo Dark & Light) + Desktop Command Center:** Eliminada la "sopa de cards"; reemplazada por línea de tiempo editorial con riel vertical izquierdo, listas estructuradas, bordes de tinta 2px y sombras offset. Sidebar desktop fija (`h-screen sticky top-0`) y Top Bar con **ThemeToggle + Logout + Alertas + Presencia** siempre visibles tanto en web como en móvil. Eliminados los banners intrusivos que ocupaban todas las pantallas.
- **Mapa Interactivo Reutilizable (`PabellonMapCanvas`):** Componente independiente (`mode="view" | "pick" | "focus"`) con paleta nativa **Dark Blueprint** y **Light Architectural Paper**, zoom por rueda del mouse / pellizco táctil / doble clic, arrastre 1:1, **auto-zoom animado** al tocar cualquier área, vista **2D / 3D Perspectiva**, **Pantalla Completa** y tarjeta de **Google Maps (Pabellón Brasil, Fexpocruz)** arriba.
- **Alertas con Prioridades + Detalle Completo + Pin Exacto en Mapa:** Niveles `CRÍTICA / ALTA / MEDIA / BAJA`, selector de punto exacto en el plano al emitir alerta y vista de detalle completa con mapa enfocado, cobertura y lista de voluntarios respondiendo.
- **Contenido Enriquecido + Fotos (Supabase Storage `event-media`) + Admin CMS:** Migración `0002_rich_content_and_priority.sql` aplicada en vivo + endpoints `/api/admin/upload` y `/api/admin/content` + pestaña destacada **Editar Contenido** en Panel Admin + modales de detalle al hacer clic en cualquier bloque del cronograma, dinámica o entrada del directorio.
- **Terminología clara:** Reemplazado "Células" por **"Áreas / Equipos"** en toda la interfaz.
- **Escenario Demo Live (`scripts/seed-demo.mjs`):** Aplicado en vivo con 12 voluntarios simulados en `Z1–Z8` (PINs `100001–100012`), estados variados Dentro/Fuera, 4 alertas con pines en mapa, reasignaciones, tareas y sugerencias; reversible con `node scripts/seed-demo.mjs --reset`.
