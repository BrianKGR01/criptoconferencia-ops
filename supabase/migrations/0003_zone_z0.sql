-- 0003_zone_z0.sql
-- Permite el área Z0 (Coordinación General / Administración) para supervisión transversal

ALTER TABLE public.zones DROP CONSTRAINT IF EXISTS zones_id_check;
ALTER TABLE public.zones ADD CONSTRAINT zones_id_check CHECK (id ~ '^Z[0-8]$');

INSERT INTO public.zones (
  id,
  name,
  short_name,
  color_hex,
  location,
  staff_target,
  shift_note,
  access_rule,
  golden_rule,
  bullets,
  details,
  sort_order
)
VALUES (
  'Z0',
  'Coordinación General y Supervisión',
  'Coordinación',
  '#F58220',
  'Todo el Pabellón Brasil · Dirección Operativa y Área VIP',
  'Líderes de Voluntarios (Kevin / Robson) + Dirección General',
  'Cobertura transversal 06:30–19:00 · Supervisión vía Capitanes Z1–Z8',
  'Acceso total a todas las áreas del Pabellón Brasil (VIP, Backstage, Talleres, Conferencias y Acreditación)',
  'Dirigir por medio de los Capitanes Z1–Z8, mantener siempre presencia ejecutiva en sede y delegar retiros o compras externas a Z8.',
  '[
    "Supervisar puntualidad, check-in y entrega de poleras/gafetes a las 07:00 AM.",
    "Asegurar el pico de acreditación (08:00–09:00) con Ticketeg y mesa de Lista Especial.",
    "Coordinar relevos y 3 tandas escalonadas de almuerzo afuera (12:00 / 12:40 / 13:20) respetando dietas.",
    "Activar alerta de convocatoria en pasillos para llenar sala en charlas de sponsors (ATC y Mesa de Pagos).",
    "Monitorear alertas en tiempo real, escalamiento a los 2 guardias y cierre del sorteo 18:30."
  ]'::jsonb,
  'Área exclusiva de Coordinación General / Administración para controlar el avance global de Z1–Z8 y el cumplimiento individual de cada voluntario.',
  0
)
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
