# ADR-003: Tiempo Real (Supabase Realtime) + PWA + Web Push (VAPID)

- **Estado:** Aceptado
- **Fecha:** 2026-12-10
- **Responsable:** Kevin Gómez

## Contexto
Las alertas urgentes de Admin, los reportes de incidentes, las respuestas multi-voluntario ("Ya voy") y las reasignaciones masivas deben verse en menos de 2 segundos en pantalla y alertar incluso cuando el celular está bloqueado o en segundo plano.

## Decisión
1. **Canal en vivo (app abierta):** Suscripciones **Supabase Realtime (`postgres_changes`)** sobre `alerts`, `alert_responses`, `reassignments`, `profiles` y `task_completions`, acompañadas de banner pulsante, tono corto (Web Audio API) y vibración (`navigator.vibrate`).
2. **Canal segundo plano / pantalla bloqueada:** **PWA instalable** (`manifest.webmanifest` + Service Worker `public/sw.js`) con **Web Push estándar** usando `web-push@4.0.0` y claves VAPID almacenadas en variables de entorno del servidor en Vercel.
3. **Respaldo de campo:** Botón de 1 toque en cada alerta para copiar/enviar el resumen por WhatsApp en caso de que un voluntario no haya concedido permisos de notificación o pierda cobertura de datos.

## Alternativas descartadas
- **Polling HTTP cada X segundos:** Mayor latencia, más consumo de batería y peor experiencia en emergencias.
- **OneSignal / Pusher de pago:** Dependencias externas innecesarias cuando Supabase Realtime + VAPID nativo resuelven todo a $0/mes.

## Consecuencias
- **Positivas:** Entrega inmediata in-app + notificaciones push nativas en Android Chrome e iOS Safari (cuando el usuario instala la PWA en pantalla de inicio).
- **Trade-offs / Riesgos:** En iOS, Web Push solo funciona si la web fue agregada a la Pantalla de Inicio ("Agregar a inicio"); el onboarding incluirá una mini-guía de 2 pasos para iOS/Android.

## Disparador de revisión
Si se superan las 200 conexiones Realtime simultáneas del plan Free de Supabase.
