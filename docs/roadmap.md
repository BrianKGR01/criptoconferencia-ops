# Roadmap por Hitos Verticales — Cripto Conferencia 2026 Ops

- **Versión:** 2.0 (Hitos 1–5 Implementados y Verificados — Listo para Deploy en Vercel)
- **Fecha:** 2026-12-10
- **Meta operativa:** App PWA 100% funcional en producción (**Vercel + Supabase**) lista para pruebas el viernes 11 y operación en vivo el **sábado 12 de diciembre de 2026**.

**Convención de casillas:** `[ ]` pendiente · `[~]` en curso · `[x]` cerrado con fecha · `[–]` diferido por decisión.  
**Regla de actualización:** Al cerrar cualquier ítem `R-N.M`, marcar `[x] (YYYY-MM-DD)` aquí y registrar el detalle en `docs/progreso.md`.

---

## Resumen de Estado

| Hito | Objetivo Vertical (UI + Lógica + Datos + Tests) | Estado | Meta |
| :--- | :--- | :---: | :---: |
| **Hito 1** | Base Next.js 16 + Design System Dark/Light + Esquema Supabase/RLS + Auth (Lista Blanca + PIN 6 + Bloqueo 3/3min) + Shell PWA | `[x] 2026-12-10` | Jue 10 |
| **Hito 2** | Cronogramas en Vivo (3 tabs UTC-4) + Mapa Aéreo SVG Pabellón Brasil + Presencia (5 estados Dentro/Fuera) + Seed Real | `[x] 2026-12-10` | Jue 10 / Vie 11 |
| **Hito 3** | Alertas/Emergencias e Incidentes en Tiempo Real (Multi-"Ya voy") + Reasignación Masiva + Web Push + Sonido/Vibración | `[x] 2026-12-10` | Vie 11 |
| **Hito 4** | Mi Rol + Tareas Tiqueables + Tanda Almuerzo + Modal Otros Roles + Playbook 5 Dinámicas + Directorio + FAB Kevin | `[x] 2026-12-10` | Vie 11 |
| **Hito 5** | Panel Admin Completo (Whitelist, Reset PIN, Override Presencia, Settings Flags) + Offline Polish + E2E + Deploy Producción | `[x] 2026-12-10` | Vie 11 noche |

---

## Hito 1 — Base, Auth Lista Blanca + PIN 6 + Rate-Limit 3/3min, Dark/Light y Shell PWA

**Criterio de terminado:** Un usuario en lista blanca crea su Nickname + PIN de 6 dígitos en su primer ingreso, entra al Shell Mobile-First (Dark/Light funcionando), cierra sesión y vuelve a entrar con Correo + PIN; 3 fallos bloquean 180 s en servidor. *(Google OAuth diferido `[–]` per `ADR-002` actualizada).*

- `[x]` `(2026-12-10)` `R-1.1` Inicializar proyecto Next.js `16.5.1` + React `19.3.1` + Tailwind `4.3.5` + TypeScript strict + ESLint + Vitest + Playwright con `pnpm-lock.yaml` y `.env.example`.
- `[x]` `(2026-12-10)` `R-1.2` Implementar tokens CSS Summit (**Modo Dark + Modo Light**) de `docs/02-design-system.md`, tipografías Google (`Space Grotesk`, `Plus Jakarta Sans`, `JetBrains Mono`), copiar logos oficiales a `public/logos/` y configurar `manifest.webmanifest` + `public/sw.js` base.
- `[x]` `(2026-12-10)` `R-1.3` Crear y aplicar migración SQL inicial (`supabase/migrations/0001_initial_schema.sql`) con las 17 tablas, constraints, triggers, publicación Realtime y **políticas RLS estrictas**.
- `[x]` `(2026-12-10)` `R-1.4` Implementar `src/lib/auth/` (hashing `scrypt` + `timingSafeEqual`, rate-limit 3 fallos / 180 s en servidor) y endpoints `/api/auth/check-email`, `/api/auth/register-pin`, `/api/auth/pin-login`, `/api/auth/logout`.
- `[x]` `(2026-12-10)` `R-1.5` Implementar pantalla `/login` con teclado táctil de PIN 6 dígitos, flujo de onboarding primer ingreso (Nickname + PIN + Dieta) y temporizador de bloqueo 3 min.
- `[x]` `(2026-12-10)` `R-1.6` Implementar App Shell responsivo (Top Bar con toggle Dark/Light, Bottom Nav 5 tabs en móvil, Sidebar en desktop) con los 4 estados base (`loading`, `empty`, `error`, `ready`).
- `[x]` `(2026-12-10)` `R-1.7` Tests unitarios (Vitest 5/5) y E2E móvil Playwright (2/2: `CA-01.1`, `CA-01.2`, `CA-09.1`) + `typecheck`, `lint` y `next build` en verde.

---

## Hito 2 — Operación Core: Cronogramas en Vivo, Mapa Aéreo SVG y Presencia Dentro/Fuera

**Criterio de terminado:** El voluntario ve en vivo qué bloque está activo (`UTC-4`), navega los 3 cronogramas, explora el mapa táctil del Pabellón Brasil con su pulso de posición y cambia su presencia (Dentro/Fuera con motivo obligatorio) reflejándose en Realtime.

- `[x]` `(2026-12-10)` `R-2.1` Crear `supabase/seed.sql` con datos reales seguros: 8 zonas `Z1–Z8` (Plan Operativo v2.0), 3 cronogramas reales de `criptoconferencia.net` (con `PRIORIDAD SPONSOR` en ATC Red Enlace y Mesa de Pagos), 5 dinámicas de Marketing y Directorio público (sin PII ni datos privados).
- `[x]` `(2026-12-10)` `R-2.2` Implementar módulo **Cronogramas en Vivo** (`CU-05`): motor horario `America/La_Paz (UTC-4)`, tarjeta "Ahora / Siguiente" y 3 pestañas (`Operativo Staff`, `Charlas Escenario`, `Sala de Talleres`).
- `[x]` `(2026-12-10)` `R-2.3` Implementar **Mapa Aéreo Interactivo SVG del Pabellón Brasil** (`CU-06`): zoom/paneo táctil, adaptación Dark/Light, pines `Z1–Z8`, pulso "Tu posición", leyenda `Manilla VIP vs. Gafetes` y Bottom Sheet en vivo con responsables y accesos directos.
- `[x]` `(2026-12-10)` `R-2.4` Implementar **Control de Presencia (5 estados)** (`CU-02`): píldora en Top Bar + Bottom Sheet de 1 toque, Check-in automático en primer `en_puesto`, motivo obligatorio para `fuera_otro`, timestamps de salida/regreso y sincronización Supabase Realtime.
- `[x]` `(2026-12-10)` `R-2.5` Tests unitarios (cálculo bloque activo UTC-4, validación presencia `fuera_otro`) y E2E (`CA-02.1`, `CA-05.1`, `CA-06.1`).

---

## Hito 3 — Tiempo Real Crítico: Alertas/Emergencias, Reasignación Masiva y Web Push

**Criterio de terminado:** Admin lanza alerta con ubicación ("Necesito 2 en Z1"), 2 voluntarios responden "Ya voy" en <2 s con sonido/vibración/Push y todos los ven en camino; la alerta solo cierra por creador o Admin; Admin mueve 3 voluntarios y ve quién confirmó "Entendido".

- `[x]` `(2026-12-10)` `R-3.1` Implementar API y lógica de **Alertas e Incidentes** (`CU-03`): `/api/alerts`, `/api/alerts/[id]/respond`, `/api/alerts/[id]/resolve` con RLS/validación de tipos (`urgent_call`, `support_request`, `incident`) y cierre exclusivo por creador o Admin.
- `[x]` `(2026-12-10)` `R-3.2` Implementar UI de **Centro de Alertas en Vivo**: banner global pulsante, sonido Web Audio + vibración, creación rápida de alerta (ubicación + destino Todos/Célula/Voluntario + cantidad), atajos 1-toque ("Relevo 5 min" / "Agua" / "Seguridad 2 guardias"), multi-respuesta visible ("Ya voy" / "Llegué") y botón respaldo WhatsApp.
- `[x]` `(2026-12-10)` `R-3.3` Integrar **Web Push (VAPID)** en `public/sw.js` + `/api/push/subscribe` + guía breve de activación PWA en Android/iOS.
- `[x]` `(2026-12-10)` `R-3.4` Implementar **Reasignación y Rotación Masiva en Vivo** (`CU-04`): `/api/reassignments` + `/api/reassignments/[id]/confirm`, selector múltiple de voluntarios, notificación inmediata con botón **"Entendido, voy para allá"** y respeto estricto al flag `captains_can_reassign`.
- `[x]` `(2026-12-10)` `R-3.5` Tests unitarios (máquina de estados de alertas, permisos de cierre y de Capitán) y E2E (`CA-03.1`, `CA-03.2`, `CA-04.1`, `CA-04.2`).

---

## Hito 4 — Mi Rol, Tareas Tiqueables, Playbook 5 Dinámicas, Directorio y FAB Contacto

**Criterio de terminado:** Cada voluntario tiquea sus tareas con % en vivo, ve su tanda de almuerzo afuera, consulta otros roles en modal, accede al Playbook de 5 Dinámicas (priorizado para Z6) + Directorio buscable + FAB directo a Kevin/Robson/Seguridad.

- `[x]` `(2026-12-10)` `R-4.1` Implementar **Mi Rol + Checklist Tiqueable + Tanda de Almuerzo** (`CU-07`) y el modal **"Explorar otros roles (`Z1–Z8`)"**.
- `[x]` `(2026-12-10)` `R-4.2` Implementar **Dinámicas de Marketing y Redes** (`CU-08`): priorización automática para rol `Z6`, las 5 dinámicas oficiales (Sorteo Doble Chance, Letreros Cripto-Camba, Combo Networking+Foto, Micro-entrevistas 15s, Minuto Foto 10:00/15:00) y buzón de sugerencias condicionado a `app_settings.suggestions_enabled`.
- `[x]` `(2026-12-10)` `R-4.3` Implementar **Directorio de Bolsillo** (`CU-09`) con búsqueda instantánea y filtros (`Sponsors`, `Speakers`, `Influencers`, `Comunidades`, `Almuerzo`).
- `[x]` `(2026-12-10)` `R-4.4` Implementar **FAB Contacto Directo** (`CU-10`): WhatsApp prellenado a Kevin, llamada a Kevin, contacto Robson y tarjeta rápida de Seguridad (2 guardias).
- `[x]` `(2026-12-10)` `R-4.5` Tests unitarios y E2E (`CA-07.1`, `CA-08.1`).

---

## Hito 5 — Panel Admin Completo, Resiliencia Offline y Lanzamiento a Producción

**Criterio de terminado:** Kevin gestiona toda la operación desde un solo tablero (altas masivas de correos, reset PIN, override de presencia, tandas de almuerzo, toggles globales), pasa toda la suite de calidad y queda desplegado en producción en Vercel + Supabase.

- `[x]` `(2026-12-10)` `R-5.1` Implementar **Panel de Administración Global** (`CU-11`): KPIs en vivo (Llegados, Dentro/Fuera, Alertas, % Tareas por célula), CRUD + carga rápida de lista blanca, Reset PIN en 1 clic, Override manual de presencia y gestión de tandas de almuerzo/dietas.
- `[x]` `(2026-12-10)` `R-5.2` Implementar pestaña **Configuración Admin**: toggles persistentes en tiempo real para `suggestions_enabled`, `captains_can_reassign` y edición rápida de contactos/restaurante aliado/seguridad.
- `[x]` `(2026-12-10)` `R-5.3` Resiliencia offline en Fexpocruz: caché PWA de solo lectura (mapa, cronograma, directorio, mi rol) + indicador/reconexión Realtime.
- `[x]` `(2026-12-10)` `R-5.4` Auditoría final de seguridad (repo público libre de secretos/PII, RLS revisado, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e` en verde) y runbook de despliegue en Vercel Hobby Free + Supabase listo en `README.md`.

---

## Anexo de Decisiones (`DP-` / `DEC-`)

| ID | Decisión | Disparador de revisión |
| :--- | :--- | :--- |
| `DP-01` | Repositorio público `BrianKGR01/criptoconferencia-ops` para despliegue en Vercel Free; cero secretos/PII en Git. | Migración a plan Pro privado. |
| `DP-02` | Login híbrido: Google OAuth en 1ra vez contra lista blanca → Nickname + PIN 6 dígitos; 3 fallos bloquean 180 s. | Voluntario sin cuenta Google. |
| `DP-03` | Alertas multi-respuesta persistentes cerradas solo por creador o Admin; Web Push VAPID + sonido/vibración in-app. | Más de 200 conexiones Realtime simultáneas. |
| `DP-04` | Reasignación de Capitanes apagada por defecto (`captains_can_reassign = false`), activable en vivo desde Configuración Admin. | Cambio de estructura de mando el día del evento. |
| `DEC-01` | Esperar a que Kevin conecte su cuenta/proyecto de Supabase antes de ejecutar migraciones remotas; mientras tanto se puede validar todo en local y preparar migraciones SQL versionadas. | Confirmación del Project ID / env vars de Supabase por parte de Kevin. |
