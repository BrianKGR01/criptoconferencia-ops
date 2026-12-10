# ADR-004: Higiene de Repositorio Público y Seguridad con RLS

- **Estado:** Aceptado
- **Fecha:** 2026-12-10
- **Responsable:** Kevin Gómez

## Contexto
El repositorio `BrianKGR01/criptoconferencia-ops` es **público** en GitHub para permitir despliegue gratuito en Vercel Hobby. Sin embargo, el sistema gestiona correos personales, teléfonos, dietas, presencia en tiempo real e incidentes de seguridad del staff.

## Decisión
1. **Cero secretos y cero PII real en Git:** Todas las credenciales (`SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, teléfonos personales, lista real de correos de voluntarios) viven exclusivamente en variables de entorno de Vercel/local (`.env.local` ignorado por Git) y en Supabase Postgres.
2. **Seed seguro:** `supabase/seed.sql` solo contiene datos operativos públicos del evento (zonas `Z1–Z8`, cronograma oficial, dinámicas de marketing, sponsors, speakers e influencers públicos) y nunca correos personales ni notas privadas (prohibida cualquier mención a Closing Party).
3. **RLS obligatorio en todas las tablas:** Ninguna tabla en el esquema `public` se crea sin `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` y políticas explícitas de mínimo privilegio.

## Alternativas descartadas
- **Repositorio privado:** Bloqueaba el plan deseado de despliegue rápido en Vercel Free según preferencia del usuario.
- **Proteger rutas solo en frontend:** Inaceptable; cualquier atacante podría leer el código público y consultar la API de Supabase directamente si faltara RLS.

## Consecuencias
- **Positivas:** Código auditable y desplegable gratis en Vercel sin comprometer datos personales ni integridad operativa.
- **Trade-offs / Riesgos:** Todo desarrollador o agente debe revisar cada commit antes de `git push` para asegurar que no se filtren datos reales.

## Disparador de revisión
Si el proyecto pasa a un repositorio privado empresarial en futuras ediciones.
