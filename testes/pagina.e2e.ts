import { expect, test } from '@playwright/test';

test('o exemplo mostra o que o robô leu e o que mudar', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#balao')).toContainText('I D I O M A S');
  await expect(page.locator('.sumiu')).toHaveCount(2);
  await expect(page.locator('#amostra .nova')).toContainText('Recebi e conferi mercadorias');
  await page.getByRole('button', { name: 'Ver as 8 mudanças deste exemplo' }).click();
  await expect(page.locator('#titulo')).toHaveText('8 coisas para mudar neste currículo');
  await expect(page.locator('#balao')).toHaveText('Seu e-mail sumiu');
  await expect(page.locator('.marca-texto')).toHaveCount(1);
});

test('uma mudança por vez, com a frase pronta para copiar', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.setInputFiles('#arquivo', 'public/exemplo.pdf');
  await expect(page.locator('#titulo')).toHaveText('8 coisas para mudar no seu currículo');
  for (let i = 0; i < 5; i++) await page.locator('#proxima').click();
  await expect(page.locator('#conta')).toHaveText('6 de 8');
  await expect(page.locator('#mudanca del').first()).toHaveText('Recebimento e conferência de mercadorias.');
  await page.getByRole('button', { name: 'Copiar frase' }).first().click();
  await expect(page.getByText('Copiado. Falta preencher 1 espaço')).toBeVisible();
  await page.getByLabel('Complete: quantos').first().fill('300');
  await expect(page.getByRole('button', { name: 'Copiar frase' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Copiar frase' }).first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Recebi e conferi mercadorias, cerca de 300 itens por dia.',
  );
  for (let i = 0; i < 3; i++) await page.locator('#proxima').click();
  await expect(page.locator('#balao')).toHaveText('Isto aqui já está bom');
  await expect(page.locator('.acertos li')).not.toHaveCount(0);
});

test('comparar com a vaga mostra o que falta e monta o que acrescentar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Ver as/ }).click();
  await page.getByRole('tab', { name: 'Vaga' }).click();
  await page.locator('#comparar').click();
  await expect(page.locator('#aviso-da-vaga')).toHaveText('Cole o texto da vaga primeiro.');
  await page.locator('#texto-da-vaga').fill('Requisitos: Excel, WMS e experiência com roteirização.');
  await page.locator('#comparar').click();
  await expect(page.locator('#balao')).toHaveText('A vaga pede 2 coisas que seu currículo não diz');
  await page.getByLabel('WMS').check();
  await expect(page.locator('.pronto .nova')).toHaveText('Habilidades: WMS.');
  await expect(page.locator('.ja-tem')).toContainText('Excel');
});

test('o currículo não sai do aparelho, nem com a internet desligada', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-leitor', 'pronto');

  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(`${r.method()} ${r.url()}`));
  await context.setOffline(true);
  await page.setInputFiles('#arquivo', 'public/exemplo.pdf');

  await expect(page.locator('#titulo')).toHaveText('8 coisas para mudar no seu currículo');
  expect(pedidos.filter((p) => !/ (blob|data):/.test(p))).toEqual([]);
});

test('o exemplo guardado é a leitura de verdade', async ({ page }) => {
  await page.goto('/');
  const linhas = page.locator('#lido li:not(.por-ler)');
  await expect(linhas).toHaveCount(37);
  const guardado = await linhas.allTextContents();
  await page.setInputFiles('#arquivo', 'public/exemplo.pdf');
  await expect(page.locator('#titulo')).toHaveText('8 coisas para mudar no seu currículo');
  expect(await page.locator('#lido li').allTextContents()).toEqual(guardado);
});

test('arquivo que não é PDF recebe uma saída clara', async ({ page }) => {
  await page.goto('/');
  await page.setInputFiles('#arquivo', { name: 'curriculo.docx', mimeType: 'application/msword', buffer: Buffer.from('oi') });
  await expect(page.locator('#erro')).toContainText('Salvar como PDF');
  await page.setInputFiles('#arquivo', { name: 'quebrado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('oi') });
  await expect(page.locator('#erro')).toContainText('Não consegui abrir');
  await expect(page.locator('#erro')).not.toContainText('anterior');
  await page.setInputFiles('#arquivo', 'public/exemplo.pdf');
  await expect(page.locator('#titulo')).toHaveText('8 coisas para mudar no seu currículo');
  await page.setInputFiles('#arquivo', { name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('oi') });
  await expect(page.locator('#erro')).toContainText('O resultado na tela é do arquivo anterior.');
});

test('a página não rola para o lado', async ({ page }) => {
  const cabe = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await page.goto('/');
  await expect(page.locator('.pagina img')).toBeVisible();
  expect(await cabe()).toBe(true);
  await page.getByRole('button', { name: /Ver as/ }).click();
  expect(await cabe()).toBe(true);

  // Resposta comprida quebra de linha junto com a frase, em vez de empurrar a página.
  for (let i = 0; i < 5; i++) await page.locator('#proxima').click();
  const espaco = page.getByLabel('Complete: quantos').first();
  await espaco.fill('mais de duzentos e cinquenta, contando as devoluções e os pedidos que chegam pela manhã');
  expect(await cabe()).toBe(true);
  await espaco.fill('');
  await expect(espaco).toBeEmpty();
});
