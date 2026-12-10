# ADR-002: Autenticación por Lista Blanca + PIN 6 Dígitos + Bloqueo 3/3min (Google OAuth Diferido)

- **Estado:** Aceptado (Actualizado 2026-12-10)
- **Fecha:** 2026-12-10
- **Responsable:** Kevin Gómez

## Contexto
A 48 horas del evento, configurar y publicar una app OAuth en Google Cloud agrega fricción y tiempo sin aporte crítico frente a una lista cerrada de 25–30 voluntarios gestionada directamente por el Administrador.

## Decisión
1. **Validación directa por Lista Blanca:** `POST /api/auth/check-email` verifica `auth_rate_limits` (IP + correo) y consulta `whitelist_entries` en servidor.
2. **Primer ingreso (Onboarding sin fricción):** Si el correo está en lista blanca y aún no tiene PIN configurado, `POST /api/auth/register-pin` crea/vincula el usuario en Supabase Auth (`admin.createUser` con `email_confirm: true`), crea/sincroniza `profiles`, guarda el hash `crypto.scrypt` del PIN de 6 dígitos (sal aleatoria de 16 bytes) en `user_pins` (tabla sin acceso RLS desde cliente) y emite sesión real de Supabase SSR (`generateLink` + `verifyOtp`).
3. **Re-ingreso rápido por PIN:** `POST /api/auth/pin-login` valida `auth_rate_limits`, compara el PIN con `crypto.timingSafeEqual` y emite sesión oficial Supabase SSR (`HttpOnly`), manteniendo RLS y Realtime 100% nativos.
4. **Bloqueo anti-fuerza bruta:** Al acumular **3 fallos consecutivos** (correos no autorizados o PIN incorrecto), el servidor bloquea nuevos intentos por **180 segundos (3 minutos)** con contador regresivo en UI.
5. **Google OAuth:** Diferido (`[–]`) como mejora opcional post-evento; la arquitectura de Supabase Auth ya queda preparada para activarlo sin reescribir RLS ni perfiles.

## Alternativas descartadas
- **Google OAuth obligatorio en MVP:** Requiere configuración externa y publicación en Google Cloud Console en contrarreloj.
- **JWT propio paralelo:** Rompe `auth.uid()` nativo en Postgres RLS y Realtime.

## Consecuencias
- **Positivas:** Despliegue inmediato sin dependencias de Google Cloud, cero fricción para voluntarios y seguridad real respaldada por Supabase Auth + RLS + rate-limit server-side.
- **Trade-offs / Riesgos:** Un externo que conociera un correo de lista blanca antes de que el voluntario entre por primera vez podría intentar crear su PIN; se mitiga cargando correos justo antes de la reunión/briefing y permitiendo al Admin ejecutar **Reset PIN** en 1 clic.

## Disparador de revisión
Si se habilita Google OAuth en Supabase Dashboard antes del evento o para la edición 2027.
