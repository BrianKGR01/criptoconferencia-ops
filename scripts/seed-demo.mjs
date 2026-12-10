/**
 * Carga o limpia datos de demostración realistas ("en pleno evento") en Supabase.
 * Nunca toca cuentas reales fuera de @demo.criptoconf.test.
 *
 * Uso:
 *   node scripts/seed-demo.mjs --apply
 *   node scripts/seed-demo.mjs --reset
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

function loadEnv(envFile) {
  if (!fs.existsSync(envFile)) return;
  const content = fs.readFileSync(envFile, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv(path.resolve(process.cwd(), '.env.local'));
loadEnv(path.resolve(process.cwd(), '.env'));

const mode = process.argv[2];
if (mode !== '--apply' && mode !== '--reset') {
  console.error('Uso: node scripts/seed-demo.mjs --apply | --reset');
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const databaseUrl = process.env.DATABASE_URL;

if (!supabaseUrl || !secretKey || !databaseUrl) {
  console.error('Faltan variables de entorno (SUPABASE_URL, SUPABASE_SECRET_KEY, DATABASE_URL).');
  process.exit(1);
}

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pin, salt, 64).toString('hex');
  const secret =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.VAPID_PRIVATE_KEY ||
    'criptoconferencia-2026-pin-fp';
  const fingerprint = crypto.createHmac('sha256', secret).update(`pin:${pin}`).digest('hex');
  return { hash, salt, fingerprint };
}

const DEMO_USERS = [
  {
    email: 'robson.coord@demo.criptoconf.test',
    full_name: 'Robson Co-Líder (Demo)',
    nickname: 'robson_demo',
    pin: '100001',
    role: 'admin',
    zone_id: 'Z1',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: true,
    has_car: true,
    diet_note: '',
    lunch_batch: 'Tanda 2 (12:40)',
    lunch_relief_note: 'Coordina con Kevin',
    presence_status: 'en_movimiento',
    presence_reason: '',
    tasksDone: 4,
  },
  {
    email: 'carla.z1@demo.criptoconf.test',
    full_name: 'Carla Mendoza (Demo)',
    nickname: 'carla_z1',
    pin: '100002',
    role: 'capitan',
    zone_id: 'Z1',
    shift: 'AM',
    is_captain: true,
    is_ticketeg_trained: true,
    has_car: false,
    diet_note: 'Sin lácteos',
    lunch_batch: 'Tanda 1 (12:00)',
    lunch_relief_note: 'Releva Jorge (Z8)',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 3,
  },
  {
    email: 'mateo.z1@demo.criptoconf.test',
    full_name: 'Mateo Rojas (Demo)',
    nickname: 'mateo_z1',
    pin: '100003',
    role: 'voluntario',
    zone_id: 'Z1',
    shift: 'Pico',
    is_captain: false,
    is_ticketeg_trained: true,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 1 (12:00)',
    lunch_relief_note: 'Releva Z8',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 3,
  },
  {
    email: 'lucia.z2@demo.criptoconf.test',
    full_name: 'Lucía Vargas (Demo)',
    nickname: 'lucia_z2',
    pin: '100004',
    role: 'capitan',
    zone_id: 'Z2',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 2 (12:40)',
    lunch_relief_note: 'Releva Diego (Z2)',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 3,
  },
  {
    email: 'diego.z2@demo.criptoconf.test',
    full_name: 'Diego Suárez (Demo)',
    nickname: 'diego_z2',
    pin: '100005',
    role: 'voluntario',
    zone_id: 'Z2',
    shift: 'AM',
    is_captain: false,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 1 (12:00)',
    lunch_relief_note: 'Releva Lucía (Z2)',
    presence_status: 'en_almuerzo',
    presence_reason: '',
    tasksDone: 2,
  },
  {
    email: 'valeria.z3@demo.criptoconf.test',
    full_name: 'Valeria Ortiz (Demo)',
    nickname: 'valeria_z3',
    pin: '100006',
    role: 'capitan',
    zone_id: 'Z3',
    shift: 'AM',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: 'Vegetariana',
    lunch_batch: 'Tanda 2 (12:40)',
    lunch_relief_note: 'Releva Z8',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 3,
  },
  {
    email: 'andres.z4@demo.criptoconf.test',
    full_name: 'Andrés Salvatierra (Demo)',
    nickname: 'andres_z4',
    pin: '100007',
    role: 'capitan',
    zone_id: 'Z4',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 3 (13:20)',
    lunch_relief_note: 'Relevo fijo Z8',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 4,
  },
  {
    email: 'sofia.z5@demo.criptoconf.test',
    full_name: 'Sofía Paz (Demo)',
    nickname: 'sofia_z5',
    pin: '100008',
    role: 'voluntario',
    zone_id: 'Z5',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 2 (12:40)',
    lunch_relief_note: 'Equipo Z5',
    presence_status: 'en_movimiento',
    presence_reason: '',
    tasksDone: 3,
  },
  {
    email: 'camila.z6@demo.criptoconf.test',
    full_name: 'Camila Justiniano (Demo)',
    nickname: 'camila_z6',
    pin: '100009',
    role: 'marketing',
    zone_id: 'Z6',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 1 (12:00)',
    lunch_relief_note: 'Lucas cubre Photocall',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 4,
  },
  {
    email: 'lucas.z6@demo.criptoconf.test',
    full_name: 'Lucas Arce (Demo)',
    nickname: 'lucas_z6',
    pin: '100010',
    role: 'marketing',
    zone_id: 'Z6',
    shift: 'PM',
    is_captain: false,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 3 (13:20)',
    lunch_relief_note: 'Camila cubre Photocall',
    presence_status: 'en_movimiento',
    presence_reason: '',
    tasksDone: 2,
  },
  {
    email: 'fernando.z7@demo.criptoconf.test',
    full_name: 'Fernando Áñez (Demo)',
    nickname: 'fernando_z7',
    pin: '100011',
    role: 'voluntario',
    zone_id: 'Z7',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: false,
    diet_note: '',
    lunch_batch: 'Tanda 2 (12:40)',
    lunch_relief_note: 'Releva Z8',
    presence_status: 'en_puesto',
    presence_reason: '',
    tasksDone: 3,
  },
  {
    email: 'jorge.z8@demo.criptoconf.test',
    full_name: 'Jorge Limpias (Demo)',
    nickname: 'jorge_z8',
    pin: '100012',
    role: 'voluntario',
    zone_id: 'Z8',
    shift: 'Jornada',
    is_captain: true,
    is_ticketeg_trained: false,
    has_car: true,
    diet_note: '',
    lunch_batch: 'Tanda 3 (13:20)',
    lunch_relief_note: 'Móvil con auto',
    presence_status: 'fuera_otro',
    presence_reason: 'Comprando 2 paquetes de agua fría y hielo para Z1 y Z2',
    tasksDone: 3,
  },
];

const pgClient = new pg.Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

await pgClient.connect();

try {
  // Siempre limpiar primero registros demo anteriores para idempotencia
  const { rows: oldDemoUsers } = await pgClient.query(
    `SELECT id FROM auth.users WHERE email LIKE '%@demo.criptoconf.test'`
  );
  const oldIds = oldDemoUsers.map((r) => r.id);
  if (oldIds.length > 0) {
    await pgClient.query(`DELETE FROM public.alert_responses WHERE user_id = ANY($1::uuid[])`, [oldIds]);
    await pgClient.query(`DELETE FROM public.alerts WHERE created_by = ANY($1::uuid[])`, [oldIds]);
    await pgClient.query(
      `DELETE FROM public.reassignments WHERE user_id = ANY($1::uuid[]) OR reassigned_by = ANY($1::uuid[])`,
      [oldIds]
    );
    await pgClient.query(`DELETE FROM public.dynamic_suggestions WHERE user_id = ANY($1::uuid[])`, [oldIds]);
    await pgClient.query(`DELETE FROM public.task_completions WHERE user_id = ANY($1::uuid[])`, [oldIds]);
    await pgClient.query(`DELETE FROM auth.users WHERE id = ANY($1::uuid[])`, [oldIds]);
  }
  await pgClient.query(`DELETE FROM public.whitelist_entries WHERE email LIKE '%@demo.criptoconf.test'`);

  if (mode === '--reset') {
    console.log('OK: Datos demo eliminados limpiamente. Tu cuenta Admin real permanece intacta.');
    process.exit(0);
  }

  // Enriquecer detalles de varios bloques del cronograma para que el clic muestre información rica
  await pgClient.query(`
    UPDATE public.schedule_items
    SET details = 'Punto de reunión: Puerta Principal / lado Pabellón Sirio. Recorreremos las 8 áreas (Z1–Z8), verificaremos las tomas de corriente en Backing de Prensa, puerta única de Talleres (~250 sillas) y confirmaremos con Fexpocruz el ingreso de agua para el sábado.'
    WHERE title ILIKE '%Reconocimiento opcional%' AND details = '';

    UPDATE public.schedule_items
    SET details = 'Misión crítica: 2 operadores pagados de Ticketeg + mínimo 3 voluntarios capacitados escaneando QR. Separar fila VIP/Speakers (reciben Manilla VIP) de fila General/Talleres (reciben Gafete correspondiente). Validar Lista Especial de Comunidades/VIP en mesa directa.'
    WHERE title ILIKE '%Pico%' AND details = '';

    UPDATE public.schedule_items
    SET details = 'Charla prioritaria de Sponsor: el equipo de Z2 y Z5 debe invitar activamente a los asistentes de pasillos y stands 10 minutos antes para asegurar sala llena y excelente energía.'
    WHERE is_sponsor_priority = true AND details = '';
  `);

  // Crear los 12 usuarios demo en auth.users + whitelist_entries + profiles + user_pins + task_completions
  const userMap = new Map();
  const nowIso = new Date().toISOString();

  for (const u of DEMO_USERS) {
    await pgClient.query(
      `INSERT INTO public.whitelist_entries
         (email, full_name, assigned_role, assigned_zone_id, shift, is_captain, is_ticketeg_trained, has_car, diet_note, lunch_batch, lunch_relief_note, active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true)
       ON CONFLICT (email) DO UPDATE SET active = true`,
      [
        u.email,
        u.full_name,
        u.role,
        u.zone_id,
        u.shift,
        u.is_captain,
        u.is_ticketeg_trained,
        u.has_car,
        u.diet_note,
        u.lunch_batch,
        u.lunch_relief_note,
      ]
    );

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: u.email,
      password: crypto.randomBytes(20).toString('hex'),
      email_confirm: true,
      user_metadata: { full_name: u.full_name, nickname: u.nickname },
    });

    if (createErr || !created?.user?.id) {
      throw new Error(`Error creando ${u.email}: ${createErr?.message}`);
    }

    const uid = created.user.id;
    userMap.set(u.nickname, uid);

    await pgClient.query(
      `INSERT INTO public.profiles
         (id, email, nickname, full_name, role, zone_id, shift, is_captain, is_ticketeg_trained, has_car, diet_note, lunch_batch, lunch_relief_note, presence_status, presence_reason, checked_in_at, onboarding_completed)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,true)
       ON CONFLICT (id) DO UPDATE SET nickname = EXCLUDED.nickname, presence_status = EXCLUDED.presence_status`,
      [
        uid,
        u.email,
        u.nickname,
        u.full_name,
        u.role,
        u.zone_id,
        u.shift,
        u.is_captain,
        u.is_ticketeg_trained,
        u.has_car,
        u.diet_note,
        u.lunch_batch,
        u.lunch_relief_note,
        u.presence_status,
        u.presence_reason,
        u.presence_status === 'sin_llegar' ? null : nowIso,
      ]
    );

    const { hash, salt, fingerprint } = hashPin(u.pin);
    await pgClient.query(
      `INSERT INTO public.user_pins (user_id, pin_hash, pin_salt, pin_fingerprint, reset_required)
       VALUES ($1,$2,$3,$4,false)
       ON CONFLICT (user_id) DO UPDATE SET pin_hash = EXCLUDED.pin_hash, pin_salt = EXCLUDED.pin_salt, pin_fingerprint = EXCLUDED.pin_fingerprint`,
      [uid, hash, salt, fingerprint]
    );

    // Completar tareas parciales de su zona
    const { rows: zoneTasks } = await pgClient.query(
      `SELECT id FROM public.task_templates WHERE zone_id = $1 ORDER BY sort_order ASC LIMIT $2`,
      [u.zone_id, u.tasksDone]
    );
    for (const t of zoneTasks) {
      await pgClient.query(
        `INSERT INTO public.task_completions (user_id, task_template_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
        [uid, t.id]
      );
    }
  }

  // Crear 3 alertas activas realistas (con prioridades, ubicación y pines exactos en el mapa) + 1 resuelta
  const { rows: a1 } = await pgClient.query(
    `INSERT INTO public.alerts
       (alert_type, priority, incident_category, status, created_by, target_scope, location_zone_id, location_text, map_x, map_y, needed_count, message)
     VALUES
       ('incident', 'critica', 'seguridad', 'en_atencion', $1, 'all', 'Z4', 'Puerta de acceso Área VIP / Backstage', 455, 102, 1, 'Asistente sin Manilla VIP insiste en ingresar a Backstage. Se requiere presencia del guardia de seguridad.')
     RETURNING id`,
    [userMap.get('andres_z4')]
  );
  await pgClient.query(
    `INSERT INTO public.alert_responses (alert_id, user_id, response_status) VALUES ($1, $2, 'en_camino')`,
    [a1[0].id, userMap.get('robson_demo')]
  );

  const { rows: a2 } = await pgClient.query(
    `INSERT INTO public.alerts
       (alert_type, priority, incident_category, status, created_by, target_scope, target_zone_id, location_zone_id, location_text, map_x, map_y, needed_count, message)
     VALUES
       ('urgent_call', 'alta', '', 'en_atencion', $1, 'all', NULL, 'Z1', 'Ingreso Sur — Fila VIP / Lista Especial', 355, 725, 2, 'Llegó un grupo grande de speakers e invitados VIP. Necesitamos 2 personas de apoyo para agilizar entrega de Manillas VIP.')
     RETURNING id`,
    [userMap.get('carla_z1')]
  );
  await pgClient.query(
    `INSERT INTO public.alert_responses (alert_id, user_id, response_status) VALUES ($1, $2, 'en_camino')`,
    [a2[0].id, userMap.get('sofia_z5')]
  );

  await pgClient.query(
    `INSERT INTO public.alerts
       (alert_type, priority, incident_category, status, created_by, target_scope, target_zone_id, location_zone_id, location_text, map_x, map_y, needed_count, message)
     VALUES
       ('support_request', 'media', 'agua', 'abierta', $1, 'zone', 'Z8', 'Z2', 'Lado izquierdo escenario principal', 195, 240, 1, 'Necesitamos 6 botellas de agua para el equipo de Escenario antes del inicio de la charla de ATC Red Enlace.')`,
    [userMap.get('lucia_z2')]
  );

  await pgClient.query(
    `INSERT INTO public.alerts
       (alert_type, priority, incident_category, status, created_by, target_scope, location_zone_id, location_text, map_x, map_y, needed_count, message, resolved_by, resolved_at, resolution_note)
     VALUES
       ('support_request', 'baja', 'relevo', 'resuelta', $1, 'zone', 'Z3', 'Puerta única Talleres', 302, 660, 1, 'Relevo rápido de 5 minutos en puerta de Talleres.', $2, now(), 'Cubierto por Z8 sin novedad.')`,
    [userMap.get('valeria_z3'), userMap.get('robson_demo')]
  );

  // 2 Reasignaciones de ejemplo (1 confirmada, 1 pendiente)
  await pgClient.query(
    `INSERT INTO public.reassignments (user_id, from_zone_id, to_zone_id, from_shift, to_shift, note, reassigned_by, confirmed_at)
     VALUES
       ($1, 'Z1', 'Z2', 'Pico', 'Jornada', 'Rebalanceo post-pico 10:15 para apoyar convocatoria de sponsors en Escenario.', $2, now()),
       ($3, 'Z7', 'Z6', 'Jornada', 'PM', 'Apoyo extra en Backing de Prensa durante el Minuto Foto de las 15:00.', $2, NULL)`,
    [userMap.get('mateo_z1'), userMap.get('robson_demo'), userMap.get('fernando_z7')]
  );

  // 2 Sugerencias en el buzón de Marketing
  await pgClient.query(
    `INSERT INTO public.dynamic_suggestions (user_id, title, description)
     VALUES
       ($1, 'Reto "Mi primera wallet en 60s" en P1/P2', 'Grabar videos cortos de asistentes mostrando su merch de Binance/OKX y etiquetando @cripto_conf + @criptoPP1.'),
       ($2, 'Foto panorámica grupal desde tarima antes del break', 'Pedir a todo el auditorio levantar las manos mientras el fotógrafo dispara desde el escenario LED.')`,
    [userMap.get('camila_z6'), userMap.get('lucas_z6')]
  );

  console.log('OK: Escenario realista "en pleno evento" cargado (12 voluntarios demo, 4 alertas con pines en mapa, reasignaciones, tareas y sugerencias).');
} finally {
  await pgClient.end();
}
