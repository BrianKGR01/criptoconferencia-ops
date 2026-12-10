# Cripto Conferencia 2026 — Ops & Voluntarios (PWA)

Aplicación web **Mobile-First + PWA** para la coordinación operativa en tiempo real de los **25–30 voluntarios** y la **gestión de alertas, incidentes y reasignaciones** durante **Cripto Conferencia 2026 (Pabellón Brasil, Fexpocruz — Santa Cruz de la Sierra, Bolivia)**.

Construida bajo **Spec-Driven Development (SDD)** con **Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Supabase (Auth, Postgres, RLS, Realtime) + Web Push (VAPID)** y línea gráfica oficial **Summit (Modo Dark + Modo Light)**.

## Estado del Proyecto (SDD)

- [x] **Checkpoint 1 — Spec Funcional + Design System** (`docs/01-spec-funcional.md`, `docs/02-design-system.md`)
- [x] **Checkpoint 2 — Spec Técnica + Seguridad + ADRs + `AGENTS.md`** (`docs/03-spec-tecnica.md`, `docs/decisiones/`, `AGENTS.md`)
- [x] **Checkpoint 3 — Roadmap por Hitos Verticales** (`docs/roadmap.md`)
- [x] **Hitos 1 a 5 — Implementación completa + Tests Unitarios (16/16) + E2E Móvil (3/3) + Build Producción**

## Módulos Incluidos

1. **Acceso sin fricción (Lista Blanca + PIN táctil de 6 dígitos):** Onboarding rápido de primera vez (Nickname + PIN + restricción alimentaria), re-ingreso por PIN con sesión segura Supabase Auth (`HttpOnly`) y bloqueo servidor de **3 minutos tras 3 intentos fallidos**.
2. **Cronogramas en Vivo (`America/La_Paz`, UTC-4):** Tarjeta automática *"En curso ahora / Siguiente"* y 3 pistas (`Operativo Staff`, `Charlas Escenario Principal`, `Sala de Talleres ~250`) con insignias `PRIORIDAD SPONSOR`.
3. **Mapa Aéreo Interactivo SVG del Pabellón Brasil (`35,85 m × 91,50 m`):** Zoom/paneo táctil, pines `Z1–Z8`, indicador de posición, alertas activas, leyenda de credenciales (**Manilla VIP** vs. **Gafetes General/Talleres**) y Bottom Sheet en vivo.
4. **Control de Presencia (5 estados Dentro/Fuera Fexpocruz):** Check-in de 1 toque (`En puesto`, `En relevo`, `En almuerzo afuera`, `Fuera de Fexpocruz` con motivo obligatorio) sincronizado en Realtime.
5. **Centro de Alertas, Emergencias e Incidentes + Reasignación Masiva:** Alertas con ubicación (`Necesito apoyo YA`, `Apoyo/Relevo`, `Incidente`), atajos 1-toque (*Relevo 5 min*, *Pedir Agua*, *Seguridad*), multi-respuesta visible (`"Ya voy"` / `"En sitio"`), sonido Web Audio + vibración + **Web Push (VAPID)**, respaldo WhatsApp y reasignación masiva 1..N con confirmación `"Entendido"`.
6. **Mi Rol, Playbook de 5 Dinámicas, Directorio y FAB Directo:** Checklist tiqueable en vivo por célula, tanda de almuerzo afuera, modal *"Explorar otros roles (`Z1–Z8`)"*, 5 dinámicas de Marketing (`@cripto_conf` + `@criptoPP1`, doble chance sorteo 18:30), directorio buscable y botón flotante de contacto rápido.
7. **Panel Admin:** KPIs en vivo, avance de tareas por célula, reasignación masiva, override manual de presencia, Reset PIN 1 clic, carga individual/masiva de Whitelist e interruptores en vivo (`captains_can_reassign`, `suggestions_enabled`, teléfonos y restaurante aliado).

---

## Arranque Local

```bash
pnpm install
cp .env.example .env.local
# Completar .env.local con tus credenciales de Supabase y claves VAPID
pnpm dev
```

### Aplicar esquema y datos base en Supabase (si inicializas una BD nueva)

```bash
node scripts/run-sql.mjs supabase/migrations/0001_initial_schema.sql
node scripts/run-sql.mjs supabase/seed.sql
node scripts/run-sql.mjs --seed-admin tu.correo@gmail.com "Nombre Admin"
```

### Validación de calidad

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

---

## Despliegue Rápido en Vercel (Hobby Free)

1. En [vercel.com/new](https://vercel.com/new), importa el repositorio público **`BrianKGR01/criptoconferencia-ops`**.
2. En **Environment Variables** (Production & Preview), agrega exactamente estas 6 variables (tomadas de tu `.env.local` local):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (ej. `mailto:admin@criptoconferencia.net`)
3. Haz clic en **Deploy**. Al abrir la URL de producción, ingresa con tu correo Admin autorizado, crea tu Nickname + PIN de 6 dígitos y carga la lista de voluntarios desde **Panel Admin → Whitelist Correos**.

---

## Mapa de Documentación SDD

- [`AGENTS.md`](AGENTS.md) — Contrato operativo de desarrollo, seguridad, tests y flujo por hitos.
- [`docs/01-spec-funcional.md`](docs/01-spec-funcional.md) — Actores, Casos de Uso (`CU-`), Reglas de Negocio (`RN-`), Criterios de Aceptación (`CA-`) y diagramas.
- [`docs/02-design-system.md`](docs/02-design-system.md) — Identidad Summit en **Modo Dark + Modo Light**, tokens y estados de pantalla.
- [`docs/03-spec-tecnica.md`](docs/03-spec-tecnica.md) — Arquitectura Next.js 16 + Supabase, modelo de datos + RLS y modelo de amenazas.
- [`docs/roadmap.md`](docs/roadmap.md) — 5 Hitos Verticales (`R-1.1` a `R-5.4`).
- [`docs/decisiones/`](docs/decisiones/) — Architecture Decision Records (`ADR-001` a `ADR-004`).
- [`docs/progreso.md`](docs/progreso.md) — Bitácora persistente de avance.

> **Seguridad (repositorio público):** Nunca commitear `.env`, `.env.local`, claves de Supabase/VAPID, listas reales de correos/teléfonos de voluntarios ni documentos privados de dirección.
