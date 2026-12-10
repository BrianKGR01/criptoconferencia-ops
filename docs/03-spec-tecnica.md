# Especificación Técnica — Cripto Conferencia 2026 Ops & Voluntarios

- **Versión:** 1.0 (Checkpoint 2 — Pendiente de validación humana)
- **Fecha:** 2026-12-10
- **Fuentes de verdad previas:** [`docs/01-spec-funcional.md`](01-spec-funcional.md) y [`docs/02-design-system.md`](02-design-system.md)

---

## 1. Las 5 Preguntas Obligatorias (SDD Fase 2)

| Pregunta | Respuesta Verificada |
| :--- | :--- |
| **1. ¿En qué se desarrolla?** | **Next.js `16.5.1`** (App Router) + **React `19.3.1`** + **TypeScript strict** + **Tailwind CSS `4.3.5`** + **Supabase** (`@supabase/supabase-js@2.120.0`, `@supabase/ssr@0.12.7`) + **Zod `4.6.7`** + **lucide-react `1.89.0`** + **web-push `4.0.0`**. Tests: **Vitest `5.1.2`** + **Playwright `1.65.2`**. Gestor: **pnpm `12.16.1`** sobre **Node `22.23.1` LTS** con `pnpm-lock.yaml`. |
| **2. ¿Dónde vive?** | **Frontend + API Route Handlers:** Vercel (plan Hobby Free conectado al repo público `BrianKGR01/criptoconferencia-ops`). **Base de datos, Auth y Realtime:** Supabase (plan Free, proyecto que conectará Kevin). |
| **3. ¿Qué tan seguro es?** | Alto para alcance operativo: **Row Level Security (RLS)** obligatorio en todas las tablas de Postgres; cero registro abierto (solo lista blanca); Google OAuth en 1er ingreso; PIN de 6 dígitos hasheado con `crypto.scrypt` + sal aleatoria en tabla server-only; bloqueo anti-fuerza bruta en servidor (**3 intentos / 180 s**); cero secretos ni PII real en el repositorio público. |
| **4. ¿Cuántos usuarios/concurrencia aguanta?** | Alcance real: **25–30 voluntarios** (~35–50 conexiones WebSocket pico simultáneas). Supabase Free soporta hasta **200 conexiones Realtime simultáneas**, **500 MB DB** y **50.000 MAU**; Vercel Free soporta **100 GB/mes**. Margen de holgura > **4×** sobre la carga máxima del sábado. |
| **5. ¿Cuánto cuesta por mes?** | **$0 USD / mes** (100% cubierto por Vercel Hobby Free + Supabase Free + Web Push VAPID nativo sin servicios pagos de terceros). |

---

## 2. Arquitectura General

```mermaid
flowchart TB
    subgraph CLIENT [Celular / Navegador PWA]
        UI[Next.js App Router UI<br/>Summit Dark & Light]
        SW[Service Worker PWA<br/>Cache estático + Web Push]
        RT[Supabase Realtime Client<br/>Alertas · Presencia · Reasignaciones]
    end

    subgraph VERCEL [Vercel Serverless]
        MW[Middleware / Proxy<br/>Protección de rutas y sesión]
        API[Route Handlers Next.js<br/>/api/auth/* · /api/alerts/* · /api/admin/* · /api/push/*]
        ZOD[Validación Zod 4 en fronteras]
    end

    subgraph SUPA [Supabase Managed]
        AUTH[Supabase Auth<br/>Google OAuth + Sesiones HttpOnly]
        DB[(PostgreSQL + RLS Estricto)]
        REAL[Supabase Realtime<br/>Postgres Changes]
    end

    UI --> MW --> API --> ZOD --> DB
    UI <--> AUTH
    RT <--> REAL <--> DB
    API -.->|VAPID Web Push| SW
```

### Principios de Arquitectura
1. **Validación en doble frontera:** Todo payload que entra a Route Handlers o Server Actions se valida con **Zod 4** antes de tocar la base de datos.
2. **Mínimo privilegio en Supabase:** El cliente de navegador usa exclusivamente `NEXT_PUBLIC_SUPABASE_ANON_KEY` (sujeto a **RLS**). `SUPABASE_SERVICE_ROLE_KEY` vive **únicamente en servidor** (Route Handlers de auth PIN, rate-limit, reset de PIN y envío Web Push) y jamás se expone al bundle cliente.
3. **Resiliencia en Fexpocruz (red saturada):**
   - Service Worker cachea el shell de la app, los logos y el último snapshot de cronograma/mapa/directorio en `localStorage`/Cache API para lectura offline instantánea.
   - Indicador en Top Bar de estado WebSocket (`En vivo` / `Reconectando...`) con resincronización automática al reconectar.

---

## 3. Diseño de Autenticación Híbrida (Google OAuth + PIN 6 Dígitos + Rate Limit)

Ver detalle completo en [`docs/decisiones/ADR-002-auth-google-pin-ratelimit.md`](decisiones/ADR-002-auth-google-pin-ratelimit.md).

1. **Primer ingreso (Google OAuth):**
   - El cliente inicia `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/auth/callback' } })`.
   - `/auth/callback` (servidor) intercambia el código por sesión, verifica `auth_rate_limits` por IP/correo y busca el correo (en minúsculas) en `whitelist_entries`.
   - **Si NO está en lista blanca:** revoca la sesión (`signOut()`), registra intento fallido en `auth_rate_limits` (al llegar a 3 → bloquea `locked_until = now() + 180s`) y redirige a `/login?error=not_whitelisted`.
   - **Si SÍ está en lista blanca:** crea/sincroniza `profiles` con rol/célula/turno de la lista blanca y limpia el contador de fallos. Si `onboarding_completed = false`, redirige a `/onboarding`.
2. **Onboarding (`/onboarding`):**
   - Usuario define `nickname` único (`^[a-zA-Z0-9_]{3,20}$`), `pin` de 6 dígitos (`^\d{6}$`) y confirmación.
   - `POST /api/auth/onboarding` guarda `scrypt(pin, randomSalt16)` en `user_pins` (tabla sin acceso RLS desde cliente) y marca `profiles.onboarding_completed = true`.
3. **Re-ingreso rápido (Correo + PIN 6 dígitos):**
   - `POST /api/auth/pin-login` valida entrada con Zod, comprueba `auth_rate_limits` (clave por `ip_hash` y por `email`). Si está bloqueado devuelve `429 Too Many Requests` con `retry_after_seconds`.
   - Compara el PIN con `crypto.timingSafeEqual` contra `user_pins.pin_hash`.
   - Si falla: incrementa `failed_attempts`; si `>= 3`, fija `locked_until = now() + interval '3 minutes'` y responde `429` o `401` con intentos restantes.
   - Si es válido: limpia `auth_rate_limits`, genera sesión real de Supabase Auth en servidor mediante `admin.auth.admin.generateLink({ type: 'magiclink', email })` + `serverClient.auth.verifyOtp({ token_hash, type: 'magiclink' })` y establece las cookies `HttpOnly` oficiales de Supabase SSR.
4. **Reset de PIN por Admin:** `POST /api/admin/reset-pin` elimina el hash en `user_pins` y marca `reset_required = true` / `onboarding_completed = false` (sin tocar tareas ni historial del voluntario).

---

## 4. Modelo de Datos PostgreSQL (Supabase)

Todas las fechas/horas se guardan en `timestamptz` (UTC) y se formatean en UI a `America/La_Paz` (`UTC-4`).

### 4.1 Tablas Principales

| Tabla | Propósito | Acceso RLS |
| :--- | :--- | :--- |
| `app_settings` | Singleton (`id = 1`): `suggestions_enabled`, `captains_can_reassign`, `event_date`, `contact_kevin_phone`, `contact_robson_phone`, `restaurant_name`, `restaurant_maps_url` | `SELECT`: autenticados · `UPDATE`: solo `admin` |
| `zones` | Catálogo `Z1`–`Z8` (`id`, `name`, `color_hex`, `location`, `staff_target`, `golden_rule`, `access_rule`, `sort_order`) | `SELECT`: autenticados · `WRITE`: solo `admin` |
| `whitelist_entries` | Lista blanca precargada (`email` PK lower, `full_name`, `assigned_role`, `assigned_zone_id`, `shift`, `is_captain`, `is_ticketeg_trained`, `has_car`, `attends_friday`, `arrives_early`, `diet_note`, `lunch_batch`, `lunch_relief_note`, `active`) | `ALL`: solo `admin` (lectura de validación vía Service Role en servidor) |
| `profiles` | Perfil operativo (`id` PK FK `auth.users`, `email` unique, `nickname` unique, `full_name`, `role`, `zone_id`, `shift`, `is_captain`, `is_ticketeg_trained`, `has_car`, `diet_note`, `lunch_batch`, `lunch_relief_note`, `presence_status`, `presence_reason`, `checked_in_at`, `left_venue_at`, `returned_venue_at`, `onboarding_completed`, `updated_at`) | `SELECT`: autenticados (campos operativos) · `UPDATE` propio: solo `presence_*`, `diet_note` · `UPDATE` terceros: solo `admin` (o `capitan` en su célula si `captains_can_reassign = true` vía RPC) |
| `user_pins` | Hash `scrypt` del PIN (`user_id` PK FK `auth.users`, `pin_hash`, `pin_salt`, `reset_required`, `updated_at`) | **RLS bloqueado (cero políticas públicas)** — acceso exclusivo Service Role |
| `auth_rate_limits` | Bloqueo anti-fuerza bruta (`rate_key` PK, `failed_attempts`, `locked_until`, `updated_at`) | **RLS bloqueado** — acceso exclusivo Service Role |
| `alerts` | Alertas e incidentes (`id` uuid, `alert_type`, `incident_category`, `status`, `created_by`, `target_scope`, `target_zone_id`, `target_user_id`, `location_zone_id`, `location_text`, `needed_count`, `message`, `resolved_by`, `resolved_at`, `resolution_note`, `created_at`) | `SELECT`: autenticados · `INSERT`: autenticados según tipo (`urgent_call` solo `admin`/`capitan`) · `UPDATE` (`status='resuelta'`): solo `created_by` o `admin` |
| `alert_responses` | Respuestas multi-voluntario (`alert_id`, `user_id`, `response_status` `en_camino\|en_sitio`, `responded_at`, `arrived_at`, PK `(alert_id, user_id)`) | `SELECT`: autenticados · `INSERT/UPDATE`: solo propio `user_id` mientras alerta no esté `resuelta` |
| `reassignments` | Historial y confirmación de rotaciones (`id`, `user_id`, `from_zone_id`, `to_zone_id`, `from_shift`, `to_shift`, `note`, `reassigned_by`, `confirmed_at`, `created_at`) | `SELECT`: propio `user_id`, su `capitan` o `admin` · `INSERT`: `admin` (o `capitan` si flag activo y misma célula) · `UPDATE` (`confirmed_at`): solo propio `user_id` |
| `task_templates` | Tareas por célula y fase (`id`, `zone_id`, `phase`, `title`, `description`, `sort_order`) | `SELECT`: autenticados · `WRITE`: solo `admin` |
| `task_completions` | Tiqueo por voluntario (`user_id`, `task_template_id`, `completed_at`, PK compuesta) | `SELECT`: autenticados · `INSERT/DELETE`: propio `user_id` o `admin` |
| `schedule_items` | 3 cronogramas (`id`, `track` `staff\|main_stage\|workshops`, `event_day`, `start_at`, `end_at`, `title`, `speaker`, `org`, `category`, `is_sponsor_priority`, `notes`, `sort_order`) | `SELECT`: autenticados · `WRITE`: solo `admin` |
| `dynamics` | 5 dinámicas oficiales de Marketing (`id`, `code`, `title`, `badge`, `description`, `props_json`, `sort_order`, `active`) | `SELECT`: autenticados · `WRITE`: solo `admin` |
| `dynamic_suggestions` | Buzón de ideas (`id`, `user_id`, `title`, `description`, `status`, `created_at`) | `SELECT`: autenticados · `INSERT`: autenticados **solo si `app_settings.suggestions_enabled = true`** · `UPDATE/DELETE`: `admin` |
| `directory_entries` | Sponsors, Speakers, Influencers, Comunidades y Logística (`id`, `category`, `name`, `subtitle`, `zone_id`, `stand_code`, `summary`, `highlight`, `social_handle`, `sort_order`) | `SELECT`: autenticados · `WRITE`: solo `admin` |
| `push_subscriptions` | Suscripciones Web Push (`id`, `user_id`, `endpoint` unique, `p256dh`, `auth`, `created_at`) | `SELECT/INSERT/DELETE`: propio `user_id` (envío desde Service Role) |
| `audit_logs` | Registro inmutable de acciones críticas (`id`, `actor_id`, `action`, `entity_type`, `entity_id`, `payload`, `created_at`) | `SELECT`: solo `admin` · `INSERT`: servidor / triggers |

### 4.2 Tablas habilitadas en Supabase Realtime (`supabase_realtime` publication)
- `alerts`
- `alert_responses`
- `reassignments`
- `profiles` (presencia, zona y turno en vivo)
- `task_completions`
- `app_settings`

---

## 5. Contratos de API (Route Handlers en Next.js)

| Endpoint | Método | Validación / Seguridad | Función |
| :--- | :--- | :--- | :--- |
| `/auth/callback` | `GET` | Google OAuth + Whitelist + Rate Limit | Verifica correo autorizado, crea/sincroniza perfil, redirige a `/onboarding` o `/` |
| `/api/auth/onboarding` | `POST` | Sesión válida + Zod (`nickname`, `pin`) | Guarda hash `scrypt` del PIN y completa onboarding |
| `/api/auth/pin-login` | `POST` | Zod (`email`, `pin`) + Rate Limit 3/180s | Verifica PIN y emite sesión oficial Supabase SSR |
| `/api/presence` | `PATCH` | Sesión + Zod (motivo obligatorio si `fuera_otro`) | Actualiza presencia propia (o de tercero si `admin`) + auditoría |
| `/api/alerts` | `POST` | Sesión + RBAC por tipo + Zod | Crea alerta y dispara Web Push asíncrono a destinatarios |
| `/api/alerts/[id]/respond` | `POST` | Sesión + alerta no resuelta | Registra/actualiza `"Ya voy"` / `"En sitio"` y pasa alerta a `en_atencion` |
| `/api/alerts/[id]/resolve` | `POST` | Solo `created_by` o `admin` | Marca alerta `resuelta` con nota opcional |
| `/api/reassignments` | `POST` | `admin` o (`capitan` si flag activo y su célula) | Reasignación masiva atómica (transacción) + Web Push a movidos |
| `/api/reassignments/[id]/confirm` | `POST` | Solo `user_id` afectado | Marca `confirmed_at = now()` |
| `/api/push/subscribe` | `POST/DELETE` | Sesión + Zod | Guarda/elimina suscripción Web Push del dispositivo |
| `/api/admin/whitelist` | `GET/POST/PATCH/DELETE` | Solo `admin` | Gestión individual o masiva de correos y roles |
| `/api/admin/reset-pin` | `POST` | Solo `admin` | Invalida PIN de un voluntario y exige re-configuración |

---

## 6. Mini Modelo de Amenazas y Mitigaciones

| Amenaza | Impacto | Mitigación Concreta |
| :--- | :--- | :--- |
| **Fuerza bruta sobre PIN de 6 dígitos o enumeración de correos** | Acceso no autorizado de externos a alertas/operación | Rate limit estricto en servidor (`auth_rate_limits`): 3 fallos → bloqueo 180 s por IP y por correo; mensajes genéricos; PIN hasheado con `scrypt` + `timingSafeEqual`. |
| **Exposición de secretos o PII en repositorio público** | Filtración de claves Supabase/VAPID o teléfonos personales | `.gitignore` estricto + `.env.example` sin valores reales + prohibición dura en `AGENTS.md` + datos reales solo en Supabase con RLS + CI check de secretos. |
| **Escalada de privilegios desde cliente (modificar rol o cerrar alertas ajenas)** | Caos operativo en piso | RLS estricto en Postgres (no solo ocultar botones en UI) + verificación de rol desde `profiles` en servidor; usuarios nunca pueden auto-editar su `role` ni `zone_id`. |
| **Voluntario crea sugerencias con el buzón apagado o Capitán reasigna sin permiso** | Ruido operativo o desorden de puestos | Políticas RLS y Route Handlers consultan directamente `app_settings.suggestions_enabled` y `app_settings.captains_can_reassign`. |
| **Caída de señal móvil dentro del Pabellón Brasil** | Voluntario sin acceso a mapa/horarios | PWA con Service Worker + caché de lectura offline + indicador visual de reconexión + botón de respaldo WhatsApp en alertas y FAB. |

---

## 7. Estructura de Carpetas del Código (`src/`)

```text
criptoconferencia-ops/
├── AGENTS.md
├── CLAUDE.md
├── docs/
│   ├── 01-spec-funcional.md
│   ├── 02-design-system.md
│   ├── 03-spec-tecnica.md
│   ├── roadmap.md
│   ├── progreso.md
│   └── decisiones/
│       ├── _plantilla.md
│       ├── ADR-001-stack-y-hosting.md
│       ├── ADR-002-auth-google-pin-ratelimit.md
│       ├── ADR-003-realtime-alertas-y-webpush.md
│       └── ADR-004-seguridad-repo-publico-y-rls.md
├── public/
│   ├── icons/                 # Iconos PWA derivados del isotipo oficial
│   ├── logos/                 # Logos oficiales Summit (dark/light/isotipo)
│   ├── manifest.webmanifest
│   └── sw.js                  # Service Worker PWA + Web Push
├── supabase/
│   ├── migrations/            # SQL versionado (esquema + RLS + triggers)
│   └── seed.sql               # Datos reales públicos (zonas, cronograma, dinámicas, directorio)
├── src/
│   ├── app/                   # Next.js App Router (páginas + /api/* + /auth/callback)
│   ├── components/            # UI reutilizable basada en tokens Design System
│   ├── features/              # Módulos por dominio (auth, presence, alerts, map, schedule, tasks, marketing, directory, admin)
│   └── lib/                   # Supabase clients, Zod schemas, crypto PIN, timezone UTC-4, push sender
└── tests/
    ├── unit/                  # Vitest (reglas de negocio, rate-limit, horarios, PIN crypto, permisos)
    └── e2e/                   # Playwright (flujos completos por CA-)
```
