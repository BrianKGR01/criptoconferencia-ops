# Design System — Cripto Conferencia 2026 Ops (Summit Dark & Light)

- **Versión:** 1.0 (Checkpoint 1)
- **Origen de marca:** Derivado directamente de `LINEA_GRAFICA.md` (Variante C · Summit) y los activos oficiales de `Cripto Conferencia 2026`.
- **Principio visual:** Estética **Web3 / Fintech Summit de alto contraste**, profesional, serena bajo presión y 100% operable **con una mano en celular** (objetivos táctiles mínimos `44×44 px`), soportando **Modo Dark (default)** y **Modo Light** mediante variables CSS semánticas.

> **Regla estricta para desarrollo:** Prohibido escribir colores hexadecimales sueltos o tamaños arbitrarios en componentes; todo estilo consume exclusivamente tokens de este Design System.

---

## 1. Tokens Cromáticos (Dark Mode & Light Mode)

### 1.1 Identidad de Marca (Invariante)
| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--brand-midnight` | `#090F24` | Base oscura Summit, encabezados hero |
| `--brand-blue` | `#0F468C` | Azul oficial del logotipo 3D |
| `--brand-cobalt` | `#2563EB` | Acento primario interactivo (botones, tabs activos) |
| `--brand-sky` | `#4FA8FF` | Acento luminoso sobre fondos oscuros |
| `--brand-cyan` | `#22D3EE` | Detalles Web3 / Live pulse (Dark) |
| `--brand-cyan-ink` | `#0284C7` | Acento Cian accesible sobre fondo claro (Light) |
| `--brand-amber` | `#F58220` | Energía Bitcoin / Urgencias operativas / CTA destacado |
| `--brand-gradient` | `linear-gradient(90deg, #0F468C 0%, #2563EB 38%, #22D3EE 74%, #F58220 100%)` | Barra de firma en header y tarjetas destacadas |

### 1.2 Tokens Semánticos por Tema

| Token Semántico | **Modo Dark (Default)** | **Modo Light** | Uso |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#070B1A` | `#F4F7FC` | Fondo general de la aplicación |
| `--bg-surface` | `#0E1630` | `#FFFFFF` | Tarjetas, modales, bottom sheets |
| `--bg-elevated` | `#152042` | `#EEF3FB` | Inputs, tarjetas secundarias, hover |
| `--border-subtle` | `rgba(79, 168, 255, 0.18)` | `#D9E2F1` | Bordes de tarjetas y divisores |
| `--border-strong` | `rgba(79, 168, 255, 0.38)` | `#B6C6E0` | Bordes enfocados o seleccionados |
| `--text-primary` | `#F8FAFC` | `#0F172A` | Títulos y cuerpo principal |
| `--text-secondary` | `#9FB2D4` | `#475569` | Subtítulos, descripciones |
| `--text-muted` | `#64748B` | `#64748B` | Metadatos, horas, placeholders |
| `--accent-primary` | `#3B82F6` | `#0F468C` | Botón primario, enlaces activos |
| `--accent-live` | `#22D3EE` | `#0284C7` | Indicador "EN VIVO", pulso posición |
| `--accent-warn` | `#F58220` | `#D96B0B` | Avisos prioritarios, Rebalanceo, Sponsor |
| `--status-ok` | `#10B981` | `#059669` | En puesto (Dentro), Confirmado, Resuelta |
| `--status-danger` | `#EF4444` | `#DC2626` | Emergencia, Incidente Seguridad, VIP restringido |
| `--status-out` | `#F59E0B` | `#D97706` | Fuera de Fexpocruz / En almuerzo |

### 1.3 Paleta de Células (`Z1–Z8` — Consistente con el Plan Operativo v2.0)
| Célula | Token | Color |
| :--- | :--- | :--- |
| `Z1` Acreditación | `--zone-z1` | `#F58220` |
| `Z2` Escenario Principal | `--zone-z2` | `#6366F1` |
| `Z3` Sala de Talleres | `--zone-z3` | `#FB923C` |
| `Z4` Backstage / VIP | `--zone-z4` | `#EF4444` |
| `Z5` Networking / Guías | `--zone-z5` | `#10B981` |
| `Z6` Marketing / Sorteo | `--zone-z6` | `#EC4899` |
| `Z7` Main Sponsors P1/P2 | `--zone-z7` | `#22D3EE` |
| `Z8` Floaters / Logística | `--zone-z8` | `#38BDF8` |

---

## 2. Tipografía y Escala

- **Display / Títulos / Botones:** `'Space Grotesk'` (`500`, `600`, `700`) — tracking ajustado (`-0.02em`).
- **Cuerpo / Listas / Formularios:** `'Plus Jakarta Sans'` (`400`, `500`, `600`, `700`).
- **Horarios, CITE, Pines, PIN numérico, Contadores:** `'JetBrains Mono'` (`400`, `500`, `700`) con `font-variant-numeric: tabular-nums`.

| Nivel | Tamaño | Peso | Uso |
| :--- | :--- | :--- | :--- |
| `Display` | `24px / 1.15` | 700 | Título de bienvenida / pantalla acceso |
| `H1` | `20px / 1.2` | 700 | Encabezado de sección principal |
| `H2` | `16px / 1.25` | 700 | Títulos de tarjetas y bottom sheets |
| `Body` | `14px / 1.45` | 400–500 | Lectura principal en móvil |
| `Caption` | `12px / 1.35` | 500 | Etiquetas, horarios, metadatos |
| `Micro` | `10.5px / 1.2` | 700 | Pills, badges de zona, estados en barra |

---

## 3. Espaciado, Radios y Elevación

- **Base de espaciado:** múltiplos de `4px` (`4, 8, 12, 16, 20, 24, 32`).
- **Radios:**
  - `--radius-sm: 8px` (inputs, chips)
  - `--radius-md: 12px` (tarjetas estándar)
  - `--radius-lg: 18px` (bottom sheets, modales, tarjeta "Ahora")
  - `--radius-pill: 9999px` (botones primarios, badges de estado)
- **Áreas táctiles:** Todo botón, tab, checkbox o pin interactivo en móvil mide al menos `44×44 px` de área tocable.

---

## 4. Arquitectura de Layout (Mobile-First + Desktop Admin)

- **Móvil (`< 768px` — 90% del uso el sábado):**
  - **Top App Bar fija (`56px`):** Logo compacto + píldora interactiva de **Mi Estado (Dentro/Fuera)** + **Botón Alertas (con contador rojo pulsante)** + **Toggle Dark/Light**.
  - **Banner Global de Alerta / Reasignación (condicional):** Si existe una emergencia dirigida al usuario o una reasignación sin confirmar, se ancla inmediatamente debajo del Top Bar con botón directo **"Ya voy"** o **"Entendido"**.
  - **Área de Contenido (`padding-bottom: 88px`):** Contenedor `max-w-lg mx-auto px-4`.
  - **Bottom Navigation Bar fija (`64px + safe-area-inset-bottom`):** 5 pestañas con icono + etiqueta corta:
    1. `Ahora` (Cronograma + Alertas)
    2. `Mapa` (Pabellón Brasil SVG)
    3. `Mi Rol` (Tareas + Almuerzo + Otros Roles)
    4. `Redes` (Playbook 5 Dinámicas — promovido a posición 2 para rol `Z6`)
    5. `Guía` (Directorio) — *(Para `admin`, se añade acceso directo `Admin` en barra superior o 6to acceso en desktop).*
  - **FAB Contacto Directo (`bottom: 80px, right: 16px`):** Acción rápida a Kevin / Robson / Seguridad / Reportar Incidente.
- **Tablet / Desktop (`>= 1024px` — Proyección en reunión y Panel Admin de Kevin):**
  - Sidebar lateral izquierdo fijo (`248px`) + lienzo fluido `max-w-6xl` con grilla de 2–3 columnas para el **Centro de Mando Admin** (Alertas en vivo, Presencia Dentro/Fuera, Reasignación masiva y Monitor de Tareas lado a lado).

---

## 5. Catálogo de Componentes Base

1. **Teclado Táctil de PIN (6 dígitos):** 6 cajas de dígito con feedback visual + keypad numérico grande (`3×4`) + botón Google OAuth estilizado debajo + banner de bloqueo con cuenta regresiva (`02:59`) si se alcanzan 3 fallos.
2. **Selector de Presencia (Bottom Sheet de 1 toque):** 5 tarjetas grandes con punto de color semántico; elegir `Fuera de Fexpocruz (Otro)` despliega input de motivo obligatorio antes de habilitar "Confirmar salida".
3. **Tarjeta de Alerta / Incidente en Tiempo Real:**
   - Borde izquierdo por severidad (`Rojo` seguridad/urgente, `Ámbar` apoyo/relevo).
   - Muestra ubicación exacta, emisor, tiempo transcurrido (`hace 1 min`), chips de voluntarios en camino (`@diego_z8 · En camino`), botón primario **"Ya voy"** y botón **"Marcar Resuelta"** (solo creador/Admin).
4. **Mapa Aéreo SVG Interactivo (`PabellonBrasilMap`):**
   - Reutiliza la geometría validada de `Pabellón Brasil (35,85 m × 91,50 m)`.
   - Adapta paleta de trazos y etiquetas en Modo Dark (plano arquitectónico oscuro Summit) y Modo Light (plano técnico limpio en azul marino sobre blanco).
   - Pulso animado en la célula asignada al usuario + punto rojo pulsante si hay alerta abierta en ese sector.
5. **Modal "Explorar Otros Roles":** Selector horizontal `Z1–Z8` + ficha completa sin salir de la pantalla actual.
6. **Barra de Reasignación Masiva (Admin):** Al seleccionar 1+ voluntarios aparece barra inferior flotante: *"3 seleccionados → Mover a [Z1–Z8] / Turno [AM/PM] → Enviar notificación"*.

---

## 6. Los 4 Estados Obligatorios de Toda Pantalla

Ninguna vista ni componente con datos se considera terminado sin implementar explícitamente los 4 estados:

| Estado | Comportamiento Estándar |
| :--- | :--- |
| **1. Cargando (`loading`)** | Skeletons geométricos con pulso suave respetando la altura exacta de tarjetas/mapa (cero saltos bruscos de layout). |
| **2. Vacío (`empty`)** | Ilustración/icono minimalista + mensaje útil + **acción clara** (ej. *"No hay alertas activas — Todo fluye normal"* con botón *"Reportar incidente"*). |
| **3. Error (`error`)** | Tarjeta con borde `--status-danger`, explicación simple en español (sin stack traces) + **botón "Reintentar"** y opción de respaldo offline/WhatsApp si falta conexión. |
| **4. Contenido (`ready`)** | Datos renderizados con jerarquía clara + indicador discreto de estado Realtime (`En vivo` verde / `Reconectando...` ámbar). |
