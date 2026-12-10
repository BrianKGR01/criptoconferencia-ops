/**
 * Ejecuta archivos SQL contra DATABASE_URL (.env) de forma segura.
 * Uso:
 *   node scripts/run-sql.mjs supabase/migrations/0001_initial_schema.sql
 *   node scripts/run-sql.mjs --seed-admin correo@ejemplo.com "Nombre Admin"
 */
import fs from 'node:fs';
import path from 'node:path';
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

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('ERROR: DATABASE_URL no está definido en .env / .env.local');
  process.exit(1);
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Uso: node scripts/run-sql.mjs <archivo.sql> | --seed-admin <email> <nombre>');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  if (args[0] === '--seed-admin') {
    const email = (args[1] || '').trim().toLowerCase();
    const fullName = (args[2] || 'Administrador').trim();
    if (!email || !email.includes('@')) {
      throw new Error('Correo inválido para --seed-admin');
    }
    await client.query(
      `INSERT INTO public.whitelist_entries (email, full_name, assigned_role, shift, active)
       VALUES ($1, $2, 'admin', 'Jornada', true)
       ON CONFLICT (email) DO UPDATE
       SET assigned_role = 'admin', active = true, updated_at = now()`,
      [email, fullName]
    );
    console.log('OK: Admin inicial habilitado en whitelist_entries.');
  } else {
    for (const file of args) {
      const sql = fs.readFileSync(path.resolve(process.cwd(), file), 'utf-8');
      await client.query(sql);
      console.log('OK: Aplicado', file);
    }
  }
} catch (err) {
  console.error('DB ERROR:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
