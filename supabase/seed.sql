-- ============================================================================
-- Seed Operativo Oficial Enriquecido — Cripto Conferencia 2026 (7ª Edición)
-- Pabellón Brasil, Fexpocruz · Santa Cruz de la Sierra, Bolivia (Sáb 12 DIC 2026)
-- Fuente oficial: criptoconferencia.net + Plan Operativo Voluntarios v2.0
-- CERO secretos, CERO PII, CERO datos de prueba, CERO datos privados.
-- ============================================================================

-- 1. Las 8 Áreas / Equipos Operativos (Plan Operativo v2.0 + Referencias reales de sede)
INSERT INTO public.zones (id, name, short_name, color_hex, location, staff_target, shift_note, access_rule, golden_rule, bullets, details, sort_order) VALUES
('Z1', 'Acreditación e Ingreso', 'Acreditación', '#F58220',
 'Ingreso Sur (a la derecha de la puerta principal, junto a C20 y Baño Damas SE)',
 'Pico 5–7 + 2 Ticketeg → Post 10:15: 2',
 'Pico crítico 08:00–09:00 · Soporte hasta 10:15 → rebalanceo a Z8/Z2',
 'Manilla solo a VIP/Speakers/Sponsors · Gafetes a General y Talleres · Mesa Lista Especial',
 'Manilla solo a VIP; General y Talleres reciben gafete. Lista Especial entra sin trabas por mesa directa.',
 '["Modelo mixto (pico 08:00–09:00): 2 operadores Ticketeg + mín. 3 voluntarios entrenados acreditando.","2–4 voluntarios ordenando filas separadas (VIP/Speakers vs. General/Talleres) y entregando credenciales.","Carril/mesa directa Lista Especial para Ganadores de Comunidades e Invitados VIP (fuera de Ticketeg).","10:15 AM: quedan 2 fijos en puerta; el excedente rota hacia Z8 (relevos) y Z2 (escenario)."]'::jsonb,
 'Mesa de Acreditación ubicada inmediatamente a la derecha del Ingreso Sur (entre Ingreso, stand S2 y C20/Baño Damas). Entradas vía Multipago/Ticketeg. Al lado izquierdo de Talleres corre el Pasillo a Baños hacia Baño Varones (SW).',
 1),

('Z2', 'Escenario Principal / Conferencias', 'Escenario', '#6366F1',
 'Área de Conferencia (500 sillas · 3 bloques: 150 | 200 | 150 · Escenario LED + 2 laterales + Cabina Sonido)',
 '6 voluntarios',
 'Rotación AM/PM + refuerzo crítico en charlas de sponsors de la tarde',
 'Acceso general con Gafete · 2 primeras filas reservadas exclusivamente para Manilla VIP',
 'Las charlas de sponsors en la tarde deben verse llenas: movilización activa 10 min antes.',
 '["Bienvenida activa en pasillos: Bienvenido a las conferencias, pase por favor.","Llenar primero filas delanteras para mantener el auditorio compacto y enérgico.","Custodiar las 2 primeras filas reservadas exclusivamente para VIP (validando Manilla VIP).","Misión crítica de tarde: convocar público desde stands/pasillos para llenar ATC Red Enlace, Mesa de Pagos y OKX."]'::jsonb,
 'Auditorio actualizado a 500 sillas en 3 bloques frontales (150 Oeste + 200 Central + 150 Este) con Cabina de Sonido centrada atrás, Escenario + Pantalla LED y 2 pantallas laterales. Baños en esquinas NW (Damas/Varones) y NE (Damas). Salidas de emergencia hacia Av. Picana (Oeste) y 3er Anillo Externo (Este).',
 2),

('Z3', 'Sala de Talleres (260 sillas)', 'Talleres', '#FB923C',
 'Sector Suroeste · 260 sillas (120 + 140) · Tarima/Pantalla arriba · Cabina abajo · Pasillo a Baños a la izquierda',
 '2 por turno (AM / PM)',
 '2 en turno AM (07:00–13:00) · 2 en turno PM (13:00–19:00)',
 'Puerta única estricta: solo Gafete de Talleres o Manilla VIP',
 'Control amable pero firme en puerta única: sin gafete de Talleres o manilla VIP no se ingresa.',
 '["Control estricto en puerta única: acceso solo con gafete de Talleres o manilla VIP.","Evitar que asistentes con gafete General ocupen cupos pagados de talleres prácticos.","Ordenar ingreso y salida sin bloquear los stands C1–C8 ni el Pasillo a Baños.","Avisar si la sala alcanza aforo (260 sillas) o si el tallerista necesita soporte técnico."]'::jsonb,
 'Sala de Talleres con capacidad oficial de 260 sillas distribuidas en 2 bloques (120 sillas izquierda + 140 sillas derecha), Tarima + Pantalla al Norte y Cabina al Sur. En su borde derecho están los stands de comunidades C1–C8 y a la izquierda el Pasillo a Baños (hacia Baño Varones).',
 3),

('Z4', 'Backstage / Área VIP', 'VIP / Backstage', '#EF4444',
 'Esquina Noreste (arriba derecha, detrás del escenario) · Acceso exclusivo VIP, Speakers y Sponsors',
 '1 fijo + 1 apoyo/relevo',
 'Cobertura ininterrumpida por turno',
 'Ultra restringido: solo Manilla VIP, Speakers y Sponsors acreditados',
 'Cero excepciones y cero confrontación: solo Manilla VIP/Speakers/Sponsors; si insisten, llama al guardia.',
 '["Control constante y estricto en el acceso al área VIP + Backstage.","Permitir ingreso exclusivamente con Manilla VIP, Speakers y Sponsors acreditados.","Proteger catering, café y descanso exclusivo para invitados clave.","Cero excepciones: ante insistencias, no discutir y escalar de inmediato a Seguridad (2 guardias)."]'::jsonb,
 'Espacio de preparación para los 17+ speakers confirmados, ejecutivos de Binance, OKX, Meru, ATC Red Enlace, Mesa de Pagos, NeoForex, prensa acreditada y autoridades. Ante cualquier insistencia sin Manilla VIP, emitir alerta de Seguridad o llamar al guardia sin discutir.',
 4),

('Z5', 'Relacionadores, Guías y Networking', 'Networking', '#10B981',
 'Stands de Comunidades C1–C8 (borde Talleres), C9–C20 (muro Este) y pasillos centrales',
 '4 voluntarios (rotables)',
 '2 en pasillos/stands · 2 en punto matchmaking',
 'Zona abierta · Foco en integración y conexiones de negocio reales',
 'Nadie se siente solo: cada conexión real termina con una selfie en redes etiquetando a @cripto_conf.',
 '["Atender el punto de networking guiado: ¿Quieres conocer gente y no sabes a quién acercarte? Te conectamos.","Conocer qué ofrece cada sponsor/empresa (S1, G1, MAIN, G2, S2: OKX, Binance, Meru, ATC Red Enlace, Mesa de Pagos, NeoForex, Team1).","Indagar perfiles para conectar importadoras/negocios con pagos/OTC/P2P e integrar a quienes viajan solos del interior.","Sinergia Z6: al conectar a dos personas, invitarlas a sacarse una selfie etiquetando a @cripto_conf."]'::jsonb,
 'Guía rápida de matchmaking: Importadoras y pagos al exterior → Mesa de Pagos / NeoForex / Meru. Comercios POS/QR → ATC Red Enlace / Stereum. Operadores P2P y cuentas exchange → MAIN / Gold Sponsors (OKX y Binance). Builders y comunidades → C1–C8 y C9–C20 (Team1, Ethereum Bolivia, BNB Chain, GDG, FICCTHACK). Hardware wallets → Cripto Bo.',
 5),

('Z6', 'Marketing, Foto, Video y Sorteo', 'Marketing', '#EC4899',
 'Backing de Prensa / Photocall (zona central) + cobertura móvil todo el pabellón',
 '4–5 voluntarios',
 'Activadores Photocall [2] · Cazadores Móviles [1–2] · Validador Sorteo [1]',
 'Zona abierta + coordinación escenario LED (Minuto Foto 10:00 y 15:00)',
 'Impulsar Posts, Reels y X (no solo historias) con doble chance y cerrar la lista del sorteo a las 18:15.',
 '["Activadores de Photocall y Letreros [2]: dinamizar backing con letreros Cripto-Camba e influencers.","Cazadores Móviles [1–2]: foto/video todo el día (baterías 100% + powerbank) y micro-entrevistas 15s Collab.","Validador de Sorteo y Redes [1]: gestionar lista del sorteo 18:30 (2 Jade + 2 Trezor) con 1x Hist / 2x Post-Reel-X.","Seguir el Playbook de 5 Dinámicas y siempre etiquetar a @cripto_conf + @criptoPP1."]'::jsonb,
 'También invitar a asistentes a generar su tarjeta digital oficial en criptoconferencia.net/tarjetas para compartir en Instagram y X. Coordinación de redes e influencers en piso alineada con Israel Calle.',
 6),

('Z7', 'Soporte Main & Gold Sponsors (S1–S2)', 'Main Sponsors', '#22D3EE',
 'Columna Central de Sponsors: S1 · G1 · MAIN · G2 · S2 (OKX, Binance, Meru, Mesa de Pagos, ATC, NeoForex, Team1)',
 '2–3 voluntarios',
 'Apoyo presencial continuo en la columna central (MAIN, G1, G2, S1, S2)',
 'Columna central de stands · Atención directa a filas de canje de merch',
 'Representamos la calidad del evento ante los Sponsors principales: proactividad total.',
 '["Apoyo presencial directo en los stands centrales (MAIN, G1, G2, S1 y S2: OKX, Binance y sponsors Gold/Silver).","Ayudar paso a paso a los asistentes con link de registro, app y redes sociales.","Agilizar verificación de pasos para canje ordenado de merchandising oficial.","Mantener filas ordenadas sin invadir el pasillo hacia C1–C8 ni C9–C20."]'::jsonb,
 'Distribución final en columna central vertical de Norte a Sur: S1 → G1 → MAIN → G2 → S2. Coordinar directamente con los equipos de OKX (Jerónimo Aldasoro), Binance (Jesús Carreño) y sponsors Gold/Silver.',
 7),

('Z8', 'Logística Móvil, Hidratación y Relevos', 'Floaters / Z8', '#38BDF8',
 'Corredor Central + cobertura rápida Z1–Z7 + exterior (auto propio / Yango)',
 '2 en pico → 4–6 post-pico',
 'Reforzado desde 10:15 AM con ex-Z1',
 'Movilidad total · Respuesta <1 min en alertas bajo regla de 2–3 personas',
 'Si un puesto pide apoyo o relevo, en menos de 60 segundos alguien ya va en camino.',
 '["Cubrir turnos de descanso, baño y almuerzo de puestos fijos (nadie abandona sin relevo).","Responder en <1 min con Ya voy bajo la regla de 2–3 personas.","Distribuir agua y gaseosas de forma constante a todo el staff en sus posiciones.","Ejecutar mandados urgentes fuera o dentro de Fexpocruz con auto propio o Yango."]'::jsonb,
 'Mantener cobertura durante las 3 tandas de almuerzo del staff (12:00 / 12:40 / 13:20 afuera de Fexpocruz, ya que no se puede ingresar comida al pabellón). Coordinar mandados con caja chica de coordinación.',
 8)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  color_hex = EXCLUDED.color_hex,
  location = EXCLUDED.location,
  staff_target = EXCLUDED.staff_target,
  shift_note = EXCLUDED.shift_note,
  access_rule = EXCLUDED.access_rule,
  golden_rule = EXCLUDED.golden_rule,
  bullets = EXCLUDED.bullets,
  details = EXCLUDED.details,
  sort_order = EXCLUDED.sort_order;

-- 2. Dinámicas de Marketing (Playbook de 5 Dinámicas)
INSERT INTO public.dynamics (code, title, badge, description, details, props, sort_order, active) VALUES
('D1', 'Sorteo con Doble Chance (18:30 — 2 Jade Wallet + 2 Trezor)', '1x Historia · 2x Post / Reel / X',
 'Historia etiquetando a @cripto_conf + @criptoPP1 = 1x ticket. Post en Feed, Reel o Post en X con foto/video del evento = 2x (doble oportunidad). Registro rápido escaneando el QR del Backing de Prensa antes de las 18:15.',
 'Objetivo: impulsar publicaciones permanentes en Feed, Reels y X (no solo historias de 24h) para multiplicar el alcance orgánico del evento. Los premios son 2 Blockstream Jade Wallet y 2 Trezor provistos junto a Cripto Bo.',
 '["1x Historia IG/X (@cripto_conf + @criptoPP1)", "2x Post en Feed, Reel o Post en X", "Cierre de lista: 18:15 · Sorteo: 18:30"]'::jsonb, 1, true),

('D2', 'Estación de Letreros "Cripto-Camba" en el Backing de Prensa', '2 Activadores Z6 · Rompehielo',
 'Props rígidos divertidos en el Photocall para eliminar la vergüenza frente a cámara y generar fotos altamente compartibles en feed y X.',
 'Ubicar 2 activadores en el Backing de Prensa invitando a grupos, parejas y asistentes del interior a elegir un letrero, tomarse la foto y también crear su tarjeta digital en criptoconferencia.net/tarjetas.',
 '["Vine por el networking, me quedé por el alpha", "Not your keys, not your coins", "Modo Builder · Cripto Conferencia 2026", "Aquí aprendiendo a no caer en estafas P2P", "Viajé desde [_____] a Santa Cruz"]'::jsonb, 2, true),

('D3', 'Combo Networking + Foto (Sinergia Z5 + Z6)', 'Breaks · Stands · Te conectamos',
 'Cada vez que un relacionador (Z5) conecta a dos personas en la mesa "Te conectamos", en stands o breaks, cierra invitándolas a sacarse una selfie juntos y subirla etiquetando a @cripto_conf.',
 'Esta dinámica resuelve dos objetivos simultáneos: rompe el hielo para asistentes que llegan solos desde otros departamentos y genera contenido auténtico etiquetado durante los breaks de 10:40 y 15:50.',
 '["Fija el contacto real", "Activa ticket del sorteo al instante"]'::jsonb, 3, true),

('D4', 'Micro-entrevistas "15 segundos de Alpha" (Formato Collab)', '1–2 Cazadores Móviles · Vertical',
 'Cazadores móviles graban respuestas rápidas de 15s en formato vertical a asistentes, stands e influencers (Kaplex, Sexy Boy, Arzak, Dagon, Portu Geek, Chivito Carrasco, Janiel) solicitando publicación en colaboración (Collab) con @cripto_conf.',
 'Preguntas sugeridas: "¿Cuál fue el mejor tip que te llevás hoy?", "¿Por qué USDT cambió tu forma de cobrar/importar?" o "¿Qué consejo le das a alguien que recién entra a cripto en Bolivia?". Grabar siempre en 9:16 con buen audio.',
 '["Formato vertical 9:16", "Solicitar Collab con @cripto_conf"]'::jsonb, 4, true),

('D5', '"Minuto Foto" desde el Escenario Principal', 'Pantalla LED · 10:00 y 15:00',
 'Coordinación con la presentadora para proyectar el QR gigante de @cripto_conf en pantalla LED justo antes de los breaks (10:00 AM y 15:00 PM) e invitar a todo el auditorio a subir la foto del momento.',
 'A las 09:55 y 14:55, el capitán de Z6 confirma con cabina de sonido/visuales que el QR esté listo para proyectarse y toma foto panorámica desde frente al escenario con todo el auditorio.',
 '["10:00 AM (antes Break 1)", "15:00 PM (antes Break tarde)"]'::jsonb, 5, true)
ON CONFLICT (code) DO UPDATE SET
  title = EXCLUDED.title,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  details = EXCLUDED.details,
  props = EXCLUDED.props,
  sort_order = EXCLUDED.sort_order;

-- 3. Cronogramas Oficiales Enriquecidos (idempotente)
DELETE FROM public.schedule_items;

-- 3A. Cronograma Operativo Staff
INSERT INTO public.schedule_items (track, event_day, start_time, end_time, title, speaker, org, category, is_sponsor_priority, notes, details, sort_order) VALUES
('staff', '2026-12-11', '18:00', '19:00', 'Reconocimiento opcional en Pabellón Brasil', 'Kevin y Robson', 'Staff', 'Pre-evento', false,
 'Ingreso por Puerta Principal (al lado del Pabellón Sirio). Validar puertas, stands, backing y VIP.',
 'Recorrido físico de 60 minutos para ubicar Ingreso Sur (Roca y Coronado / C. Quebracho), puerta única de Sala de Talleres (~250 sillas), stands Binance/OKX/ATC/Mesa de Pagos/Meru, Backing de Prensa y acceso Backstage VIP. Nota: a las 19:00 en Delta Cowork (Equipetrol) ocurre la conferencia de prensa y cóctel exclusivo VIP/prensa/expositores.', 1),

('staff', '2026-12-12', '06:30', '06:50', 'Llegada temprana recomendada', 'Staff', 'Fexpocruz', 'Pre-ingreso', false,
 'Prever tráfico matutino en av. Roca y Coronado y 3er Anillo Externo.',
 'Llegar con margen permite estacionar/ingresar sin apuro, recibir poleras y credenciales, y hacer check-in en la app en estado "En puesto".', 2),

('staff', '2026-12-12', '07:00', '08:00', 'Briefing obligatorio + Entrega de kits', 'Kevin y Robson', 'Pabellón Brasil', 'Obligatorio', false,
 'Entrega de poleras/gafetes staff, confirmación de capitanes, Lista Especial a Z1 y montaje Backing.',
 'Asistencia 100% obligatoria a las 07:00 AM en punto. Se reparten poleras oficiales, gafetes de staff, se entrega la Lista Especial (ganadores comunidades e invitados VIP) a mesa Z1, se montan los letreros Cripto-Camba + QR del sorteo en el Backing y se valida la ubicación de los 2 guardias de seguridad.', 3),

('staff', '2026-12-12', '08:00', '08:30', 'Despliegue total y pruebas técnicas', 'Z1–Z8', 'Todo el pabellón', 'Arranque', false,
 'Prueba de sistema Ticketeg, Lista Especial, gafetes General/Talleres y Manillas VIP. 08:30 apertura de puertas.',
 'Todos los voluntarios en sus posiciones asignadas antes de las 08:15. Z1 prueba lectores Ticketeg y separa filas VIP vs General/Talleres; Z2 valida señalización de 2 filas VIP; Z3 despeja puerta única; Z4 confirma cobertura VIP.', 4),

('staff', '2026-12-12', '08:00', '09:00', 'PICO CRÍTICO DE ACREDITACIÓN (Ticketeg + 3 Vol.)', 'Z1 + Ticketeg', 'Ingreso Sur', 'Pico Crítico', true,
 '2 operadores Ticketeg + mín. 3 voluntarios capacitados + mesa Lista Especial + filas separadas VIP vs. General/Taller.',
 'Ventana de mayor volumen de ingreso. Recordar regla estricta de credenciales: SOLO VIP/Speakers/Sponsors reciben Manilla VIP; Talleres recibe Gafete Talleres; General recibe Gafete General. Lista Especial valida en mesa directa fuera de Ticketeg.', 5),

('staff', '2026-12-12', '10:00', '10:15', 'Minuto Foto en LED + Rebalanceo de Personal', 'Z1 → Z8 / Z2', 'Escenario & Puerta', 'Rebalanceo', false,
 '10:00 Minuto Foto en LED. 10:15 Z1 queda con 2 fijos; 4–6 voluntarios pasan a Z8 (relevos) y Z2 (escenario).',
 'Tras pasar el pico de acreditación, Kevin/Robson ejecutan reasignación desde la app para liberar personal de Z1 hacia Z8 (relevos/hidratación) y Z2 (bienvenida y llenado de auditorio).', 6),

('staff', '2026-12-12', '12:00', '14:00', 'Almuerzo escalonado afuera de Fexpocruz', 'Tandas 1, 2 y 3', 'Restaurante Aliado', 'Almuerzo', false,
 'Prohibido ingresar comida a Fexpocruz. Salida por tandas (12:00 / 12:40 / 13:20) con relevo Z8.',
 'Fexpocruz no permite ingresar comida al pabellón. Todo el staff sale en 3 tandas coordinadas (12:00, 12:40 y 13:20) al restaurante aliado cercano, marcando su estado en la app como "En almuerzo (Fuera)" y volviendo a "En puesto" al regresar. Se respetan las restricciones alimentarias registradas.', 7),

('staff', '2026-12-12', '13:00', '13:15', 'Cambio de turno AM → PM', 'Z1, Z2, Z3, Z4', 'Puestos fijos', 'Rotación', false,
 'Rotación de puestos estáticos para que nadie quede parado toda la jornada en un mismo lugar.',
 'Traspaso ordenado de novedades en puerta de Talleres (Z3), Backstage VIP (Z4) y Acreditación (Z1). Ningún puesto se deja descubierto durante el relevo.', 8),

('staff', '2026-12-12', '15:00', '15:15', 'Minuto Foto tarde + Convocatoria Sponsors', 'Z2 + Z6', 'Escenario Principal', 'Prioridad', true,
 'Proyección QR en LED + movilización activa para llenar sala en charlas de sponsors de la tarde.',
 'Misión crítica de tarde: Z2 y Z5 invitan amablemente a quienes están en pasillos/stands a ingresar al Escenario Principal 10 minutos antes de las charlas de OKX, ATC Red Enlace y Mesa de Pagos.', 9),

('staff', '2026-12-12', '18:15', '19:00', 'Cierre de lista Sorteo (18:15) y Sorteo 18:30', 'Z6 + Escenario', 'Escenario Principal', 'Cierre', false,
 'Sorteo de 2 Jade Wallet + 2 Trezor (1x Historia / 2x Post-Reel-X). Despedida ordenada y cierre de puestos.',
 'A las 18:15 Z6 cierra la planilla oficial del sorteo y la entrega en escenario. A las 18:30 se sortean las 4 hardware wallets validando que los ganadores etiquetaron a @cripto_conf y @criptoPP1. Luego se recogen sobrantes y señalética.', 10);

-- 3B. Cronograma Escenario Principal (100% fiel a criptoconferencia.net + detalles enriquecidos)
INSERT INTO public.schedule_items (track, event_day, start_time, end_time, title, speaker, org, category, is_sponsor_priority, notes, details, sort_order) VALUES
('main_stage', '2026-12-12', '08:30', '09:00', 'Acreditaciones y merchandising a los primeros en llegar', 'Equipo Z1 / Ticketeg', 'Pabellón Brasil', 'Registro', false,
 'Manilla solo VIP/Speakers/Sponsors; Gafete a General y Talleres.',
 'Apertura oficial de puertas. Entrega de credenciales y bienvenida en pasillo central. Los primeros asistentes reciben merchandising en zona de registro y stands.', 1),

('main_stage', '2026-12-12', '09:00', '09:20', 'Inauguración oficial del evento', 'Alison Berbetty', 'Co-Organizadora · Cripto Conferencia', 'Inauguración', false,
 'Llenar filas delanteras; custodiar 2 primeras filas VIP.',
 'Apertura institucional de la 7ª edición de Cripto Conferencia Bolivia por Alison Berbetty (Abogada e Ing. en Sistemas, fundadora de Mujeres TICS y Core Team de Ethereum Bolivia).', 2),

('main_stage', '2026-12-12', '09:20', '09:40', 'Cómo beneficiarse si Bolivia es un país estratégico para Blockchain y cripto a nivel internacional', 'Pedro Rey (Criptopepe1)', 'Fundador de Criptoconferencia', 'Conferencia', false,
 'Charla inaugural de visión del ecosistema boliviano.',
 'Pedro Rey (CriptoEducador desde 2017, docente de criptoeconomía en Universidad de Cuyo, fundador de Ethereum Bolivia y ex OKX/Binance) analiza las oportunidades reales de Bolivia en la economía cripto regional.', 3),

('main_stage', '2026-12-12', '09:40', '10:10', 'La visión de Binance para Bolivia y para qué se puede usar su app', 'Jesús Carreño', 'Binance LATAM (Main Stand)', 'Conferencia', true,
 'PRIORIDAD MAIN SPONSOR — Stand P1 Binance.',
 'Jesús Carreño (P2P Growth Manager en Binance LATAM, experiencia P2P desde 2017) presenta el roadmap de Binance en Bolivia, pagos con Binance Pay, ecosistema P2P y herramientas prácticas de la app.', 4),

('main_stage', '2026-12-12', '10:10', '10:40', 'Soluciones financieras globales para usuarios y empresas', 'Yoser Rodríguez Erazo', 'Meru (Sponsor Gold)', 'Conferencia', true,
 'PRIORIDAD SPONSOR GOLD — Stand Meru.',
 'Yoser Rodríguez Erazo (Cofundador de Meru) explica cómo personas, freelancers y empresas en Bolivia pueden recibir pagos internacionales, gestionar cuentas en USD/EUR y operar con stablecoins sin fricciones.', 5),

('main_stage', '2026-12-12', '10:40', '11:10', 'Descanso, networking y regalos de merch en stands', 'Z5 + Z6 + Z7', 'Zona de Stands & Coffee Break', 'Networking', false,
 'Activar Mesa "Te conectamos", Photocall con letreros Cripto-Camba y filas ordenadas en Binance/OKX.',
 'Primer bloque de coffee break y activación comercial. Z6 aprovecha para grabar micro-entrevistas "15 segundos de Alpha" y recordar el QR del sorteo 18:30.', 6),

('main_stage', '2026-12-12', '11:10', '11:40', 'Panel del ecosistema local', 'CABLOCK, Ethereum Bolivia, Asoblockchain y Bitcoin Research', 'Comunidades & Cámaras', 'Panel', false,
 'Referentes locales (incl. Galo Salame de CABLOCK y Achachilabtc de Bitcoin Research).',
 'Conversatorio con las principales organizaciones que impulsan educación, investigación y adopción blockchain en Bolivia.', 7),

('main_stage', '2026-12-12', '11:40', '12:00', 'Innovación en pagos digitales y activos virtuales (ATC Red Enlace / Invitado)', 'José Luis Zegarra Nolasco / Invitado', 'ATC Red Enlace', 'Conferencia', true,
 'PRIORIDAD SPONSOR — Z2 convocar público 10 min antes.',
 'ATC Red Enlace habilitó cobros con activos virtuales (USDT en Tron, USDC en Polygon y QR Binance) en sus equipos POS naranjas y comercio electrónico EON en Bolivia. José Luis Zegarra Nolasco es Gerente de Innovación y Transformación Digital en ATC Red Enlace.', 8),

('main_stage', '2026-12-12', '12:00', '12:30', 'Infraestructura financiera y pagos internacionales', 'Brako Zabala', 'Mesa de Pagos (Sponsor Gold)', 'Conferencia', true,
 'PRIORIDAD SPONSOR GOLD — Z2 llenar filas delanteras.',
 'Brako Zabala presenta las soluciones B2B de Mesa de Pagos para importadores, exportadores y empresas bolivianas que necesitan liquidez y pagos internacionales auditables conectando fiat con stablecoins.', 9),

('main_stage', '2026-12-12', '12:30', '14:00', 'Break de Almuerzo', 'Asistentes y Staff (tandas)', 'Exterior / Restaurantes Aliados', 'Break', false,
 'Derivar asistentes al Patio de Comidas exterior y restaurantes frente a Fexpocruz.',
 'Receso principal de mediodía. Recordar a los asistentes que no se puede ingresar alimentos al pabellón y que las conferencias retoman puntual a las 14:00.', 10),

('main_stage', '2026-12-12', '14:00', '14:20', 'Cómo las cripto salvaron a mi empresa, importadora o negocio', 'Panel de empresarios y operadores (incl. NeoForex / Stereum)', 'Empresas & Fintech', 'Panel', false,
 'Reforzar ingreso desde pasillos tras el almuerzo.',
 'Casos reales de empresarios bolivianos e importadores que superaron restricciones cambiarias usando pagos internacionales con USDT, mesas OTC y plataformas como NeoForex y Stereum.', 11),

('main_stage', '2026-12-12', '14:20', '14:50', 'Regulación de las criptomonedas en Bolivia', 'Autoridad invitada / Oscar Mario Tomianovic', 'Regulación & Política Pública', 'Conferencia', false,
 'Análisis del marco normativo y oportunidades regulatorias en Bolivia.',
 'Revisión del panorama regulatorio tras el levantamiento de la prohibición cripto en Bolivia, retos de cumplimiento bancario y reformas para libertad económica.', 12),

('main_stage', '2026-12-12', '14:50', '15:20', 'Lanzamiento oficial de OKX Exchange: soluciones y oportunidades', 'Jerónimo Aldasoro', 'OKX Exchange (Main Sponsor)', 'Conferencia', true,
 'PRIORIDAD MAIN SPONSOR — Stand OKX + Minuto Foto 15:00.',
 'Jerónimo Aldasoro (Senior P2P Operations Manager LATAM en OKX) presenta oficialmente las soluciones de OKX Exchange, P2P y billetera Web3 para usuarios y operadores en Bolivia.', 13),

('main_stage', '2026-12-12', '15:20', '15:50', 'Cómo generar rendimientos en Finanzas Descentralizadas (DeFi) y Soluciones Sponsor', 'Representante plataforma DeFi / Sponsors Tarde', 'DeFi & Sponsors', 'Conferencia', true,
 'PRIORIDAD SPONSOR TARDE — Misión crítica Z2 llenar auditorio.',
 'Estrategias de rendimiento en DeFi, manejo responsable de riesgo y soluciones financieras de los sponsors oficiales.', 14),

('main_stage', '2026-12-12', '15:50', '16:20', 'Descanso, networking y regalos de merch en stands', 'Z5 + Z6 + Z7', 'Zona Central & Stands', 'Networking', false,
 'Recordar doble chance del sorteo 18:30 (2x Post/Reel/X) con @cripto_conf + @criptoPP1.',
 'Último coffee break de la tarde. Oportunidad clave para cerrar conexiones en la mesa "Te conectamos" y completar canjes de merch en Binance y OKX.', 15),

('main_stage', '2026-12-12', '16:20', '16:50', 'Panel picante sin filtros para tocar temas incómodos pero necesarios', '5 influencers y educadores internacionales', 'Panel Internacional', 'Panel', false,
 'Alta convocatoria — Z6 grabar clips verticales 15s.',
 'Debate directo y sin filtros sobre mitos del mercado cripto, promesas falsas, trading, influencers y realidad del ecosistema en LATAM.', 16),

('main_stage', '2026-12-12', '16:50', '17:20', 'Cómo detectar estafas, Connect y USDT falsos, y solucionar denuncias a operadores P2P', 'Joxes (wonderland.xyz) / Invitado especial', 'CriptoSeguridad', 'Conferencia', false,
 'Tema clave de prevención de fraude P2P en Bolivia.',
 'Joxes (Architect en wonderland.xyz) y especialistas explican cómo identificar contratos de USDT falsos, esquemas piramidales, estafas de triangulación P2P y protocolos de protección.', 17),

('main_stage', '2026-12-12', '17:20', '17:50', 'Regulación y desafíos de adopción cotidiana e institucional', 'Fernanda Iriarte, F. Fabián Espinoza y especialistas legales', 'Panel Legal Fintech', 'Panel', false,
 'Panel con abogados especialistas en fintech, derecho informático y compliance.',
 'Participan Fernanda Iriarte (abogada especialista en regulación fintech y cumplimiento normativo) y F. Fabián Espinoza Valencia (doctorando en Ciencias Jurídicas UCA y magíster en Derecho Informático U. Barcelona).', 18),

('main_stage', '2026-12-12', '17:50', '18:10', 'Reprogramando el poder: Bitcoin, tokenización, IA y nuevas arquitecturas / Empresa internacional', 'Paola Eguía (Cryptolú) / Invitado internacional', 'Innovación & Web3', 'Conferencia', false,
 'Cruce de Bitcoin, tokenización, inteligencia artificial y nueva arquitectura financiera.',
 'Paola Eguía (fundadora de CriptoLu Journal) y referentes del ecosistema exploran el impacto de IA, tokenización y mercados digitales en la región.', 19),

('main_stage', '2026-12-12', '18:10', '18:30', 'Qué pasará con el dólar, la economía y USDT en Bolivia', 'Wilboor Brun', 'Centro de Estudios Públicos POPULI', 'Conferencia', false,
 '18:15 Z6 cierra lista oficial del sorteo.',
 'Wilboor Brun (economista boliviano, cofundador y presidente de POPULI) analiza el tipo de cambio, la coyuntura macroeconómica de Bolivia y el rol estructural de USDT.', 20),

('main_stage', '2026-12-12', '18:30', '19:00', 'Panel de Cierre: Bitcoin, autocustodia y libertad + Sorteo Oficial (2 Jade + 2 Trezor)', 'Achachilabtc, Rodrigo Rivero, Pedro Rey y Z6', 'Escenario Principal', 'Sorteo', true,
 'Validar ganadores en vivo con etiqueta @cripto_conf + @criptoPP1.',
 'Cierre magistral sobre autocustodia ("¡Sin tus llaves, sin tus criptos!"), criptografía poscuántica y libertad financiera, seguido por el sorteo oficial de 2 Jade Wallet y 2 Trezor.', 21);

-- 3C. Cronograma Sala de Talleres (14 bloques exactos de criptoconferencia.net · Control: Gafete Talleres o Manilla VIP)
INSERT INTO public.schedule_items (track, event_day, start_time, end_time, title, speaker, org, category, is_sponsor_priority, notes, details, sort_order) VALUES
('workshops', '2026-12-12', '09:40', '10:10', 'Autocustodia de criptos y billeteras frías', 'Cripto Bo (y Rodrigo Rivero)', 'Proveedor oficial Trezor / Jade / Tangem', 'Taller', false,
 'Control estricto en puerta única: solo Gafete Talleres o Manilla VIP.',
 'Demostración práctica paso a paso de configuración de hardware wallets (Trezor, Blockstream Jade y Tangem), resguardo seguro de frase semilla y errores críticos a evitar.', 1),

('workshops', '2026-12-12', '10:10', '11:00', 'Cómo ser comerciante verificado en Binance y herramientas avanzadas P2P', 'Jesús Carreño', 'P2P Growth Manager · Binance LATAM', 'Taller', true,
 'ALTA DEMANDA — Vigilar aforo 260 sillas (120 + 140) en puerta única.',
 'Requisitos oficiales, métricas clave, gestión de disputas y herramientas profesionales para operar eficientemente como comerciante verificado en Binance P2P.', 2),

('workshops', '2026-12-12', '11:00', '11:30', 'Descanso, networking y regalos de merch en stands', 'Equipo Z3', 'Pasillo Central', 'Networking', false,
 'Despejar pasillo frente a la puerta única de Talleres.',
 'Pausa de 30 minutos para visitar stands, hidratación y coffee break.', 3),

('workshops', '2026-12-12', '11:30', '12:00', 'Cómo conseguir trabajo remoto con sueldo en dólares o USDT en empresas cripto', 'Especialista Web3', 'Talento & Empleo Remoto', 'Taller', false,
 'Habilidades más demandadas y portales para aplicar a roles Web3.',
 'Qué conocimientos técnicos y no técnicos valoran las empresas cripto internacionales, cómo estructurar el portafolio y cómo cobrar de forma segura en USD o USDT desde Bolivia.', 4),

('workshops', '2026-12-12', '12:00', '14:00', 'Break de Almuerzo', 'Z3 Rotación AM → PM', 'Exterior', 'Break', false,
 '13:00 cambio de turno Z3 AM → PM sin dejar puerta desatendida.',
 'Receso de almuerzo. A las 13:45 reabrir puerta validando únicamente Gafete Talleres o Manilla VIP.', 5),

('workshops', '2026-12-12', '14:00', '14:40', 'Trading de criptomonedas, bots y análisis de mercado', 'Aron Calcina (ARSAC) / Trader invitado', 'Trading & Automatización', 'Taller', false,
 'Solo Gafete Talleres o Manilla VIP.',
 'Lectura de estructura de mercado, gestión de riesgo e introducción al poder de los bots de trading automatizado.', 6),

('workshops', '2026-12-12', '14:40', '15:10', 'Cripto seguridad, hackeos, USDT falsos y operación segura con montos grandes', 'Joxes / Analista en ciberseguridad', 'wonderland.xyz / Seguridad', 'Taller', false,
 'Taller práctico de prevención de drenaje de wallets y fraudes OTC.',
 'Cómo verificar contratos reales de USDT/USDC, revocar permisos maliciosos, blindar dispositivos y establecer protocolos operativos al mover montos altos.', 7),

('workshops', '2026-12-12', '15:10', '15:40', 'Descanso, networking y regalos de merch en stands', 'Equipo Z3', 'Pasillo Central', 'Networking', false,
 'Preparar fila ordenada para el taller de OKX P2P (alta demanda).',
 'Pausa de 30 minutos antes del bloque fuerte de P2P de la tarde.', 8),

('workshops', '2026-12-12', '15:40', '16:20', 'Cómo ser comerciante verificado en OKX P2P y vivir de este trabajo', 'Jerónimo Aldasoro', 'Senior P2P Ops Manager LATAM · OKX', 'Taller', true,
 'ALTA DEMANDA — Control estricto en puerta única (260 sillas).',
 'Guía directa desde el equipo oficial de OKX LATAM para postular, escalar volumen y superar los desafíos operativos diarios del comercio P2P profesional.', 9),

('workshops', '2026-12-12', '16:20', '17:00', 'Estrategias para escalar en P2P (+2 millones USDT cada 10 días)', 'Rodrigo Navarro (GOATexchange)', 'Operador P2P / OTC Senior', 'Taller', false,
 'Diferencia entre un novato y un operador profesional en OKX y Binance.',
 'Rodrigo Navarro (10 años en ecosistemas cripto, arbitraje de divisas y liquidez OTC de gran escala en GOATexchange) comparte sistemas reales de rotación, márgenes y control de riesgo.', 10),

('workshops', '2026-12-12', '17:00', '17:30', 'Cómo evitar bloqueos bancarios, certificados y tributación para P2P y OTC', 'Contador y abogado especialista en tributación', 'Legal & Fiscal Bolivia', 'Taller', false,
 'Respaldo documental, trazabilidad y cumplimiento bancario.',
 'Buenas prácticas contables, contratos, respaldos de origen de fondos y criterios tributarios para evitar bloqueos de cuentas bancarias al operar P2P y OTC en Bolivia.', 11),

('workshops', '2026-12-12', '17:30', '18:00', 'Enviar y recibir dinero entre AR, BO, BR, ES, CN, CL y EE. UU. con costos mínimos', 'Especialista Pagos Internacionales (NeoForex / Meru)', 'Pagos Globales', 'Taller', false,
 'Rutas prácticas con USDT P2P y plataformas para personas y empresas.',
 'Comparativa real de corredores internacionales (proveedores en China, cobros desde EE. UU./Europa y remesas en Sudamérica) optimizando comisiones y tiempos de liquidación.', 12),

('workshops', '2026-12-12', '18:00', '18:30', 'Análisis on-chain y rastreo forense de billeteras con Arkham Intelligence', 'Ing. Mijael Mérida', 'Forense Web3', 'Taller', false,
 'Rastreo de inversiones, robos y evidencia para abogados y fiscales.',
 'Taller técnico práctico con Arkham Intelligence para seguir flujos on-chain, identificar etiquetas de exchanges y documentar pruebas válidas en casos legales.', 13),

('workshops', '2026-12-12', '18:30', '19:00', 'Cómo crear una cartera de inversión de Bitcoin/altcoins y gestionar el riesgo', 'Inversor internacional invitado', 'Inversión & Portafolio', 'Taller', false,
 'Al concluir invitar a todos al Escenario Principal para el cierre y sorteo.',
 'Criterios de asignación de capital, ciclos de mercado, DCA en Bitcoin y control emocional del riesgo.', 14);

-- 4. Directorio de Bolsillo Completo y Enriquecido (Sponsors, Speakers, Empresas, Aliados, Influencers, Logística)
DELETE FROM public.directory_entries;

INSERT INTO public.directory_entries (category, name, subtitle, zone_id, stand_code, summary, highlight, social_handle, details, sort_order) VALUES
-- MAIN, GOLD & SILVER SPONSORS + EMPRESAS CLAVE
('sponsor', 'OKX', 'Main Sponsor · Exchange Global & Web3 Wallet', 'Z7', 'P2',
 'Lanzamiento oficial en Bolivia con soluciones P2P, trading avanzado y billetera Web3 autocustodia.',
 'Dinámica merch: descarga/registro + seguimiento en redes con apoyo Z7. Charla 14:50 + Taller 15:40.',
 '@okx',
 'Representado por Jerónimo Aldasoro (Senior P2P Operations Manager LATAM). Stand principal con alto flujo de registro y canje de merchandising oficial.', 1),

('sponsor', 'Binance', 'Main / Gold Sponsor · Exchange Líder Mundial & P2P', 'Z7', 'P1',
 'El exchange cripto más grande del mundo: Binance P2P, Binance Pay y educación financiera en Bolivia.',
 'Dinámica merch: registro por link + pasos app/redes con apoyo Z7. Charla 09:40 + Taller 10:10.',
 '@binancees',
 'Representado por Jesús Carreño (P2P Growth Manager LATAM). Punto clave para asistentes que buscan abrir cuenta, usar Binance Pay o convertirse en comerciantes verificados P2P.', 2),

('sponsor', 'ATC Red Enlace', 'Sponsor Gold · Red de Medios de Pago Bolivia', 'Z5', '17 / 19',
 'Red líder de pagos electrónicos en Bolivia: habilitó cobros con Activos Virtuales (USDT Tron, USDC Polygon y QR Binance) en equipos POS naranjas y EON.',
 'PRIORIDAD TARDE: llenar Escenario Principal en su charla. Conectar comercios y empresas interesadas en cobrar cripto.',
 '@redenlacebo',
 'Representado por José Luis Zegarra Nolasco (Gerente de Innovación y Transformación Digital). Ideal para comercios, hoteles, restaurantes y empresas bolivianas que desean aceptar pagos digitales/cripto formalmente.', 3),

('sponsor', 'Mesa de Pagos', 'Sponsor Gold · Infraestructura y Pagos Internacionales B2B', 'Z5', '18 / 20',
 'Soluciones de liquidez y pagos internacionales B2B conectando bolivianos/fiat con stablecoins para importadores y empresas.',
 'PRIORIDAD: llenar Escenario Principal (12:00 Brako Zabala) + conectar importadores desde Z5.',
 '@mesadepagos',
 'Provee a empresas, importadores y exportadores vías formales y auditables para liquidar pagos al exterior ante la escasez de divisas.', 4),

('sponsor', 'Meru', 'Sponsor Gold · Billetera Global USD/EUR y Stablecoins', 'Z5', '21',
 'Plataforma financiera sin fronteras con atención en Santa Cruz: cuentas en USD/EUR, tarjetas internacionales, remesas y stablecoins.',
 'Charla 10:10 (Yoser Rodríguez Erazo). Ideal para freelancers, trabajadores remotos y empresas.',
 '@getmeru',
 'Representado por su cofundador Yoser Rodríguez Erazo. Muy consultado por asistentes que trabajan remoto o necesitan recibir/enviar dinero del exterior.', 5),

('sponsor', 'NeoForex', 'Sponsor Silver · Fintech Boliviana de Pagos Internacionales & OTC', 'Z5', '13–18',
 'Fintech boliviana especializada en pagos internacionales a proveedores del exterior y operaciones OTC de compra/venta de activos digitales.',
 'Fundada y liderada por Anahí Orias. Conectar con importadores y empresarios bolivianos.',
 '@neoforex',
 'Ayuda a empresas en Bolivia a pagar a proveedores internacionales (China, EE. UU., región) y recibir fondos del exterior mediante activos digitales.', 6),

('sponsor', 'Team1 (Avalanche)', 'Sponsor Silver · Comunidad Global de Builders', 'Z5', '13–18',
 'Red global de builders, desarrolladores y emprendedores construyendo sobre el ecosistema Avalanche.',
 'Conectar programadores, startups y estudiantes universitarios interesados en Web3.',
 '@avaxteam1',
 'Punto ideal para asistentes técnicos que preguntan sobre hackathons, grants y desarrollo de aplicaciones descentralizadas.', 7),

('sponsor', 'Stereum', 'Empresa Fintech · Infraestructura de Pagos Cripto en Bolivia', 'Z5', 'Aliados',
 'Infraestructura de pagos constituida en Bolivia que conecta activos digitales (stablecoins) con monedas locales y la economía real.',
 'Liderada por Ricardo Laredo (CEO). Conectar con negocios y comercios.',
 '@stereum',
 'Parte del bloque de aliados e infraestructura fintech local presente en la conferencia.', 8),

('sponsor', 'Cripto Bo (criptoB)', 'Aliado Oficial · Proveedor Hardware Wallets (Trezor, Jade, Tangem)', 'Z3', 'Talleres / Stands',
 'Proveedor oficial en Bolivia de billeteras frías Trezor, Blockstream Jade, Tangem y educación en autocustodia ("Not your keys, not your cryptos").',
 'Dicta el Taller 09:40 de Autocustodia + hardware wallets del Sorteo 18:30.',
 '@cripto_conf',
 'Referencia directa para cualquier asistente que pregunte dónde comprar una billetera fría original y segura en Bolivia.', 9),

('sponsor', 'Gobernación de Santa Cruz (SCZ)', 'Aliado Institucional', 'Z5', 'Institucional',
 'Gobierno Autónomo Departamental de Santa Cruz — respaldo institucional al ecosistema tecnológico y de innovación.',
 'Atención protocolar y derivación inmediata a Dirección General / Área VIP (Z4).',
 '@gob_santacruz',
 'Recibir a sus representantes en Ingreso Sur (fila VIP) y acompañarlos hacia Backstage/VIP o las 2 primeras filas reservadas.', 10),

-- ORGANIZADORES & SPEAKERS CONFIRMADOS (17+ de criptoconferencia.net)
('speaker', 'Pedro Rey (Criptopepe1)', 'Fundador de Criptoconferencia · Dirección General', 'Z2', 'Escenario / VIP',
 'CriptoEducador desde 2017, docente de criptoeconomía (U. de Cuyo), fundador de Ethereum Bolivia y ex OKX y Binance.',
 'Charla 09:20 + Cierre y Sorteo 18:30. Etiquetar siempre @criptoPP1 en el sorteo.',
 '@criptoPP1',
 'Dirección General del evento. Más de 50K seguidores en TikTok y referente clave del ecosistema cripto boliviano.', 11),

('speaker', 'Alison Berbetty', 'Co-Organizadora · Referente Cripto & Mujeres TICS', 'Z2', 'Escenario / VIP',
 'Abogada e Ing. en Sistemas, fundadora de Mujeres TICS, Core Team de Ethereum Bolivia y organizadora de eventos masivos fintech.',
 'Inauguración oficial 09:00 AM en Escenario Principal.',
 '@cripto_conf',
 'Co-organizadora principal de Cripto Conferencia 2026.', 12),

('speaker', 'Jesús Carreño', 'P2P Growth Manager · Binance LATAM', 'Z7', 'P1 / Escenario',
 'Experiencia en comercio P2P desde 2017 y exchanges centralizados desde 2020; lidera el crecimiento P2P de Binance en Latinoamérica.',
 'Charla 09:40 (Escenario Principal) + Taller 10:10 (Sala de Talleres).',
 '@binancees',
 'Acceso VIP / Backstage (Z4). Uno de los speakers más buscados por operadores P2P.', 13),

('speaker', 'Jerónimo Aldasoro', 'Senior P2P Operations Manager LATAM · OKX', 'Z7', 'P2 / Escenario',
 'Responsable de la gestión y operaciones del ecosistema P2P de OKX para toda Latinoamérica.',
 'Lanzamiento OKX 14:50 (Principal) + Taller OKX P2P 15:40 (Talleres).',
 '@okx',
 'Acceso VIP / Backstage (Z4). Lidera el lanzamiento oficial de OKX en el evento.', 14),

('speaker', 'Yoser Rodríguez Erazo', 'Cofundador · Meru', 'Z5', '21 / Escenario',
 'Cofundador de Meru, enfocado en desarrollo de soluciones financieras digitales sin fronteras.',
 'Charla 10:10 (Escenario Principal).',
 '@getmeru',
 'Acceso VIP / Backstage (Z4).', 15),

('speaker', 'José Luis Zegarra Nolasco', 'Gerente de Innovación y Transf. Digital · ATC Red Enlace', 'Z2', '17 / Escenario',
 'Ejecutivo líder de innovación y transformación digital en ATC Red Enlace Bolivia.',
 'Charla de pagos digitales y activos virtuales (Prioridad Sponsor).',
 '@redenlacebo',
 'Acceso VIP / Backstage (Z4).', 16),

('speaker', 'Brako Zabala', 'Representante · Mesa de Pagos', 'Z5', '18 / Escenario',
 'Especialista en infraestructura financiera y pagos internacionales B2B.',
 'Charla 12:00 (Prioridad Sponsor Gold).',
 '@mesadepagos',
 'Acceso VIP / Backstage (Z4).', 17),

('speaker', 'Anahí Orias', 'Fundadora y CEO · NeoForex', 'Z5', 'Escenario / VIP',
 'Abogada y empresaria boliviana al frente de 3 empresas; lidera NeoForex en pagos internacionales y operaciones OTC.',
 'Referente para empresarios e importadores bolivianos.',
 '@neoforex',
 'Acceso VIP / Backstage (Z4). Conectar con dueños de importadoras que consulten pagos al exterior.', 18),

('speaker', 'Rodrigo Navarro', 'Operador P2P & OTC · GOATexchange', 'Z3', 'Talleres / VIP',
 'Ingeniero Comercial con 10 años en mercados cripto, pionero en operaciones OTC de gran escala, arbitraje y gestión de liquidez.',
 'Taller 16:20: Estrategias para escalar en P2P (+2M USDT cada 10 días).',
 '',
 'Referente técnico en operación profesional P2P en OKX y Binance.', 19),

('speaker', 'Wilboor Brun', 'Economista · Presidente Centro de Estudios Públicos POPULI', 'Z2', 'Escenario / VIP',
 'Economista boliviano, cofundador y presidente de POPULI; analiza macroeconomía, políticas públicas y reformas en Bolivia.',
 'Charla 18:10: El dólar, la economía y los USDT: ¿Hacia dónde vamos?',
 '',
 'Uno de los cierres de mayor interés para empresarios y público general.', 20),

('speaker', 'Paola Eguía (Cryptolú)', 'Fundadora · CriptoLu Journal', 'Z2', 'Escenario / VIP',
 'Especialista en blockchain, análisis on-chain y mercados; impulsa educación financiera y cobertura periodística cripto en Bolivia.',
 'Tema: Reprogramando el poder — Bitcoin, tokenización, IA y vibe coding.',
 '@criptolu_11',
 'Referente clave de prensa y comunidad femenina en cripto.', 21),

('speaker', 'Joxes', 'Architect · wonderland.xyz', 'Z2', 'Escenario / Talleres',
 'Arquitecto Web3 especializado en seguridad blockchain, auditoría y prevención de ataques.',
 'Tema: CriptoSeguridad, USDTs falsos, hackeos y estafas cripto.',
 '',
 'Charla 16:50 (Principal) / Taller 14:40 (Cripto seguridad).', 22),

('speaker', 'Fernanda Iriarte', 'Abogada Especialista en Regulación Fintech', 'Z2', 'Escenario / VIP',
 'Abogada enfocada en regulación fintech, licenciamiento, cumplimiento normativo y ciberseguridad para modelos digitales.',
 'Panel de Regulación 17:20 en Escenario Principal.',
 '',
 'Referente legal para empresas que consultan compliance y regulación cripto.', 23),

('speaker', 'F. Fabián Espinoza Valencia', 'Doctorando en Ciencias Jurídicas · Derecho Informático', 'Z2', 'Escenario / VIP',
 'Doctorando en Ciencias Jurídicas (UCA) y Magíster en Derecho Informático (Universidad de Barcelona).',
 'Panel Legal / Regulación.',
 '',
 'Especialista en marco legal de activos digitales.', 24),

('speaker', 'Oscar Mario Tomianovic', 'Politólogo, Analista Económico y Docente Universitario', 'Z2', 'Escenario / VIP',
 'Analiza los desafíos económicos de Bolivia con énfasis en libertad económica y reformas regulatorias estructurales.',
 'Bloque de Regulación en Escenario Principal.',
 '',
 'Acceso VIP / Backstage (Z4).', 25),

('speaker', 'Galo Salame', 'CGO de GlobanX y Vocal de CABLOCK', 'Z2', 'Escenario / VIP',
 'Directivo de GlobanX, vocal de la Cámara Boliviana de Blockchain (CABLOCK) y docente en CENACE UPSA y Academy CAINCO.',
 'Panel del ecosistema local 11:10.',
 '',
 'Excelente contacto para conectar ejecutivos, universidades y gremios empresariales.', 26),

('speaker', 'Ricardo Laredo', 'CEO · Stereum', 'Z2', 'Escenario / VIP',
 'CEO de Stereum, infraestructura boliviana de pagos que integra stablecoins y monedas locales.',
 'Panel empresas / soluciones de pagos.',
 '',
 'Acceso VIP / Backstage (Z4).', 27),

('speaker', 'Achachilabtc', 'Investigador Bitcoin Research · Community Leader Bitcoin Bolivia', 'Z2', 'Escenario / VIP',
 'Bitcoiner, educador e investigador coautor de publicación científica sobre Bitcoin.',
 'Tema: Bitcoin y la criptografía poscuántica (Panel Bitcoin 18:30).',
 '',
 'Referente técnico en protocolo Bitcoin y autocustodia.', 28),

('speaker', 'Rodrigo Rivero', 'CCO · Educador Web3 & Autocustodia', 'Z2', 'Escenario / Talleres',
 'Especialista en activos digitales, DeFi, trading y P2P; creador de contenido y educador.',
 'Tema: ¡Sin tus llaves, sin tus criptos! El poder de la autocustodia.',
 '',
 'Referente para nuevos usuarios que preguntan cómo resguardar sus criptos.', 29),

('speaker', 'Aron Calcina', 'ARSAC · Trading Automatizado & Bots', 'Z3', 'Talleres / VIP',
 'Ingeniero químico, maestrante en MBA y creador de contenido sobre economía, finanzas y activos digitales.',
 'Tema: El poder de los bots de trading: el futuro del trading automatizado.',
 '',
 'Participa en bloque de trading en Sala de Talleres.', 30),

('speaker', 'Ing. Mijael Mérida', 'Especialista On-Chain y Forense Web3', 'Z3', 'Talleres',
 'Amplia experiencia en rastreo de billeteras, investigación de robos/hackeos y soporte técnico para abogados y fiscales.',
 'Taller 18:00: Análisis on-chain y rastreo forense con Arkham Intelligence.',
 '',
 'Clave para asistentes que consulten recuperación o trazabilidad de fondos robados.', 31),

-- INFLUENCERS & EQUIPO DE REDES (Z6)
('influencer', 'Israel Calle (Isra)', 'Co-Organizador · Estrategia Redes, Prensa e Influencers', 'Z6', 'Backing / VIP',
 'A cargo de la estrategia de redes, prensa e influencers para viralidad y exposición de marcas del evento.',
 'Coordinación directa de dinámicas y entrevistas de Z6.',
 '@cripto_conf',
 'Punto de contacto principal de Z6 para coordinar apariciones de influencers en el Backing de Prensa.', 40),

('influencer', 'Kaplex', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para cobertura y dinámicas en redes.', 'Z6: grabar micro-entrevista 15s Collab + foto letreros.', '@kaplex', 'Recibir con hospitalidad y coordinar cápsula vertical en el Backing.', 41),
('influencer', 'Sexy Boy', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para activaciones de comunidad.', 'Z6: foto en Backing + etiqueta @cripto_conf.', '', 'Dinamización orgánica en zona de stands y photocall.', 42),
('influencer', 'Arzak', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para entrevistas y contenido viral.', 'Z6: formato Collab 15s de Alpha.', '', 'Coordinar clip vertical solicitando Collab con @cripto_conf.', 43),
('influencer', 'Dagon', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para cobertura en piso.', 'Z6: dinamizar Backing de Prensa.', '', 'Invitar a posar con props Cripto-Camba.', 44),
('influencer', 'Portu Geek', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador tech/cripto invitado.', 'Z6: clip vertical + foto props Cripto-Camba.', '', 'Conectar con comunidades tech y stands.', 45),
('influencer', 'Chivito Carrasco', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador cruceño invitado para activación orgánica.', 'Z6: dinamización con asistentes en breaks.', '', 'Ideal para romper el hielo en breaks de 10:40 y 15:50.', 46),
('influencer', 'Janiel', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para contenido del evento.', 'Z6: micro-entrevista y Collab @cripto_conf.', '', 'Acompañar recorrido por Main Sponsors P1/P2.', 47),

-- COMUNIDADES, CÁMARAS Y ALIADOS OFICIALES (14 aliados de criptoconferencia.net)
('community', 'Ethereum Bolivia & CABLOCK & Asoblockchain', 'Ecosistema Blockchain Bolivia · Stands 1–12 / 22–36', 'Z5', 'Comunidades',
 'Organizaciones referentes del ecosistema boliviano (Ethereum Bolivia, Cámara Boliviana de Blockchain CABLOCK, Asoblockchain y Bitcoin Research).',
 'Protagonistas del Panel del Ecosistema Local (11:10 AM).',
 '@cripto_conf',
 'Conectar asistentes que buscan comunidades activas de educación, regulación e investigación blockchain en Bolivia.', 50),

('community', 'Comunidades Tech & Universitarias Aliadas', 'BNB Chain · GDG Oruro · MLSA · WTM SCZ · FICCTHACK · NASA Space Apps', 'Z5', '1–12 / 22–36',
 'Alianza de comunidades tecnológicas: BNB Chain, Google Developer Group Oruro, Microsoft Learn Student Ambassadors, Women Techmakers Santa Cruz, Mujeres TICS, FICCTHACK (UAGRM) y NASA Space Apps Santa Cruz.',
 'Junto a Mesa "Te conectamos" en zona Sur-Este.',
 '@cripto_conf',
 'Excelente destino para estudiantes, desarrolladores y mujeres en tecnología que visitan el evento.', 51),

('community', 'Aliados Empresariales e Innovación', 'CAPYME · ADI Academia de Innovación · puls3 · Axion Labs · Vaquita', 'Z5', '1–12 / 22–36',
 'Aliados de innovación, emprendimiento y pymes: CAPYME (Cámara de la Pequeña y Mediana Empresa), ADI, puls3, Axion Labs y Vaquita.',
 'Conectar emprendedores, pymes y proyectos Web3.',
 '@cripto_conf',
 'Integrar a empresarios locales con soluciones de pagos y redes de emprendimiento.', 52),

-- LOGÍSTICA, SEDE Y SERVICIOS
('logistics', 'Restaurante Aliado (Afuera Fexpocruz)', 'Almuerzos Staff (Tandas 12:00 / 12:40 / 13:20)', 'Z8', 'Exterior Sur',
 'Prohibido ingresar comida al Pabellón Brasil. El staff almuerza afuera en 3 tandas escalonadas con relevo de Z8.',
 'Respetar restricciones alimentarias (ej. sin lácteos) y marcar estado "En almuerzo (Fuera)" en la app.',
 '',
 'El almuerzo del equipo está cubierto por organización en tandas de 40 minutos.', 60),

('logistics', 'Patio de Comidas y Baños del Pabellón Brasil', 'Servicios para Asistentes (Fexpocruz)', 'Z1', 'Perímetro',
 'Patio de Comidas en el exterior Sur (derecha de Ingreso Sur). Baños en las 4 esquinas: SW Varones, SE Damas, NW Damas/Varones, NE Damas.',
 'Salidas de emergencia en muros Oeste (Av. Picana) y Este (3er Anillo Externo).',
 '',
 'Calles de referencia: Sur C/ Quebracho y Av. Roca y Coronado; Norte Av. Bibosi; Oeste Av. Picana; Este 3er Anillo Externo.', 61),

('logistics', 'Entradas, Tarjeta Digital y Soporte Web', 'Servicios Digitales Oficiales', 'Z1', 'Online',
 'Compra de entradas (cripto o Bs.): multipago.com/events/CRPTO_CONF/getSectorsEvent · Tarjeta digital para compartir: criptoconferencia.net/tarjetas.',
 'Pre-evento VIP Viernes 11 (19:00): Delta Cowork, Equipetrol (solo VIP, prensa, expositores e influencers).',
 '@cripto_conf',
 'Si un asistente pregunta cómo crear su tarjeta para redes sociales, indícale criptoconferencia.net/tarjetas (tiene opciones Participante, Voluntario, Speaker, P2P, Comunidad y Sponsor).', 62);

-- 5. Plantillas de Tareas por Área (idempotente — 40 tareas en Z1–Z8)
DELETE FROM public.task_templates;

INSERT INTO public.task_templates (zone_id, phase, title, description, sort_order) VALUES
-- Z1
('Z1', 'pre_evento', 'Verificar acceso al sistema Ticketeg y Lista Especial', 'Confirmar login con operadores de Ticketeg y tener impresa/digital la Lista Especial de Comunidades/VIP.', 1),
('Z1', 'apertura', 'Separar filas VIP/Speakers vs. General/Talleres', 'Asegurar señalización clara desde las 08:00 AM y separar Manillas VIP de Gafetes General/Talleres.', 2),
('Z1', 'evento', 'Ejecutar pico crítico 08:00–09:00 AM sin cuellos de botella', '2 operadores Ticketeg + 3 voluntarios acreditando; validar Lista Especial sin demoras.', 3),
('Z1', 'evento', 'Rebalanceo 10:15 AM hacia Z8 y Z2', 'Dejar 2 fijos en puerta y liberar al resto del equipo hacia relevos y escenario.', 4),
('Z1', 'cierre', 'Recoger sobrantes de gafetes/manillas y entregar a coordinación', 'Ordenar mesa de acreditación al cierre.', 5),
-- Z2
('Z2', 'pre_evento', 'Revisar señalización de 2 primeras filas VIP y conteo regresivo', 'Validar cinta/letreros de filas VIP frente al escenario LED.', 1),
('Z2', 'apertura', 'Recibir público y llenar primero las filas delanteras', 'Bienvenida con sonrisa: "Bienvenido a las conferencias, pase por favor".', 2),
('Z2', 'evento', 'Custodiar 2 primeras filas VIP (solo Manilla VIP)', 'Verificar Manilla VIP con amabilidad; derivar sin manilla a filas generales.', 3),
('Z2', 'evento', 'Misión crítica tarde: llenar charlas de ATC Red Enlace, Mesa de Pagos y OKX', 'Convocar activamente desde pasillos y stands 10 min antes de cada charla sponsor.', 4),
('Z2', 'cierre', 'Acompañar orden en Sorteo 18:30 y salida segura', 'Guiar flujo de salida hacia Puerta Sur / Norte.', 5),
-- Z3
('Z3', 'pre_evento', 'Confirmar puerta única despejada y aforo 260 sillas (120 + 140)', 'Verificar tarima, pantalla, cabina y puerta despejada junto a C1–C8.', 1),
('Z3', 'apertura', 'Controlar acceso estricto: solo Gafete Talleres o Manilla VIP', 'Impedir ingreso de Gafete General a cupos pagados con trato amable.', 2),
('Z3', 'evento', 'Reportar estado de aforo y soporte técnico al tallerista', 'Avisar por alerta de apoyo si la sala se llena (especialmente 10:10 Binance y 15:40 OKX).', 3),
('Z3', 'evento', 'Relevo de turno 13:00 PM (AM → PM)', 'Traspasar conteo y novedades al equipo de la tarde sin dejar la puerta sola.', 4),
('Z3', 'cierre', 'Invitar a los asistentes al Sorteo 18:30 en Escenario Principal', 'Despejar sala al concluir el último taller.', 5),
-- Z4
('Z4', 'pre_evento', 'Verificar acceso único al Backstage / Área VIP', 'Confirmar ubicación del guardia de seguridad asignado cerca del sector.', 1),
('Z4', 'apertura', 'Validar exclusivamente Manilla VIP, Speakers y Sponsors', 'Cero excepciones para proteger catering y espacio de descanso.', 2),
('Z4', 'evento', 'Coordinar relevo fijo antes de cualquier pausa o baño', 'Nunca dejar el acceso VIP sin cobertura ni un minuto.', 3),
('Z4', 'evento', 'Escalar a Seguridad (2 guardias) ante cualquier insistencia', 'Cero confrontación directa: informar con calma y llamar al guardia.', 4),
('Z4', 'cierre', 'Verificación final de pertenencias de speakers y cierre VIP', 'Reportar cierre limpio a Kevin/Robson.', 5),
-- Z5
('Z5', 'pre_evento', 'Estudiar directorio de sponsors, stands y speakers', 'Saber qué ofrece Binance, OKX, Meru, Mesa de Pagos, ATC Red Enlace, NeoForex y Stereum.', 1),
('Z5', 'apertura', 'Instalar mesa "Te conectamos" en zona Sur-Este', 'Tener visible invitación para conectar personas y negocios.', 2),
('Z5', 'evento', 'Conectar perfiles reales (importadoras, pagos, P2P) y viajeros solos', 'Preguntar: "¿de qué empresa sos / qué solución buscás?" e integrar a quienes vienen del interior.', 3),
('Z5', 'evento', 'Sinergia Z6: cerrar cada conexión con selfie etiquetando @cripto_conf', 'Motivar foto conjunta y registro en QR del sorteo.', 4),
('Z5', 'cierre', 'Recoger señalética de la mesa de networking', 'Entregar materiales al punto de coordinación.', 5),
-- Z6
('Z6', 'pre_evento', 'Verificar baterías al 100%, powerbanks, letreros y QR del sorteo', 'Montar 6–8 letreros Cripto-Camba y carteles A3 con QR en el Backing de Prensa.', 1),
('Z6', 'apertura', 'Activar Photocall y coordinar "Minuto Foto" 10:00 AM con presentadora', 'Asegurar proyección del QR @cripto_conf en pantalla LED.', 2),
('Z6', 'evento', 'Grabar micro-entrevistas "15 segundos de Alpha" en Collab', 'Capturar contenido con asistentes, stands e influencers (Kaplex, Sexy Boy, Arzak, Dagon, Portu Geek, Chivito, Janiel).', 3),
('Z6', 'evento', 'Validar tickets del sorteo (1x Historia / 2x Post, Reel o X)', 'Verificar etiquetas @cripto_conf + @criptoPP1 y coordinar Minuto Foto 15:00.', 4),
('Z6', 'cierre', 'Cerrar lista del sorteo a las 18:15 y entregar a escenario (18:30)', 'Acompañar entrega de 2 Jade Wallet + 2 Trezor con foto y video.', 5),
-- Z7
('Z7', 'pre_evento', 'Presentarse con encargados de stands Binance (P1) y OKX (P2)', 'Confirmar links exactos, pasos de registro y stock de merchandising.', 1),
('Z7', 'apertura', 'Ordenar filas de canje sin invadir el corredor principal', 'Mantener libre la circulación hacia stands vecinos.', 2),
('Z7', 'evento', 'Asistir paso a paso a asistentes con registro/app/redes para merch', 'Agilizar la experiencia para maximizar canjes sin congestión.', 3),
('Z7', 'evento', 'Motivar a cada persona que canjea merch a subir foto con @cripto_conf', 'Sumar visibilidad orgánica para sponsors y el evento.', 4),
('Z7', 'cierre', 'Despedida con equipos de Binance y OKX y reporte final', 'Confirmar que no queden pendientes logísticos.', 5),
-- Z8
('Z8', 'pre_evento', 'Ubicar punto de acopio de agua/gaseosas y confirmar autos disponibles', 'Verificar quién tiene auto propio y contacto rápido para Yango.', 1),
('Z8', 'apertura', 'Primera ronda de hidratación al staff antes de las 08:30', 'Entregar agua a Z1, Z2, Z3 y Z4 antes de apertura de puertas.', 2),
('Z8', 'evento', 'Responder en <1 min a alertas de relevo/agua (regla 2–3 "Ya voy")', 'Cubrir descansos y pausas de puestos fijos sin dejarlos descubiertos.', 3),
('Z8', 'evento', 'Coordinar relevos de tandas de almuerzo afuera (12:00–14:00)', 'Relevar tandas 12:00, 12:40 y 13:20 para que todo el staff almuerce tranquilo.', 4),
('Z8', 'cierre', 'Apoyo en desmontaje rápido, inventario y cierre de pabellón', 'Reportar cierre operativo a Kevin y Robson.', 5);
