import { expect, test } from '@playwright/test';

test.describe('Hito 1: Acceso Lista Blanca, Bloqueo 3/3min y Tema Dark/Light', () => {
  test('CA-09.1: cambia entre Modo Dark y Modo Light y persiste tras recargar', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('button', { name: /Cambiar a modo claro/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('CA-01.1 y CA-01.2: rechaza correo fuera de lista blanca y bloquea 3 min tras 3 fallos', async ({
    page,
  }) => {
    await page.goto('/login');
    const unique = Date.now();

    for (let i = 1; i <= 3; i++) {
      await page.locator('#login-email').fill(`externo_${unique}_${i}@example.com`);
      await page.getByRole('button', { name: /Continuar al PIN/i }).click();
      await expect(page.getByRole('alert')).toBeVisible();
    }

    // Tras 3 intentos fallidos debe mostrar el bloqueo temporal con cuenta regresiva
    await expect(page.getByText(/Acceso pausado por seguridad/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Continuar al PIN/i })).toBeDisabled();
  });
});
