import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import pg from 'pg';

const TEST_EMAIL = 'e2e.admin.ops@example.com';

function loadDatabaseUrl(): string {
  for (const name of ['.env.local', '.env']) {
    const file = path.resolve(process.cwd(), name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf-8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (k === 'DATABASE_URL' && v) return v;
    }
  }
  throw new Error('DATABASE_URL no encontrado para tests E2E.');
}

async function withDb<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const client = new pg.Client({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function cleanupTestArtifacts() {
  await withDb(async (client) => {
    const { rows } = await client.query(`SELECT id FROM auth.users WHERE email = $1`, [TEST_EMAIL]);
    const userId = rows[0]?.id as string | undefined;
    if (userId) {
      await client.query(`DELETE FROM public.alert_responses WHERE user_id = $1`, [userId]);
      await client.query(`DELETE FROM public.alerts WHERE created_by = $1`, [userId]);
      await client.query(`DELETE FROM public.reassignments WHERE user_id = $1 OR reassigned_by = $1`, [
        userId,
      ]);
      await client.query(`DELETE FROM public.dynamic_suggestions WHERE user_id = $1`, [userId]);
      await client.query(`DELETE FROM public.audit_logs WHERE actor_id = $1`, [userId]);
      await client.query(`DELETE FROM auth.users WHERE id = $1`, [userId]);
    }
    await client.query(`DELETE FROM public.whitelist_entries WHERE email = $1`, [TEST_EMAIL]);
    await client.query(`DELETE FROM public.auth_rate_limits`);
  });
}

test.describe('Hitos 2–5: Flujo Operativo Completo E2E (Mobile 390x844)', () => {
  test.beforeAll(async () => {
    await cleanupTestArtifacts();
    await withDb(async (client) => {
      await client.query(
        `INSERT INTO public.whitelist_entries
           (email, full_name, assigned_role, assigned_zone_id, shift, is_ticketeg_trained, diet_note, lunch_batch, active)
         VALUES ($1, 'E2E Admin Ops', 'admin', 'Z1', 'Jornada', true, 'Sin lacteos', 'Tanda 1 (12:00)', true)`,
        [TEST_EMAIL]
      );
    });
  });

  test.afterAll(async () => {
    await cleanupTestArtifacts();
  });

  test('Onboarding PIN + Cronogramas + Mapa + Presencia + Mi Rol + Redes + Guía + Alertas + Admin', async ({
    page,
  }) => {
    test.setTimeout(90_000);

    // 1. Primer ingreso (Onboarding con Nickname + PIN 6 dígitos)
    await page.goto('/login');
    await page.locator('#login-email').fill(TEST_EMAIL);
    await page.getByRole('button', { name: /Continuar al PIN/i }).click();

    await expect(page.getByText(/Primer ingreso/i)).toBeVisible();
    await page.locator('#onb-nick').fill('e2eadmin');

    for (const digit of ['1', '2', '3', '4', '5', '6']) {
      await page.getByRole('button', { name: `Dígito ${digit}` }).click();
    }
    await expect(page.getByText(/Confirma tu PIN de 6 dígitos/i)).toBeVisible();
    for (const digit of ['1', '2', '3', '4', '5', '6']) {
      await page.getByRole('button', { name: `Dígito ${digit}` }).click();
    }

    // Debe entrar al Shell principal
    await expect(page.getByRole('button', { name: /Cambiar mi estado de presencia/i })).toBeVisible({
      timeout: 20_000,
    });

    // 2. Check-in rápido dentro del selector de presencia + Validación fuera_otro (CA-02.1)
    await page.getByRole('button', { name: /Cambiar mi estado de presencia/i }).click();
    await page.getByRole('button', { name: /Ya llegué · Registrar entrada/i }).click();
    await expect(
      page.getByRole('button', { name: /Cambiar mi estado de presencia/i })
    ).toContainText(/En puesto/i);

    await page.getByRole('button', { name: /Cambiar mi estado de presencia/i }).click();
    await page.getByRole('button', { name: /Fuera de Fexpocruz \(Otro\)/i }).click();
    await page.getByRole('button', { name: /Confirmar salida de Fexpocruz/i }).click();
    await expect(page.getByRole('dialog').getByText(/mín\. 3 caracteres/i)).toBeVisible();

    await page.locator('#presence-reason').fill('Comprar agua para Z1');
    await page.getByRole('button', { name: /Confirmar salida de Fexpocruz/i }).click();
    await expect(
      page.getByRole('button', { name: /Cambiar mi estado de presencia/i })
    ).toContainText(/Fuera/i);

    // Volver a En puesto
    await page.getByRole('button', { name: /Cambiar mi estado de presencia/i }).click();
    await page.getByRole('button', { name: /En puesto \(Dentro Fexpocruz\)/i }).click();
    await expect(
      page.getByRole('button', { name: /Cambiar mi estado de presencia/i })
    ).toContainText(/En puesto/i);

    // 3. Cronogramas (3 pistas) + Modal de detalle al hacer clic + Regla RN-04 en Talleres
    await page.getByRole('button', { name: /Charlas \(Principal\)/i }).click();
    await expect(page.getByText(/PRIORIDAD SPONSOR/i).first()).toBeVisible();
    await page.getByText(/PRIORIDAD SPONSOR/i).first().click();
    await expect(page.getByRole('dialog', { name: /Detalle del bloque/i })).toBeVisible();
    await page.getByRole('button', { name: /Cerrar detalle del bloque/i }).click();
    await page.getByRole('button', { name: /Talleres \(~250\)/i }).click();
    await expect(page.getByText(/Gafete de Talleres o Manilla VIP/i)).toBeVisible();

    // 4. Mapa SVG Pabellón Brasil + Bottom Sheet interactivo
    const bottomNav = page.getByRole('navigation', { name: /Navegación inferior móvil/i });
    await bottomNav.getByRole('button', { name: /^Mapa$/i }).click();
    await expect(
      page.getByRole('img', { name: /Plano aéreo interactivo del Pabellón Brasil/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Z3 ·/i }).click();
    await expect(page.getByRole('heading', { name: /Sala de Talleres/i })).toBeVisible();
    await expect(page.getByText(/Gafete de Talleres/i).first()).toBeVisible();

    // 5. Mi Rol + Checklist tiqueable + Modal explorar otros roles
    await bottomNav.getByRole('button', { name: /^Mi Rol$/i }).click();
    await expect(page.getByText(/Checklist de Mis Tareas/i)).toBeVisible();
    await expect(page.getByText(/Tanda 1 \(12:00\)/i)).toBeVisible();
    await page.getByText(/Verificar acceso al sistema Ticketeg/i).click();
    await expect(page.getByText(/1\/5 \(20%\)/i)).toBeVisible();

    await page.getByRole('button', { name: /Explorar otros roles/i }).click();
    await expect(page.getByRole('dialog', { name: /Explorar otros roles/i })).toBeVisible();
    await page.getByRole('button', { name: /Cerrar modal de roles/i }).click();

    // 6. Redes / Dinámicas + Sugerencia
    await bottomNav.getByRole('button', { name: /^Redes$/i }).click();
    await expect(page.getByText(/Sorteo con Doble Chance/i)).toBeVisible();
    await page.getByPlaceholder(/Título corto de tu idea/i).fill('Reto Foto en Stand P1');
    await page
      .getByPlaceholder(/¿Cómo funcionaría en piso/i)
      .fill('Selfie grupal etiquetando @cripto_conf');
    await page.getByRole('button', { name: /Proponer dinámica/i }).click();
    await expect(page.getByText(/Reto Foto en Stand P1/i)).toBeVisible();

    // 7. Guía / Directorio con buscador
    await bottomNav.getByRole('button', { name: /^Guía$/i }).click();
    await page.getByPlaceholder(/Buscar Binance, OKX/i).fill('Binance');
    await expect(page.getByRole('heading', { name: /Binance/i })).toBeVisible();

    // 8. Centro de Alertas: crear + responder "Ya voy" + resolver
    await page.getByRole('button', { name: /Abrir centro de alertas/i }).click();
    const alertsDialog = page.getByRole('dialog', { name: /Centro de Alertas e Incidentes/i });
    await expect(alertsDialog).toBeVisible();
    await alertsDialog
      .getByPlaceholder(/Ej\. Necesito 2 voluntarios YA/i)
      .fill('Prueba E2E: refuerzo en Z1');
    await alertsDialog.getByRole('button', { name: /^Enviar$/i }).click();

    await expect(alertsDialog.getByText(/Prueba E2E: refuerzo en Z1/i)).toBeVisible({
      timeout: 10_000,
    });
    await alertsDialog.getByRole('button', { name: /Ya voy \/ En camino/i }).first().click();
    await expect(alertsDialog.getByRole('button', { name: /Ya llegué al punto/i })).toBeVisible();
    await alertsDialog.getByRole('button', { name: /Marcar Resuelta/i }).first().click();
    await expect(alertsDialog.getByText(/Prueba E2E: refuerzo en Z1/i)).toHaveCount(0);
    await alertsDialog.getByRole('button', { name: /Cerrar alertas/i }).click();

    // 9. Panel Admin: KPIs + Editar Contenido + Whitelist + Configuración Feature Flags
    await page.getByRole('button', { name: /^Admin$/i }).click();
    await expect(page.getByText(/Panel Operativo de Coordinación/i)).toBeVisible();
    await page.getByRole('button', { name: /^Editar Contenido$/i }).click();
    await expect(page.getByRole('button', { name: /Editar \/ Foto/i }).first()).toBeVisible();
    await page.getByRole('button', { name: /Whitelist Correos/i }).click();
    await expect(page.getByText(TEST_EMAIL)).toBeVisible();
    await page.getByRole('button', { name: /Configuración/i }).click();
    const capSwitch = page.getByRole('switch').first();
    await expect(capSwitch).toHaveAttribute('aria-checked', 'false');
    await capSwitch.click();
    await expect(capSwitch).toHaveAttribute('aria-checked', 'true');
    // Restaurar a false por defecto
    await capSwitch.click();
    await expect(capSwitch).toHaveAttribute('aria-checked', 'false');

    // 10. Cerrar sesión y probar acceso DIRECTO 1-paso solo con PIN 6 dígitos (sin correo)
    await page.getByRole('button', { name: /Cerrar sesión/i }).first().click();
    await expect(page.getByRole('heading', { name: /Ingresa tu PIN/i })).toBeVisible({
      timeout: 15_000,
    });
    for (const digit of ['1', '2', '3', '4', '5', '6']) {
      await page.getByRole('button', { name: `Dígito ${digit}` }).click();
    }
    await expect(page.getByRole('button', { name: /Cambiar mi estado de presencia/i })).toBeVisible({
      timeout: 15_000,
    });

    // 11. Verificar que no haya menciones prohibidas en toda la UI
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.toLowerCase()).not.toContain('closing party');
  });
});
