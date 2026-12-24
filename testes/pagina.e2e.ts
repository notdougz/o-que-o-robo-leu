import { expect, test } from '@playwright/test';

test('o exemplo mostra o que o robô leu', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.balao')).toContainText('I D I O M A S');
  await expect(page.locator('#problemas-exemplo li')).toHaveCount(5);
  await expect(page.locator('.sumiu')).toHaveCount(2);
  await page.getByRole('button', { name: 'Seu e-mail sumiu' }).click();
  await expect(page.locator('.marca-texto')).toHaveCount(1);
});

test('o currículo não sai do aparelho, nem com a internet desligada', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('#problemas-exemplo li').first()).toBeAttached();
  await page.waitForLoadState('networkidle');

  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(`${r.method()} ${r.url()}`));
  await context.setOffline(true);
  await page.setInputFiles('#arquivo', 'public/exemplo.pdf');

  await expect(page.locator('#titulo')).toHaveText('5 coisas deram errado na leitura');
  expect(pedidos.filter((p) => !/ (blob|data):/.test(p))).toEqual([]);
});

test('arquivo que não é PDF recebe uma saída clara', async ({ page }) => {
  await page.goto('/');
  await page.setInputFiles('#arquivo', { name: 'curriculo.docx', mimeType: 'application/msword', buffer: Buffer.from('oi') });
  await expect(page.locator('#erro')).toContainText('Salvar como PDF');
  await page.setInputFiles('#arquivo', { name: 'quebrado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('oi') });
  await expect(page.locator('#erro')).toContainText('Não consegui abrir');
});

test('a página não rola para o lado', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.pagina canvas')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
