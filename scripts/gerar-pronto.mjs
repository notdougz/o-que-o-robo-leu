/**
 * Lê o exemplo com o mesmo leitor da página e guarda o resultado, para a primeira tela não esperar
 * o leitor de PDF, que é grande. O teste "o exemplo guardado é a leitura de verdade" compara os dois.
 */
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const servidor = await createServer({ server: { port: 4190, strictPort: true }, logLevel: 'error' });
await servidor.listen();
const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage();
  // Uma página vazia do mesmo endereço, para o leitor ter onde carregar as letras.
  await pagina.route('**/vazia', (rota) =>
    rota.fulfill({ contentType: 'text/html', body: '<!doctype html><title>vazia</title>' }),
  );
  await pagina.goto('http://localhost:4190/vazia');
  const arquivo = (await readFile('public/exemplo.pdf')).toString('base64');
  const { leitura, invisiveis, imagem } = await pagina.evaluate(async (base64) => {
    const { abrirPdf, acharInvisiveis } = await import('/src/leitura/pdf.ts');
    const aberto = await abrirPdf(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer);
    const canvas = document.createElement('canvas');
    await aberto.desenhar(0, canvas, 1000);
    return {
      leitura: aberto.leitura,
      invisiveis: acharInvisiveis(aberto.leitura.trechos, canvas, aberto.leitura.paginas[0].largura).length,
      imagem: canvas.toDataURL('image/webp', 0.86).split(',')[1],
    };
  }, arquivo);
  if (invisiveis > 0) throw new Error('o exemplo tem texto escondido, e a página não espera por isso');
  const curto = (_, valor) => (typeof valor === 'number' ? Math.round(valor * 100) / 100 : valor);
  await writeFile('src/exemplo.json', `${JSON.stringify(leitura, curto, 2)}\n`);
  await writeFile('public/exemplo.webp', Buffer.from(imagem, 'base64'));
  console.log(`src/exemplo.json (${leitura.trechos.length} trechos) e public/exemplo.webp prontos`);
} finally {
  await navegador.close();
  await servidor.close();
}
