# Especificación Funcional — Cripto Conferencia 2026 Ops & Voluntarios

- **Versión:** 1.0 (Checkpoint 1 — Pendiente de validación humana)
- **Fecha:** 2026-12-10
- **Evento:** Cripto Conferencia 2026 · Sábado 12 de diciembre de 2026 · Pabellón Brasil, Fexpocruz (Santa Cruz de la Sierra, Bolivia)
- **Alcance:** Coordinación operativa en vivo de **25–30 voluntarios** (piso mínimo 25) + **gestión en tiempo real de alertas, emergencias, reasignaciones, presencia e incidentes**.
- **Referencia operativa:** `Plan Operativo Voluntarios - Cripto Conferencia 2026 (v2.0)`

---

## 1. Visión y Principios de Producto

Centralizar en una sola aplicación web **Mobile-First e instalable (PWA)** toda la coordinación en piso de Cripto Conferencia 2026 para que, en menos de 5 segundos y con una sola mano:
1. Cada voluntario sepa **en qué bloque estamos**, **dónde debe estar parado**, **qué tareas tiquear**, **cuándo sale a almorzar** y **cómo activar redes**.
2. El Administrador y los Capitanes puedan **lanzar alertas con ubicación exacta**, ver en vivo **quién respondió "Ya voy"**, **reasignar/rotar voluntarios en masa** y monitorear **quién está dentro o fuera de Fexpocruz**.
3. Cualquier incidente (seguridad, puerta VIP/Talleres, falla técnica o relevo) tenga un **ciclo de vida trazable** que nunca se pierda en el ruido de WhatsApp.

> **Línea roja editorial (repositorio público y app de voluntarios):** La app y el repositorio público **NO contienen** notas privadas de dirección, presupuestos confidenciales ni menciones a eventos privados de cierre (Closing Party). Los datos reales de correos/teléfonos de voluntarios se almacenan únicamente en la base de datos protegida por RLS, nunca hardcodeados en Git.

---

## 2. Actores y Matriz de Permisos (RBAC)

| Actor | Descripción | Capacidades Principales | Vista Prioritaria al Entrar |
| :--- | :--- | :--- | :--- |
| **Administrador (`admin`)** *(Kevin; delegable a Pedro / Robson)* | Dirección operativa total del staff | • Cargar/gestionar lista blanca de correos, asignar células (`Z1–Z8`), roles, turnos (`AM/PM/Jornada`), `Capitán`, `Ticketeg`, `Auto`, `Dieta` y tanda de almuerzo.<br>• Promover/quitar `admin` y resetear PIN de voluntarios.<br>• Lanzar alertas/emergencias a todos, a una célula o a 1 voluntario específico; resolver cualquier alerta.<br>• Reasignar/rotar a 1 o varios voluntarios en vivo.<br>• Cambiar manualmente el estado de presencia de cualquier voluntario.<br>• Activar/desactivar flags globales: *(a) Buzón de sugerencias de Dinámicas* y *(b) Permitir que Capitanes reasignen en su célula*.<br>• Editar cronogramas, directorio y dinámicas. | **Panel Global Admin** (Presencia Dentro/Fuera, Alertas Activas, Avance de Tareas, Reasignación Rápida) + acceso a todas las vistas. |
| **Capitán de Célula (`capitan`)** *(1 por célula Z1–Z8)* | Líder en piso de su sector | • Todo lo de Voluntario Estándar.<br>• Lanzar alertas urgentes de apoyo ("Necesito X persona(s) en Z_").<br>• Ver el avance de tareas y estado de presencia de los miembros de su célula.<br>• *(Solo si el Admin activa el flag en Configuración)*: reasignar/rotar voluntarios dentro de su propia célula. | **1. Alertas / Ahora**<br>**2. Mapa Interactivo**<br>**3. Mi Célula y Tareas** |
| **Voluntario Estándar (`voluntario`)** *(Z1–Z5, Z7, Z8)* | Operación en piso | • Ver cronogramas en vivo (3 tabs) y mapa aéreo interactivo.<br>• Actualizar su **estado de presencia (Dentro/Fuera Fexpocruz)**.<br>• Ver su rol, tanda de almuerzo y tiquear sus tareas.<br>• Consultar cualquier otro rol en modal emergente.<br>• Responder **"Ya voy"** a alertas activas, confirmar reasignaciones, pedir **Relevo / Agua (a Z8)** y reportar **Incidentes / Seguridad**.<br>• Ver dinámicas/directorio y enviar sugerencias (si está habilitado). | **1. Cronograma ("Ahora") + Banner Alertas**<br>**2. Mapa Interactivo**<br>**3. Mi Rol y Tareas** |
| **Voluntario Marketing (`marketing`, Z6)** | Photocall, contenido móvil y sorteo 18:30 | • Mismos permisos base que Voluntario Estándar, con prioridad visual para el Playbook de 5 Dinámicas y el sorteo. | **1. Cronograma ("Ahora")**<br>**2. Dinámicas de Redes (1ª plana)**<br>**3. Mapa y Tareas Z6** |

---

## 3. Casos de Uso (`CU-`) y Flujos

### `CU-01`: Autenticación por Lista Blanca (1er ingreso Onboarding PIN) y Re-ingreso Táctil
- **Actores:** Voluntario, Capitán, Marketing, Admin.
- **Nota de alcance (`DP-02` actualizada 2026-12-10):** Por velocidad operativa rumbo al sábado 12, se difiere Google OAuth (`[–]`); el acceso se valida directamente contra la **Lista Blanca de correos** cargada por el Admin + **Nickname y PIN de 6 dígitos** respaldado por Supabase Auth.
- **Flujo A — Primer ingreso (Correo en Lista Blanca → Onboarding):**
  1. El voluntario ingresa su **correo autorizado** en la pantalla de acceso y pulsa **"Continuar"**.
  2. El servidor verifica el bloqueo por intentos (`RN-03`) y valida que el correo exista y esté activo en `whitelist_entries`.
     - *Alternativa (correo no autorizado):* Registra intento fallido (`RN-03`) y muestra mensaje claro: *"Tu correo no está habilitado. Contacta a Kevin para tu alta."*
  3. Si es primer ingreso (`onboarding_completed = false`), el teclado táctil pasa directamente al modo **Crear cuenta rápida**:
     - Define **Nickname** único (ej. `@carla_z3`).
     - Crea su **PIN de 6 dígitos** en el teclado táctil y lo confirma.
     - *(Opcional)* Permite confirmar restricciones alimentarias (`Dieta`).
  4. El servidor crea/sincroniza el usuario en Supabase Auth + `profiles`, guarda hash `scrypt` del PIN en `user_pins`, emite sesión persistente `HttpOnly` y redirige al Dashboard según su rol.
- **Flujo B — Re-ingreso rápido (Correo + PIN 6 dígitos):**
  1. El usuario ingresa su correo autorizado (o lo conserva recordado localmente en su dispositivo) y marca su **PIN de 6 dígitos** en el teclado táctil.
  2. El servidor verifica el bloqueo por intentos (`RN-03`) y valida el hash del PIN.
  3. Si es válido, limpia el contador de fallos, emite sesión persistente y entra al Dashboard.
- **Flujo C — Olvido de PIN:**
  1. El usuario solicita a un **Admin** pulsar **"Resetear PIN"** desde el panel (invalida el PIN y lo devuelve al Flujo A de creación de PIN sin borrar sus tareas ni historial).

### `CU-02`: Gestión de Presencia del Voluntario (Dentro vs. Fuera de Fexpocruz)
- **Actores:** Todos los usuarios autenticados; Admin (puede modificar a terceros).
- **Estados permitidos:**
  1. `sin_llegar` — *Sin llegar* (estado inicial antes del Check-in 07:00 AM).
  2. `en_puesto` — *En puesto (Dentro Fexpocruz)*.
  3. `en_movimiento` — *En movimiento / Relevo (Dentro Fexpocruz)*.
  4. `en_almuerzo` — *En almuerzo (Fuera · Restaurante aliado)*.
  5. `fuera_otro` — *Fuera de Fexpocruz (Otro)*.
- **Flujo principal:**
  1. Desde la barra superior o su perfil, el voluntario toca su píldora de estado y selecciona el nuevo estado en 1 toque.
  2. El primer paso a `en_puesto` el sábado funciona además como **Check-in de llegada** (registra `checked_in_at`).
  3. Si elige **`fuera_otro`**, el sistema **exige un motivo corto obligatorio** (ej. *"comprando agua"*, *"mandado Yango"*, *"trámite personal"*), registrando hora exacta de salida (`left_venue_at`) y hora de regreso cuando vuelve a un estado `Dentro`.
  4. El cambio se difunde por Realtime al panel Admin y a los contadores en vivo (`Dentro: X | Almuerzo: Y | Fuera: Z | Sin llegar: W`).
- **Flujo alternativo (Override de Admin):** El Admin puede cambiar el estado de cualquier voluntario manualmente desde el panel (registrando en auditoría que fue cambio de Admin).

### `CU-03`: Alertas de Emergencia, Solicitud de Apoyo e Incidentes en Tiempo Real
- **Actores:** Admin, Capitán, Voluntario.
- **Tipos de alerta (`alert_type`):**
  1. **`urgent_call` (Llamado urgente — Admin / Capitán):** *"Necesito X persona(s) YA en [ubicación]"*. Permite elegir destinatario: **Todo el equipo**, **Una célula específica** (ej. `Z8 Floaters`), o **Un voluntario específico**; elegir ubicación en el Pabellón Brasil (`Z1–Z8`, Escenario, Puerta Sur, VIP, etc., o texto libre); cantidad requerida (`1`, `2`, `3`, `todos`); y nota breve.
  2. **`support_request` (Relevo / Agua — Cualquier Voluntario):** Atajos de 1 toque desde puestos fijos (*"Necesito relevo 5 min"*, *"Necesito agua"*) con ubicación prellenada según su célula → notifica a **`Z8` + Admins + Capitán de su célula**.
  3. **`incident` (Incidente / Seguridad — Cualquier Voluntario / Capitán / Admin):** Categorías rápidas (*Seguridad / Conflicto puerta*, *Falla técnica audio/LED/QR*, *Médico / Primeros auxilios*, *Aforo lleno / Logística*), ubicación y descripción breve → alerta prioritaria a **Admins + Capitán** con tarjeta visible de **Protocolo 2 Guardias** (nunca confrontar).
- **Flujo de respuesta en tiempo real (multi-respuesta persistente):**
  1. Al crearse la alerta, llega al instante vía WebSocket (banner superior pulsante + sonido + vibración) y Web Push (si la pantalla está bloqueada) a los destinatarios.
  2. Cualquier destinatario toca **"Ya voy / En camino"** (y opcionalmente **"Llegué al punto"**).
  3. **Múltiples voluntarios pueden responder** a la misma alerta; el emisor y **todos los demás usuarios ven en tiempo real** los nicknames y conteo de quienes van en camino (ej. *"2 de 2 en camino: @diego_z8, @sofia_z8"*).
  4. La alerta pasa automáticamente de `abierta` a `en_atencion` al recibir la primera respuesta, pero **NO desaparece ni se cierra sola** hasta que **su creador o un Admin** pulsa **"Marcar como Resuelta"** (con nota opcional de cierre).
  5. Incluye botón secundario **"Copiar / Avisar por WhatsApp"** como respaldo si hay mala señal.

### `CU-04`: Reasignación y Rotación Masiva de Voluntarios en Vivo
- **Actores:** Admin (siempre); Capitán (solo dentro de su célula y **únicamente si el flag global `captains_can_reassign` está activo**).
- **Flujo principal:**
  1. El Admin selecciona **1 o varios voluntarios** (ej. *"tú, tú y tú"* en `Z1` a las 10:15 AM) mediante checkboxes múltiples.
  2. Elige el destino: nueva célula (`Z1–Z8`), nuevo turno (`AM`, `PM`, `Jornada`) y/o nueva ubicación o instrucción breve (ej. *"Rebalanceo 10:15: apoyar convocatoria en Z2 Escenario"*).
  3. Al confirmar:
     - Se actualiza la célula/turno activo de cada voluntario y se registra el movimiento en historial (`reassignments`).
     - En el celular de cada voluntario movido aparece inmediatamente un aviso prominente + push: *"Te reasignaron a Z2 · Escenario Principal"* con botón **"Entendido, voy para allá"**.
     - El mapa del voluntario mueve automáticamente su pulso **"Tu posición"** al nuevo sector.
  4. El Admin ve en vivo qué voluntarios siguen **`Pendiente de confirmar`** y quiénes ya pulsaron **`Confirmado`**.

### `CU-05`: Cronogramas en Vivo ("¿En qué estamos ahora?")
- **Actores:** Todos.
- **Flujo:**
  - Tarjeta superior **"AHORA / SIGUIENTE"** calculada automáticamente con reloj del servidor/dispositivo (zona horaria `America/La_Paz`, UTC-4).
  - 3 pestañas diferenciadas:
    1. **Operativo Staff** (Viernes 11 18:00–19:00 + Sábado 12 desde 06:30 hasta 18:30, incluyendo pico Ticketeg 08:00–09:00, rebalanceo 10:15, almuerzo escalonado afuera 12:00–14:00, cambio de turno 13:00).
    2. **Charlas (Escenario Principal)** con badge destacado **`PRIORIDAD SPONSOR`** en **ATC Red Enlace** y **Mesa de Pagos**.
    3. **Talleres (Sala de Talleres ~250 sillas)** con recordatorio permanente de control: **`Gafete de Talleres o Manilla VIP`**.

### `CU-06`: Mapa Aéreo Interactivo del Pabellón Brasil
- **Actores:** Todos.
- **Flujo:**
  - SVG vectorial fiel al Pabellón Brasil (`35,85 m × 91,50 m`) con zoom/paneo táctil, pines `Z1–Z8`, pulso visual **"Tu posición"** en la célula activa del usuario, badge de alertas activas sobre las zonas con incidentes abiertos y leyenda **`Manilla VIP` vs. `Gafetes General / Talleres`**.
  - Al tocar una zona se abre un **Bottom Sheet** con: nombre, regla de acceso, Capitán y voluntarios actualmente `En puesto` (en vivo), alertas abiertas en esa zona y botón de acceso directo contextual (`Z2 → Charlas`, `Z3 → Talleres`, `Z6 → Dinámicas/Sorteo`, `Stands → Directorio`).

### `CU-07`: Mi Rol, Checklist de Tareas Tiqueables, Tanda de Almuerzo y Otros Roles (Modal)
- **Actores:** Todos.
- **Flujo:**
  - Muestra célula actual, turno, Capitán, reglas de oro, **tanda de almuerzo asignada** (`Tanda 1: 12:00`, `Tanda 2: 12:40`, `Tanda 3: 13:20`, restaurante aliado afuera + quién releva) y checklist tiqueable por fase (Pre-evento, Apertura, Evento, Cierre) guardado en BD con `completed_at`.
  - Botón **"Explorar otros roles"** abre un modal emergente con selector `Z1–Z8` para ver funciones y equipo asignado sin abandonar la vista actual.

### `CU-08`: Dinámicas de Marketing, Redes y Buzón de Sugerencias
- **Actores:** Todos (vista promovida a 1ª plana para `Z6 Marketing`); Admin gestiona CRUD y switch.
- **Flujo:**
  - Muestra las **5 Dinámicas Oficiales** (`D1` Sorteo Doble Chance `1x Historia / 2x Post-Reel-X`, `D2` Letreros Cripto-Camba, `D3` Combo Networking+Foto, `D4` Micro-entrevistas 15s Collab + influencers, `D5` Minuto Foto 10:00 y 15:00) con accesos rápidos a etiquetas `@cripto_conf` y `@criptoPP1`.
  - Si el switch global `suggestions_enabled` está en `true`, muestra formulario rápido para proponer ideas de dinámicas; si está en `false`, oculta el formulario y muestra estado *"Playbook cerrado"*.

### `CU-09`: Directorio de Bolsillo (Sponsors, Speakers, Influencers, Comunidades y Restaurante)
- **Actores:** Todos (clave para `Z5 Relacionadores`).
- **Flujo:** Buscador instantáneo + filtros por categoría (`Sponsors`, `Speakers`, `Influencers`, `Comunidades`, `Logística/Almuerzo`) con ficha práctica: stand, qué hacen, dinámica de merch y horario de charla si aplica.

### `CU-10`: Contacto Directo Transversal (FAB)
- **Actores:** Todos.
- **Flujo:** Botón flotante accesible en toda la app con acciones en 1 toque: **WhatsApp a Kevin** (mensaje prellenado con `@nickname`, célula y estado), **Llamada a Kevin**, **Contacto Robson**, y tarjeta rápida de **Protocolo Seguridad (2 guardias)**.

### `CU-11`: Panel de Administración y Configuración Global
- **Actores:** Admin.
- **Flujo:**
  1. **Tablero en Vivo:** KPIs instantáneos (Llegados/Total, Dentro vs. Fuera de Fexpocruz, Alertas abiertas, % tareas por célula).
  2. **Gestión de Voluntarios:** CRUD de correos autorizados, célula, rol (`admin`/`capitan`/`voluntario`/`marketing`), turno, flags (`capacitado_ticketeg`, `tiene_auto`, `va_viernes`, `llega_0630`), dieta, tanda de almuerzo, override de presencia y **Reset PIN**.
  3. **Reasignación Masiva** (`CU-04`) y **Centro de Alertas** (`CU-03`).
  4. **Configuración (Feature Flags):**
     - `suggestions_enabled` (activar/desactivar sugerencias en Dinámicas).
     - `captains_can_reassign` (permitir o bloquear que Capitanes reasignen dentro de su célula — **default: `false`**).
     - Toggle de edición de cronogramas, dinámicas y directorio.

---

## 4. Reglas de Negocio Invariantes (`RN-`)

| ID | Regla de Negocio |
| :--- | :--- |
| `RN-01` | **Solo Lista Blanca:** Ningún correo fuera de la lista blanca precargada por un Admin puede crear perfil ni acceder a datos operativos. |
| `RN-02` | **Onboarding único por Lista Blanca:** Un correo autorizado en `whitelist_entries` crea su Nickname y PIN de 6 dígitos en su primer ingreso; una vez configurado el PIN, solo puede ingresar con PIN salvo que un Admin ejecute Reset PIN. *(Google OAuth diferido a mejora futura opcional).* |
| `RN-03` | **Bloqueo anti-fuerza bruta (3 intentos / 3 minutos):** Tras **3 intentos fallidos consecutivos** (correo no autorizado en Google/PIN o PIN incorrecto desde un mismo dispositivo/IP/correo), el sistema bloquea nuevos intentos durante **3 minutos exactos (180 s)** con contador regresivo. |
| `RN-04` | **Credenciales oficiales:** En toda la app, **solo VIP / Speakers / Sponsors** usan **Manilla VIP**; **Talleres** y **General** usan **Gafete**; Staff usa **Polera + Gafete Oficial**. |
| `RN-05` | **Persistencia de alertas:** Una alerta **nunca** se cierra automáticamente cuando un voluntario responde *"Ya voy"*. Solo pasa a `resuelta` por acción explícita de su **creador** o de un **Admin**. |
| `RN-06` | **Multi-respuesta visible:** Varios voluntarios pueden responder *"Ya voy"* a una misma alerta; todos los usuarios con visibilidad sobre esa alerta ven en tiempo real la lista de quienes van en camino. |
| `RN-07` | **Motivo obligatorio al salir de Fexpocruz:** Seleccionar el estado `fuera_otro` requiere ingresar un motivo de al menos 3 caracteres antes de guardar. |
| `RN-08` | **Permiso de reasignación de Capitanes:** Un Capitán solo puede reasignar voluntarios si `app_settings.captains_can_reassign = true`, y únicamente a miembros de su propia célula. |
| `RN-09` | **Confirmación de reasignación:** Toda reasignación genera una notificación pendiente hasta que el voluntario afectado pulse *"Entendido, voy para allá"* (o sea reasignado nuevamente). |
| `RN-10` | **Control de seguridad:** Las alertas de incidente de seguridad muestran siempre el recordatorio de protocolo: *los voluntarios no confrontan; escalan a los 2 guardias*. |
| `RN-11` | **Almuerzo fuera de sede:** La normativa de Fexpocruz prohíbe ingresar comida; toda referencia de almuerzo apunta a tandas escalonadas en el restaurante aliado exterior respetando `dieta`. |
| `RN-12` | **Aislamiento de secretos (Repo Público):** Ningún dato privado real de voluntarios (correos personales, teléfonos, dietas), claves de API ni información confidencial de Closing Party se almacena en el repositorio Git. |
| `RN-13` | **Modo Dark y Modo Light:** Toda pantalla y componente (incluido el mapa SVG) debe soportar cambio fluido entre Modo Dark (Summit por defecto) y Modo Light con contraste accesible (WCAG AA). |
| `RN-14` | **Zona horaria única:** Todo cálculo de "Ahora / Siguiente" y timestamps visibles usa `America/La_Paz` (`UTC-4`), almacenándose en base de datos en `UTC`. |

---

## 5. Diagramas UML (Mermaid)

### 5.1 Flujo de Autenticación y Rate-Limit (`CU-01` / `RN-03`)
```mermaid
flowchart TD
    A[Abre App PWA] --> B{¿Sesión válida?}
    B -- Sí --> DASH[Dashboard según Rol]
    B -- No --> LOGIN[Pantalla Acceso: Teclado PIN + Botón Google 1ra vez]
    LOGIN --> CHK{¿Bloqueado 3 min?}
    CHK -- Sí --> WAIT[Mostrar contador regresivo hasta desbloqueo]
    CHK -- No --> MODE{Método}
    MODE -- 1ra vez: Google OAuth --> WL{¿Correo en Lista Blanca?}
    WL -- No --> FAIL[Registrar intento fallido; si >= 3 -> bloquear 3 min]
    WL -- Sí --> ONB{¿Ya tiene PIN?}
    ONB -- No --> SETUP[Crear Nickname + PIN 6 dígitos + Push opcional] --> DASH
    ONB -- Sí --> DASH
    MODE -- Re-ingreso: Correo + PIN --> VP{¿PIN válido?}
    VP -- No --> FAIL
    VP -- Sí --> RESET[Limpiar contador fallos] --> DASH
```

### 5.2 Máquina de Estados — Alertas e Incidentes (`CU-03`)
```mermaid
stateDiagram-v2
    [*] --> abierta: Creada por Admin / Capitán / Voluntario
    abierta --> en_atencion: 1er voluntario marca "Ya voy"
    en_atencion --> en_atencion: Más voluntarios marcan "Ya voy" o "Llegué"
    abierta --> resuelta: Creador o Admin cierra directamente
    en_atencion --> resuelta: Creador o Admin marca "Resuelta"
    resuelta --> [*]
```

### 5.3 Máquina de Estados — Presencia del Voluntario (`CU-02`)
```mermaid
stateDiagram-v2
    [*] --> sin_llegar
    sin_llegar --> en_puesto: Check-in en Fexpocruz
    en_puesto --> en_movimiento: Atiende alerta / relevo
    en_movimiento --> en_puesto: Vuelve a su puesto
    en_puesto --> en_almuerzo: Sale en su tanda (afuera)
    en_almuerzo --> en_puesto: Regresa de almuerzo
    en_puesto --> fuera_otro: Sale de Fexpocruz (motivo obligatorio)
    en_movimiento --> fuera_otro: Sale por mandado (motivo obligatorio)
    fuera_otro --> en_puesto: Regresa a Fexpocruz
```

---

## 6. Criterios de Aceptación Verificables (`CA-`)

- **`CA-01.1`:** Un correo no registrado en la lista blanca no puede completar el ingreso con Google ni con PIN y recibe el mensaje de contactar a Kevin.
- **`CA-01.2`:** Al fallar 3 intentos consecutivos (con correos distintos o PIN erróneo), el 4º intento es rechazado por servidor durante 180 segundos mostrando temporizador en pantalla.
- **`CA-01.3`:** Un correo en lista blanca completa su primer ingreso creando Nickname + PIN de 6 dígitos y, al cerrar sesión o entrar en otro navegador, vuelve a acceder usando Correo + PIN.
- **`CA-02.1`:** Cambiar el estado de presencia a `fuera_otro` sin escribir motivo está bloqueado en UI y en API/BD; al incluir motivo, el panel Admin refleja inmediatamente que el voluntario está fuera y el motivo.
- **`CA-02.2`:** El Admin puede cambiar el estado de cualquier voluntario manualmente y ese cambio se refleja en tiempo real en la sesión del voluntario.
- **`CA-03.1`:** Cuando un Admin lanza una alerta con ubicación ("Necesito 2 personas en Z1"), los destinatarios la ven en <2 segundos sin recargar, con señal sonora/vibración (y Web Push si tienen permiso).
- **`CA-03.2`:** Cuando 2 voluntarios tocan "Ya voy", ambos nicknames aparecen visibles para el Admin y el resto del equipo, y la alerta permanece abierta en estado `en_atencion` hasta que el creador o un Admin la marque `resuelta`.
- **`CA-04.1`:** El Admin selecciona 3 voluntarios y los mueve de `Z1` a `Z2`; el mapa de los 3 actualiza su pulso "Tu posición" a `Z2` y el panel Admin muestra `0/3 confirmados` hasta que cada uno pulse "Entendido, voy para allá".
- **`CA-04.2`:** Con `captains_can_reassign = false`, un Capitán no puede reasignar (ni en UI ni por API/RLS). Al activarlo en `true`, puede reasignar solo dentro de su célula.
- **`CA-05.1`:** Los 3 tabs de cronograma muestran el bloque activo actual y el siguiente según la hora de Bolivia (`UTC-4`), destacando `PRIORIDAD SPONSOR` en ATC Red Enlace y Mesa de Pagos.
- **`CA-06.1`:** En el mapa SVG del Pabellón Brasil, tocar `Z1–Z8` abre el Bottom Sheet con responsables en vivo y accesos directos contextuales; el mapa se visualiza legible tanto en Modo Dark como en Modo Light.
- **`CA-07.1`:** Un voluntario tiquea una tarea en su rol y el % de avance de su célula se actualiza en tiempo real en el panel Admin.
- **`CA-08.1`:** Cuando el Admin apaga `suggestions_enabled`, el formulario de sugerencias en Dinámicas desaparece y los envíos por API son rechazados por RLS.
- **`CA-09.1`:** El cambio entre **Modo Dark** y **Modo Light** persiste tras recargar y mantiene contraste legible en todas las vistas.

---

## 7. Aspectos Transversales y Casos Límite

1. **Concurrencia en alertas:** Dos voluntarios pulsan *"Ya voy"* al mismo milisegundo → relación `alert_responses (alert_id, user_id)` con clave única compuesta evita duplicados y conserva ambas respuestas.
2. **Conectividad intermitente en Fexpocruz (2.000 personas en Wi-Fi/4G):** Indicador visible de estado de conexión (`En vivo` / `Reconectando...`), re-sincronización automática al recuperar señal, y caché PWA de datos estáticos (mapa, cronograma, directorio) para consulta offline de emergencia.
3. **Reseteo de PIN en vivo:** El Admin puede invalidar el PIN de un voluntario sin borrar sus tareas ni historial.
4. **Auditoría ligera:** Registrar `created_at`, `updated_at` y autor en cambios de presencia por Admin, reasignaciones y cierres de alertas.
