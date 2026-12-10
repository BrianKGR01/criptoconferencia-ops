-- ============================================================================
-- Seed Operativo Real (Solo datos públicos del evento — CERO secretos, PII ni datos privados)
-- Cripto Conferencia 2026 · Pabellón Brasil, Fexpocruz · Santa Cruz, Bolivia
-- ============================================================================

-- 1. Las 8 Células Operativas (Plan Operativo v2.0)
INSERT INTO public.zones (id, name, short_name, color_hex, location, staff_target, shift_note, access_rule, golden_rule, bullets, sort_order) VALUES
('Z1', 'Acreditación e Ingreso', 'Acreditación', '#F58220',
 'Ingreso Sur (Plan A: Boleterías Roca y Coronado · Plan B: Puerta Pabellón Brasil)',
 'Pico 5–7 + 2 Ticketeg → Post 10:15: 2',
 'Pico crítico 08:00–09:00 · Soporte hasta 10:15 → rebalanceo a Z8/Z2',
 'Manilla solo a VIP/Speakers/Sponsors · Gafetes a General y Talleres · Mesa Lista Especial',
 'Manilla solo a VIP; General y Talleres reciben gafete. Lista Especial entra sin trabas por mesa directa.',
 '["Modelo mixto (pico 08:00–09:00): 2 operadores Ticketeg + mín. 3 voluntarios entrenados acreditando.","2–4 voluntarios ordenando filas separadas (VIP/Speakers vs. General/Talleres) y entregando credenciales.","Carril/mesa directa Lista Especial para Ganadores de Comunidades e Invitados VIP (fuera de Ticketeg).","10:15 AM: quedan 2 fijos en puerta; el excedente rota hacia Z8 (relevos) y Z2 (escenario)."]'::jsonb, 1),

('Z2', 'Escenario Principal / Conferencias', 'Escenario', '#6366F1',
 'Área de Conferencias (1.045 sillas · 6 bloques · Pantalla LED + Conteo regresivo)',
 '6 voluntarios',
 'Rotación AM/PM + refuerzo crítico en charlas de sponsors de la tarde',
 'Acceso general con Gafete · 2 primeras filas reservadas exclusivamente para Manilla VIP',
 'Las charlas de sponsors en la tarde deben verse llenas: movilización activa 10 min antes.',
 '["Bienvenida activa en pasillos: Bienvenido a las conferencias, pase por favor.","Llenar primero filas delanteras para mantener el auditorio compacto y enérgico.","Custodiar las 2 primeras filas reservadas exclusivamente para VIP (validando Manilla VIP).","Misión crítica de tarde: convocar público desde stands/pasillos para llenar ATC Red Enlace y Mesa de Pagos."]'::jsonb, 2),

('Z3', 'Sala de Talleres (~250 sillas)', 'Talleres', '#FB923C',
 'Bloque Naranja Izquierdo · Tarima/Pantalla · 1 sola puerta hacia pasillo central',
 '2 por turno (AM / PM)',
 '2 en turno AM (07:00–13:00) · 2 en turno PM (13:00–19:00)',
 'Puerta única estricta: solo Gafete de Talleres o Manilla VIP',
 'Control amable pero firme en puerta única: sin gafete de Talleres o manilla VIP no se ingresa.',
 '["Control estricto en puerta única: acceso solo con gafete de Talleres o manilla VIP.","Evitar que asistentes con gafete General ocupen cupos pagados de talleres prácticos.","Ordenar ingreso y salida entre sesiones sin bloquear el pasillo central.","Avisar si la sala alcanza aforo o si el tallerista necesita soporte técnico."]'::jsonb, 3),

('Z4', 'Backstage / Área VIP', 'VIP / Backstage', '#EF4444',
 'Esquina Noreste (arriba derecha) · Acceso exclusivo VIP, Speakers y Sponsors',
 '1 fijo + 1 apoyo/relevo',
 'Cobertura ininterrumpida por turno',
 'Ultra restringido: solo Manilla VIP, Speakers y Sponsors acreditados',
 'Cero excepciones y cero confrontación: solo Manilla VIP/Speakers/Sponsors; si insisten, llama al guardia.',
 '["Control constante y estricto en el acceso al área VIP + Backstage.","Permitir ingreso exclusivamente con Manilla VIP, Speakers y Sponsors acreditados.","Proteger catering, café y descanso exclusivo para invitados clave.","Cero excepciones: ante insistencias, no discutir y escalar de inmediato a Seguridad (2 guardias)."]'::jsonb, 4),

('Z5', 'Relacionadores, Guías y Networking', 'Networking', '#10B981',
 'Corredor de Stands, Comunidades y Mesa "Te conectamos" (Zona Sur-Este)',
 '4 voluntarios (rotables)',
 '2 en pasillos/stands · 2 en punto matchmaking',
 'Zona abierta · Foco en integración y conexiones de negocio reales',
 'Nadie se siente solo: cada conexión real termina con una selfie en redes etiquetando a @cripto_conf.',
 '["Atender el punto de networking guiado: ¿Quieres conocer gente y no sabes a quién acercarte? Te conectamos.","Conocer qué ofrece cada sponsor/empresa y reconocer a speakers y empresarios presentes.","Indagar perfiles para conectar importadoras/negocios con pagos/P2P e integrar a quienes viajan solos.","Sinergia Z6: al conectar a dos personas, invitarlas a sacarse una selfie etiquetando a @cripto_conf."]'::jsonb, 5),

('Z6', 'Marketing, Foto, Video y Sorteo', 'Marketing', '#EC4899',
 'Backing de Prensa / Photocall (zona central) + cobertura móvil todo el pabellón',
 '4–5 voluntarios',
 'Activadores Photocall [2] · Cazadores Móviles [1–2] · Validador Sorteo [1]',
 'Zona abierta + coordinación escenario LED (Minuto Foto 10:00 y 15:00)',
 'Impulsar Posts, Reels y X (no solo historias) con doble chance y cerrar la lista del sorteo a las 18:15.',
 '["Activadores de Photocall y Letreros [2]: dinamizar backing con letreros Cripto-Camba e influencers.","Cazadores Móviles [1–2]: foto/video todo el día (baterías 100% + powerbank) y micro-entrevistas 15s Collab.","Validador de Sorteo y Redes [1]: gestionar lista del sorteo 18:30 (2 Jade + 2 Trezor) con 1x Hist / 2x Post-Reel-X.","Seguir el Playbook de 5 Dinámicas y siempre etiquetar a @cripto_conf + @criptoPP1."]'::jsonb, 6),

('Z7', 'Soporte Main Sponsors (P1 y P2)', 'Main Sponsors', '#22D3EE',
 'Islas Centrales Main Sponsors: P1 Binance y P2 OKX',
 '2–3 voluntarios',
 'Apoyo presencial continuo en Binance (P1) y OKX (P2)',
 'Zona central de stands · Atención directa a filas de canje de merch',
 'Representamos la calidad del evento ante los Main Sponsors: proactividad total.',
 '["Apoyo presencial directo en los stands de Binance (P1) y OKX (P2).","Ayudar paso a paso a los asistentes con link de registro, app y redes sociales.","Agilizar verificación de pasos para canje ordenado de merchandising oficial.","Mantener filas ordenadas sin invadir el corredor principal ni bloquear stands vecinos."]'::jsonb, 7),

('Z8', 'Logística Móvil, Hidratación y Relevos', 'Floaters / Z8', '#38BDF8',
 'Corredor Central + cobertura rápida Z1–Z7 + exterior (auto propio / Yango)',
 '2 en pico → 4–6 post-pico',
 'Reforzado desde 10:15 AM con ex-Z1',
 'Movilidad total · Respuesta <1 min en alertas bajo regla de 2–3 personas',
 'Si un puesto pide apoyo o relevo, en menos de 60 segundos alguien ya va en camino.',
 '["Cubrir turnos de descanso, baño y almuerzo de puestos fijos (nadie abandona sin relevo).","Responder en <1 min con Ya voy bajo la regla de 2–3 personas.","Distribuir agua y gaseosas de forma constante a todo el staff en sus posiciones.","Ejecutar mandados urgentes fuera o dentro de Fexpocruz con auto propio o Yango."]'::jsonb, 8)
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
  sort_order = EXCLUDED.sort_order;

-- 2. Dinámicas de Marketing (Playbook de 5 Dinámicas)
INSERT INTO public.dynamics (code, title, badge, description, props, sort_order, active) VALUES
('D1', 'Sorteo con Doble Chance (18:30 — 2 Jade Wallet + 2 Trezor)', '1x Historia · 2x Post / Reel / X',
 'Historia etiquetando a @cripto_conf + @criptoPP1 = 1x ticket. Post en Feed, Reel o Post en X con foto/video del evento = 2x (doble oportunidad). Registro rápido escaneando el QR del Backing de Prensa antes de las 18:15.',
 '["1x Historia IG/X (@cripto_conf + @criptoPP1)", "2x Post en Feed, Reel o Post en X", "Cierre de lista: 18:15 · Sorteo: 18:30"]'::jsonb, 1, true),

('D2', 'Estación de Letreros "Cripto-Camba" en el Backing de Prensa', '2 Activadores Z6 · Rompehielo',
 'Props rígidos divertidos en el Photocall para eliminar la vergüenza frente a cámara y generar fotos altamente compartibles en feed y X.',
 '["Vine por el networking, me quedé por el alpha", "Not your keys, not your coins", "Modo Builder · Cripto Conferencia 2026", "Aquí aprendiendo a no caer en estafas P2P", "Viajé desde [_____] a Santa Cruz"]'::jsonb, 2, true),

('D3', 'Combo Networking + Foto (Sinergia Z5 + Z6)', 'Breaks · Stands · Te conectamos',
 'Cada vez que un relacionador (Z5) conecta a dos personas en la mesa "Te conectamos", en stands o breaks, cierra invitándolas a sacarse una selfie juntos y subirla etiquetando a @cripto_conf.',
 '["Fija el contacto real", "Activa ticket del sorteo al instante"]'::jsonb, 3, true),

('D4', 'Micro-entrevistas "15 segundos de Alpha" (Formato Collab)', '1–2 Cazadores Móviles · Vertical',
 'Cazadores móviles graban respuestas rápidas de 15s en formato vertical a asistentes, stands e influencers (Kaplex, Sexy Boy, Arzak, Dagon, Portu Geek, Chivito Carrasco, Janiel) solicitando publicación en colaboración (Collab) con @cripto_conf.',
 '["Formato vertical 9:16", "Solicitar Collab con @cripto_conf"]'::jsonb, 4, true),

('D5', '"Minuto Foto" desde el Escenario Principal', 'Pantalla LED · 10:00 y 15:00',
 'Coordinación con la presentadora para proyectar el QR gigante de @cripto_conf en pantalla LED justo antes de los breaks (10:00 AM y 15:00 PM) e invitar a todo el auditorio a subir la foto del momento.',
 '["10:00 AM (antes Break 1)", "15:00 PM (antes Break tarde)"]'::jsonb, 5, true)
ON CONFLICT (code) DO UPDATE SET
  title = EXCLUDED.title,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  props = EXCLUDED.props,
  sort_order = EXCLUDED.sort_order;

-- 3. Cronogramas Reales (idempotente: limpia y recarga catálogo)
DELETE FROM public.schedule_items;

-- 3A. Cronograma Operativo Staff
INSERT INTO public.schedule_items (track, event_day, start_time, end_time, title, speaker, org, category, is_sponsor_priority, notes, sort_order) VALUES
('staff', '2026-12-11', '18:00', '19:00', 'Reconocimiento opcional en Pabellón Brasil', 'Kevin y Robson', 'Staff', 'Pre-evento', false, 'Ingreso por Puerta Principal (al lado del Pabellón Sirio). Validar puertas, stands, backing y VIP.', 1),
('staff', '2026-12-12', '06:30', '06:50', 'Llegada temprana recomendada', 'Staff', 'Fexpocruz', 'Pre-ingreso', false, 'Prever tráfico matutino en av. Roca y Coronado. Apoyo en recepción de cajas, poleras y credenciales.', 2),
('staff', '2026-12-12', '07:00', '08:00', 'Briefing obligatorio + Entrega de kits', 'Kevin y Robson', 'Pabellón Brasil', 'Obligatorio', false, 'Entrega de poleras/gafetes staff, confirmación de capitanes, Lista Especial a Z1 y montaje Backing.', 3),
('staff', '2026-12-12', '08:00', '08:30', 'Despliegue total y pruebas técnicas', 'Z1–Z8', 'Todo el pabellón', 'Arranque', false, 'Prueba de sistema Ticketeg, Lista Especial, gafetes General/Talleres y Manillas VIP. 08:30 apertura de puertas.', 4),
('staff', '2026-12-12', '08:00', '09:00', 'PICO CRÍTICO DE ACREDITACIÓN (Ticketeg + 3 Vol.)', 'Z1 + Ticketeg', 'Ingreso Sur', 'Pico Crítico', true, '2 operadores Ticketeg + mín. 3 voluntarios capacitados + mesa Lista Especial + filas separadas VIP vs. General/Taller.', 5),
('staff', '2026-12-12', '10:00', '10:15', 'Minuto Foto en LED + Rebalanceo de Personal', 'Z1 → Z8 / Z2', 'Escenario & Puerta', 'Rebalanceo', false, '10:00 Minuto Foto en LED. 10:15 Z1 queda con 2 fijos; 4–6 voluntarios pasan a Z8 (relevos) y Z2 (escenario).', 6),
('staff', '2026-12-12', '12:00', '14:00', 'Almuerzo escalonado afuera de Fexpocruz', 'Tandas 1, 2 y 3', 'Restaurante Aliado', 'Almuerzo', false, 'Prohibido ingresar comida a Fexpocruz. Salida por tandas (12:00 / 12:40 / 13:20) con relevo Z8. Respetar dietas.', 7),
('staff', '2026-12-12', '13:00', '13:15', 'Cambio de turno AM → PM', 'Z1, Z2, Z3, Z4', 'Puestos fijos', 'Rotación', false, 'Rotación de puestos estáticos para que nadie quede parado toda la jornada en un mismo lugar.', 8),
('staff', '2026-12-12', '15:00', '15:15', 'Minuto Foto tarde + Convocatoria Sponsors', 'Z2 + Z6', 'Escenario Principal', 'Prioridad', true, 'Proyección QR en LED + movilización activa para llenar sala en charlas de sponsors (ATC Red Enlace y Mesa de Pagos).', 9),
('staff', '2026-12-12', '18:15', '19:00', 'Cierre de lista Sorteo (18:15) y Sorteo 18:30', 'Z6 + Escenario', 'Escenario Principal', 'Cierre', false, 'Sorteo de 2 Jade Wallet + 2 Trezor (1x Historia / 2x Post-Reel-X). Despedida ordenada y cierre de puestos.', 10);

-- 3B. Cronograma Escenario Principal (criptoconferencia.net + Prioridad Sponsors)
INSERT INTO public.schedule_items (track, event_day, start_time, end_time, title, speaker, org, category, is_sponsor_priority, notes, sort_order) VALUES
('main_stage', '2026-12-12', '08:30', '09:00', 'Registro, acreditaciones y merch inicial', 'Equipo Z1 / Ticketeg', 'Fexpocruz', 'Registro', false, 'Manilla solo VIP/Speakers/Sponsors; Gafete a General y Talleres.', 1),
('main_stage', '2026-12-12', '09:00', '09:20', 'Inauguración oficial del evento', 'Alison Berbetty', 'Cripto Conferencia', 'Inauguración', false, 'Llenar filas delanteras; custodiar 2 primeras filas VIP.', 2),
('main_stage', '2026-12-12', '09:20', '09:40', 'Bolivia país estratégico para Blockchain y Cripto', 'Pedro Rey', 'Fundador Criptoconferencia', 'Conferencia', false, '', 3),
('main_stage', '2026-12-12', '09:40', '10:10', 'La visión de Binance para Bolivia y uso de su app', 'Jesús Carreño', 'Binance', 'Conferencia', true, 'Main Sponsor (Stand P1).', 4),
('main_stage', '2026-12-12', '10:10', '10:40', 'Soluciones financieras globales para usuarios y empresas', 'Yoser Rodríguez Erazo', 'Meru', 'Conferencia', true, 'Sponsor Gold (Stand 21).', 5),
('main_stage', '2026-12-12', '10:40', '11:10', 'Descanso, networking y merch en stands', 'Z5 + Z6', 'Zona de Stands', 'Networking', false, 'Activar "Te conectamos" + Photocall + Letreros Cripto-Camba.', 6),
('main_stage', '2026-12-12', '11:10', '11:40', 'Panel del ecosistema local', 'CABLOCK, Ethereum Bolivia, Asoblockchain, Bitcoin Research', 'Ecosistema', 'Panel', false, '', 7),
('main_stage', '2026-12-12', '11:40', '12:00', 'Pagos digitales y ecosistema financiero (ATC Red Enlace)', 'Representante ATC Red Enlace', 'ATC Red Enlace', 'Conferencia', true, 'PRIORIDAD SPONSOR (Stand 19) — Z2 convocar público 10 min antes.', 8),
('main_stage', '2026-12-12', '12:00', '12:30', 'Infraestructura financiera y pagos internacionales', 'Brako Zabala', 'Mesa de Pagos', 'Conferencia', true, 'PRIORIDAD SPONSOR (Stand 20) — Z2 llenar filas delanteras.', 9),
('main_stage', '2026-12-12', '12:30', '14:00', 'Break de Almuerzo', 'Asistentes', 'Restaurantes Aliados / Patio Comidas', 'Break', false, 'Derivar asistentes a restaurantes aliados frente a Fexpocruz y Patio de Comidas.', 10),
('main_stage', '2026-12-12', '14:00', '14:20', 'Cómo las cripto salvaron a mi empresa o importadora', 'Panel de empresarios', 'Empresas', 'Panel', false, 'Reforzar ingreso desde stands tras el almuerzo.', 11),
('main_stage', '2026-12-12', '14:20', '14:50', 'Regulación de las criptomonedas en Bolivia', 'Autoridad / Especialistas', 'Regulación', 'Conferencia', false, '', 12),
('main_stage', '2026-12-12', '14:50', '15:20', 'Lanzamiento oficial OKX Exchange: soluciones y oportunidades', 'Jerónimo Aldasoro', 'OKX', 'Conferencia', true, 'Main Sponsor (Stand P2) — Sala llena + Minuto Foto 15:00.', 13),
('main_stage', '2026-12-12', '15:20', '15:50', 'Rendimientos en Finanzas Descentralizadas y Soluciones Sponsor', 'ATC Red Enlace / Mesa de Pagos / DeFi', 'Sponsors Tarde', 'Conferencia', true, 'PRIORIDAD SPONSOR TARDE — Misión crítica de Z2 convocar desde stands y pasillos.', 14),
('main_stage', '2026-12-12', '15:50', '16:20', 'Descanso, networking y activación Photocall', 'Z5 + Z6', 'Zona Central', 'Networking', false, 'Recordar doble chance del sorteo 18:30 con @cripto_conf + @criptoPP1.', 15),
('main_stage', '2026-12-12', '16:20', '16:50', 'Panel picante sin filtros: temas incómodos pero necesarios', '5 influencers y educadores', 'Internacional', 'Panel', false, 'Alta convocatoria — Z6 grabar clips 15s.', 16),
('main_stage', '2026-12-12', '16:50', '17:20', 'Estafas, USDT falsos y soluciones a operadores P2P', 'Invitado especial', 'Seguridad', 'Conferencia', false, '', 17),
('main_stage', '2026-12-12', '17:20', '17:50', 'Regulación y desafíos de adopción institucional', 'Fernanda Iriarte y panel legal', 'PPO Indacochea / Legal', 'Panel', false, '', 18),
('main_stage', '2026-12-12', '17:50', '18:10', 'Dólar, economía boliviana y USDT', 'Economista invitado', 'Macroeconomía', 'Conferencia', false, '', 19),
('main_stage', '2026-12-12', '18:10', '18:30', 'Panel de Cierre: Bitcoin, autocustodia y libertad', 'Referentes Bitcoin', 'Comunidad', 'Panel', false, '18:15 Z6 cierra lista oficial del sorteo.', 20),
('main_stage', '2026-12-12', '18:30', '19:00', 'Sorteo Oficial (2 Jade Wallet + 2 Trezor) y Cierre', 'Pedro Rey + Z6', 'Escenario Principal', 'Sorteo', true, 'Validar ganadores en vivo con etiqueta @cripto_conf + @criptoPP1.', 21);

-- 3C. Cronograma Sala de Talleres (~250 sillas · Control: Gafete Talleres o Manilla VIP)
INSERT INTO public.schedule_items (track, event_day, start_time, end_time, title, speaker, org, category, is_sponsor_priority, notes, sort_order) VALUES
('workshops', '2026-12-12', '09:40', '10:10', 'Autocustodia de criptos y billeteras frías', 'Cripto Bo', 'Trezor / Jade / Tangem', 'Taller', false, 'Control estricto en puerta única: solo Gafete Talleres o Manilla VIP.', 1),
('workshops', '2026-12-12', '10:10', '11:00', 'Cómo ser comerciante verificado en Binance P2P', 'Jesús Carreño', 'Binance LATAM', 'Taller', true, 'Alta demanda — vigilar aforo ~250 sillas.', 2),
('workshops', '2026-12-12', '11:00', '11:30', 'Descanso, networking y stands', 'Z3', 'Pasillo Central', 'Break', false, 'Despejar pasillo frente a puerta única.', 3),
('workshops', '2026-12-12', '11:30', '12:00', 'Trabajo remoto con sueldo en dólares o USDT', 'Especialista Web3', 'Talento Cripto', 'Taller', false, '', 4),
('workshops', '2026-12-12', '12:00', '14:00', 'Break de Almuerzo', 'Z3 Rotación', 'Exterior', 'Break', false, '13:00 cambio de turno Z3 AM → PM.', 5),
('workshops', '2026-12-12', '14:00', '14:40', 'Trading de criptomonedas y análisis de mercado', 'Trader invitado', 'Trading', 'Taller', false, 'Solo Gafete Talleres o Manilla VIP.', 6),
('workshops', '2026-12-12', '14:40', '15:10', 'Cripto seguridad, hackeos y operación segura con montos grandes', 'Analista en ciberseguridad', 'Seguridad', 'Taller', false, '', 7),
('workshops', '2026-12-12', '15:10', '15:40', 'Descanso, networking y stands', 'Z3', 'Pasillo Central', 'Break', false, '', 8),
('workshops', '2026-12-12', '15:40', '16:20', 'Cómo ser comerciante verificado en OKX P2P', 'Jerónimo Aldasoro', 'OKX Exchange', 'Taller', true, 'Alta demanda — control puerta única.', 9),
('workshops', '2026-12-12', '16:20', '17:00', 'Estrategias para escalar en P2P (+2M USDT cada 10 días)', 'Operador P2P Senior', 'OKX / Binance P2P', 'Taller', false, '', 10),
('workshops', '2026-12-12', '17:00', '17:30', 'Cómo evitar bloqueos bancarios, certificados y tributación P2P/OTC', 'Especialista Tributario y Legal', 'Legal / Fiscal', 'Taller', false, '', 11),
('workshops', '2026-12-12', '17:30', '18:00', 'Enviar y recibir dinero internacional (AR, BO, BR, ES, CN, CL, US)', 'Especialista Pagos', 'Pagos Globales', 'Taller', false, '', 12),
('workshops', '2026-12-12', '18:00', '18:30', 'Análisis on-chain y rastreo forense con Arkham Intelligence', 'Ing. Mijael Mérida', 'Forense Web3', 'Taller', false, '', 13),
('workshops', '2026-12-12', '18:30', '19:00', 'Portafolio de Bitcoin/altcoins y gestión de riesgo', 'Inversor invitado', 'Inversión', 'Taller', false, 'Al finalizar invitar al sorteo en Escenario Principal.', 14);

-- 4. Directorio de Bolsillo (Sponsors, Speakers, Influencers, Comunidades, Logística)
DELETE FROM public.directory_entries;

INSERT INTO public.directory_entries (category, name, subtitle, zone_id, stand_code, summary, highlight, social_handle, sort_order) VALUES
-- Sponsors
('sponsor', 'Binance', 'Main Sponsor · Exchange Global & P2P', 'Z7', 'P1', 'Exchange líder mundial. Ecosistema P2P, Pay y educación cripto en Bolivia.', 'Dinámica merch: registro por link + pasos app/redes con apoyo Z7.', '@binancees', 1),
('sponsor', 'OKX', 'Main Sponsor · Exchange & Web3 Wallet', 'Z7', 'P2', 'Lanzamiento oficial en Bolivia con soluciones P2P, trading y billetera Web3.', 'Dinámica merch: descarga/registro + seguimiento en redes con apoyo Z7.', '@okx', 2),
('sponsor', 'ATC Red Enlace', 'Sponsor Gold · Medios de Pago', 'Z5', '19', 'Red líder de pagos electrónicos y procesamiento financiero en Bolivia.', 'PRIORIDAD TARDE: llenar escenario principal en su charla.', '@redenlacebo', 3),
('sponsor', 'Mesa de Pagos', 'Sponsor Gold · Pagos Internacionales B2B', 'Z5', '20', 'Infraestructura de pagos internacionales y soluciones para importadoras y empresas.', 'PRIORIDAD TARDE: llenar escenario principal + conectar importadoras (Z5).', '@mesadepagos', 4),
('sponsor', 'Meru', 'Sponsor Gold · Cuenta Global USD & Cripto', 'Z5', '21', 'Plataforma financiera global para recibir/enviar dólares, pagos y tarjetas.', 'Ideal para freelancers y empresas que consultan cobros en USD.', '@getmeru', 5),
('sponsor', 'Team1 (Avalanche)', 'Sponsor Silver · Comunidad Builders', 'Z5', '13–18', 'Comunidad global de builders y proyectos sobre ecosistema Avalanche.', 'Conectar desarrolladores y emprendedores Web3.', '@avaxteam1', 6),
('sponsor', 'Gobernación de Santa Cruz', 'Aliado Institucional', 'Z5', 'Institucional', 'Respaldo institucional al ecosistema tecnológico y de innovación en Santa Cruz.', 'Atención protocolar y derivación a Dirección/VIP.', '@gob_santacruz', 7),
-- Speakers
('speaker', 'Pedro Rey (Criptopepe1)', 'Fundador de Criptoconferencia', 'Z2', 'Escenario', 'Dirección General. CriptoEducador desde 2017 y fundador de Ethereum Bolivia.', 'Charla 09:20 + Cierre y Sorteo 18:30.', '@criptoPP1', 10),
('speaker', 'Alison Berbetty', 'Co-Organizadora · Referente Cripto', 'Z2', 'Escenario', 'Abogada e Ing. en Sistemas, fundadora de Mujeres TICS.', 'Inauguración oficial 09:00 AM.', '@cripto_conf', 11),
('speaker', 'Jesús Carreño', 'P2P Growth Manager · Binance LATAM', 'Z7', 'P1 / Escenario', 'Líder de crecimiento P2P de Binance para Latinoamérica.', 'Charla 09:40 (Principal) + Taller 10:10.', '@binancees', 12),
('speaker', 'Jerónimo Aldasoro', 'LATAM P2P Senior Ops Manager · OKX', 'Z7', 'P2 / Escenario', 'Responsable de operaciones P2P de OKX para Latinoamérica.', 'Charla 14:50 (Principal) + Taller 15:40.', '@okx', 13),
('speaker', 'Yoser Rodríguez Erazo', 'Co-Founder · Meru', 'Z5', '21 / Escenario', 'Co-fundador de Meru, soluciones financieras globales.', 'Charla 10:10 (Escenario Principal).', '@getmeru', 14),
('speaker', 'Brako Zabala', 'Mesa de Pagos', 'Z5', '20 / Escenario', 'Infraestructura financiera y pagos internacionales.', 'Charla 12:00 (Prioridad Sponsor).', '@mesadepagos', 15),
('speaker', 'Fernanda Iriarte', 'Abogada Fintech · PPO Indacochea', 'Z2', 'Escenario', 'Especialista en regulación fintech y modelos digitales.', 'Panel Regulación 17:20.', '', 16),
('speaker', 'Paola Eguía (Cryptolú)', 'Fundadora de CriptoLu Journal', 'Z2', 'Escenario', 'Especialista en blockchain, análisis on-chain y mercados.', 'Referente prensa y educación cripto.', '@criptolu_11', 17),
('speaker', 'Ing. Mijael Mérida', 'Especialista On-Chain / Forense', 'Z3', 'Talleres', 'Rastreo de billeteras y análisis forense con Arkham Intelligence.', 'Taller 18:00 en Sala de Talleres.', '', 18),
-- Influencers (Z6 Photocall / Collab)
('influencer', 'Kaplex', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para cobertura y dinámicas en redes.', 'Z6: grabar micro-entrevista 15s Collab + foto letreros.', '@kaplex', 20),
('influencer', 'Sexy Boy', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para activaciones de comunidad.', 'Z6: foto en Backing + etiqueta @cripto_conf.', '', 21),
('influencer', 'Arzak', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para entrevistas y contenido viral.', 'Z6: formato Collab 15s de Alpha.', '', 22),
('influencer', 'Dagon', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para cobertura en piso.', 'Z6: dinamizar Backing de Prensa.', '', 23),
('influencer', 'Portu Geek', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador tech/cripto invitado.', 'Z6: clip vertical + foto props Cripto-Camba.', '', 24),
('influencer', 'Chivito Carrasco', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador cruceño invitado para activación orgánica.', 'Z6: dinamización con asistentes en breaks.', '', 25),
('influencer', 'Janiel', 'Influencer Invitado', 'Z6', 'Photocall', 'Creador invitado para contenido del evento.', 'Z6: micro-entrevista y Collab @cripto_conf.', '', 26),
('influencer', 'Israel Calle (Isra)', 'Estrategia Redes y Prensa', 'Z6', 'Backing', 'A cargo de estrategia de redes, prensa e influencers del evento.', 'Coordinación directa de dinámicas Z6.', '@cripto_conf', 27),
-- Comunidades & Logística
('community', 'Comunidades Cripto Aliadas', 'Stands 1–12, 22–31 y 32–36', 'Z5', '1–12 / 22–36', 'Ethereum Bolivia, BNB Chain, GDG, MLSA, WTM, CriptoBo, CABLOCK, FICCT Hack, puls3, Capyme.', 'Junto a Mesa "Te conectamos" en zona Sur-Este.', '@cripto_conf', 30),
('logistics', 'Restaurante Aliado (Afuera Fexpocruz)', 'Almuerzos Staff (Tandas 12:00–14:00)', 'Z8', 'Exterior Sur', 'Prohibido meter comida al Pabellón Brasil. El staff almuerza afuera en 3 tandas escalonadas con relevo Z8.', 'Respetar restricciones alimentarias (ej. sin lácteos).', '', 40),
('logistics', 'Patio de Comidas (Exterior Sur)', 'Zona de alimentos para asistentes', 'Z1', 'Exterior Sur', 'A la derecha del Ingreso Sur (calle Roca y Coronado).', 'Derivar aquí o a restaurantes frente a Fexpocruz durante el break.', '', 41);

-- 5. Plantillas de Tareas por Célula (idempotente)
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
('Z2', 'evento', 'Misión crítica tarde: llenar charlas de ATC Red Enlace y Mesa de Pagos', 'Convocar activamente desde pasillos y stands 10 min antes de cada charla sponsor.', 4),
('Z2', 'cierre', 'Acompañar orden en Sorteo 18:30 y salida segura', 'Guiar flujo de salida hacia Puerta Sur / Norte.', 5),
-- Z3
('Z3', 'pre_evento', 'Confirmar puerta única despejada y aforo ~250 sillas', 'Verificar tarima, pantalla y punto de control en pasillo central.', 1),
('Z3', 'apertura', 'Controlar acceso estricto: solo Gafete Talleres o Manilla VIP', 'Impedir ingreso de Gafete General a cupos pagados con trato amable.', 2),
('Z3', 'evento', 'Reportar estado de aforo y soporte técnico al tallerista', 'Avisar por alerta de apoyo si la sala se llena o falta micrófono/HDMI.', 3),
('Z3', 'evento', 'Relevo de turno 13:00 PM (AM → PM)', 'Traspasar conteo y novedades al equipo de la tarde sin dejar la puerta sola.', 4),
('Z3', 'cierre', 'Invitar a los asistentes al Sorteo 18:30 en Escenario Principal', 'Despejar sala al concluir el último taller.', 5),
-- Z4
('Z4', 'pre_evento', 'Verificar acceso único al Backstage / Área VIP', 'Confirmar ubicación del guardia de seguridad asignado cerca del sector.', 1),
('Z4', 'apertura', 'Validar exclusivamente Manilla VIP, Speakers y Sponsors', 'Cero excepciones para proteger catering y espacio de descanso.', 2),
('Z4', 'evento', 'Coordinar relevo fijo antes de cualquier pausa o baño', 'Nunca dejar el acceso VIP sin cobertura ni un minuto.', 3),
('Z4', 'evento', 'Escalar a Seguridad (2 guardias) ante cualquier insistencia', 'Cero confrontación directa: informar con calma y llamar al guardia.', 4),
('Z4', 'cierre', 'Verificación final de pertenencias de speakers y cierre VIP', 'Reportar cierre limpio a Kevin/Robson.', 5),
-- Z5
('Z5', 'pre_evento', 'Estudiar directorio de sponsors, stands y speakers', 'Saber qué hace Binance, OKX, Meru, Mesa de Pagos y ATC Red Enlace.', 1),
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
