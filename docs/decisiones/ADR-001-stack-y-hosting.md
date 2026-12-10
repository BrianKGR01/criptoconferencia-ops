# ADR-001: Stack Tecnológico y Hosting ($0/mes)

- **Estado:** Aceptado
- **Fecha:** 2026-12-10
- **Responsable:** Kevin Gómez (con soporte de arquitectura IA)

## Contexto
Se requiere desplegar en menos de 48 horas (antes del sábado 12 de diciembre de 2026) una aplicación web Mobile-First PWA con tiempo real, autenticación segura y panel de administración para 25–30 voluntarios, con presupuesto $0 USD/mes y despliegue continuo desde un repositorio público de GitHub.

## Decisión
Adoptar **Next.js `16.5.1` (App Router) + React `19.3.1` + TypeScript strict + Tailwind CSS `4.3.5` + Zod `4.6.7`** desplegado en **Vercel Hobby Free**, respaldado por **Supabase Free** (PostgreSQL + Auth + Realtime) y **pnpm `12.16.1`** sobre **Node `22.23.1` LTS**.

## Alternativas descartadas
- **SPA pura (Vite + React) sin backend:** No permite proteger de forma segura el hash de PIN, el rate-limit anti-fuerza bruta ni las claves privadas VAPID de Web Push.
- **VPS / Docker propio:** Mayor tiempo de configuración y riesgo operativo innecesario a 48 horas del evento.
- **Firebase:** El usuario confirmó expresamente Supabase como backend preferido y PostgreSQL con RLS ofrece integridad relacional superior para alertas, respuestas concurrentes y reasignaciones.

## Consecuencias
- **Positivas:** Costo $0/mes, despliegues preview automáticos por rama en Vercel, tipado de punta a punta y ecosistema ampliamente documentado.
- **Trade-offs / Riesgos:** El plan Free de Supabase pausa proyectos tras 7 días de inactividad (irrelevante durante el evento; se mitiga con backups post-evento si se reutiliza en futuras ediciones).

## Disparador de revisión
Si el sistema escala a >150 usuarios concurrentes simultáneos en futuras ediciones o requiere SLA empresarial dedicado.
