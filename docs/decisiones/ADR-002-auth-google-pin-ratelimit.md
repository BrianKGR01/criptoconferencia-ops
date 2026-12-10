# ADR-002: Autenticación Híbrida (Google OAuth + PIN 6 Dígitos + Bloqueo 3/3min)

- **Estado:** Aceptado
- **Fecha:** 2026-12-10
- **Responsable:** Kevin Gómez

## Contexto
El día del evento los voluntarios necesitan entrar rápido con una mano (PIN táctil de 6 dígitos), pero el primer acceso debe validar de forma fiable la identidad del correo pre-autorizado en lista blanca usando Google OAuth, manteniendo seguridad real en base de datos (RLS) y protección contra intentos repetidos con correos no autorizados o PINs falsos.

## Decisión
1. **Primer ingreso:** Google OAuth vía Supabase Auth → validación server-side en `/auth/callback` contra `whitelist_entries` → onboarding obligatorio para elegir `nickname` y `PIN` de 6 dígitos.
2. **Almacenamiento del PIN:** Hash `crypto.scrypt` con sal aleatoria de 16 bytes en tabla `user_pins` (bloqueada por RLS a clientes; acceso solo desde Route Handlers con Service Role).
3. **Re-ingreso rápido por PIN:** `POST /api/auth/pin-login` verifica el PIN con `crypto.timingSafeEqual` y emite una sesión real de Supabase SSR (`admin.generateLink` + `verifyOtp`) con cookies `HttpOnly`, preservando RLS y Realtime nativos.
4. **Rate-limit estricto:** Tabla `auth_rate_limits` (clave por hash de IP y por correo) que bloquea nuevos intentos durante **180 segundos (3 minutos)** al alcanzar **3 fallos consecutivos**.

## Alternativas descartadas
- **Solo Magic Link por correo:** Demasiado lento en campo (cambiar de app al correo en Fexpocruz con señal saturada genera fricción).
- **JWT propio paralelo a Supabase Auth:** Rompe la integración nativa con `auth.uid()` en políticas RLS y Supabase Realtime.
- **Guardar PIN en texto plano o solo en `localStorage`:** Inseguro e inútil si el voluntario cambia de navegador o borra caché.

## Consecuencias
- **Positivas:** Cero fricción tras el primer ingreso, identidad real verificada con Google, RLS 100% nativo y protección real contra fuerza bruta.
- **Trade-offs / Riesgos:** Requiere configurar el proveedor Google OAuth en el proyecto de Supabase elegido por Kevin antes de las pruebas en staging.

## Disparador de revisión
Si algún voluntario carece de cuenta Google (en cuyo caso el Admin podría habilitar temporalmente un enlace único de alta asistida).
