/**
 * Gera public/exemplo.pdf: o currículo inventado da página inicial.
 * Ele imita o que um editor de design entrega: duas colunas, título com letras
 * espaçadas, ícones de fonte e blocos guardados na ordem em que foram criados.
 */
import { readFile, writeFile } from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from '@cantoo/pdf-lib';

const pasta = 'scripts/fontes/poppins';
const doc = await PDFDocument.create();
doc.registerFontkit(fontkit);
const peso = async (p) => doc.embedFont(await readFile(`${pasta}-${p}.ttf`), { subset: false });
const [leve, normal, medio, forte] = [await peso(300), await peso(400), await peso(500), await peso(700)];

const L = 595;
const A = 842;
const pagina = doc.addPage([L, A]);
const cor = (h) => rgb(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const tinta = cor('2B2B33');
const cinza = cor('6B6B76');
const vinho = cor('6E2142');
const claro = cor('FBEFF3');

const escrever = (texto, x, y, { fonte = normal, tamanho = 9, cor: c = tinta } = {}) =>
  pagina.drawText(texto, { x, y: A - y, size: tamanho, font: fonte, color: c });

const espacado = (texto, x, y, c) => {
  let cursor = x;
  for (const letra of texto) {
    escrever(letra, cursor, y, { fonte: forte, tamanho: 10.5, cor: c });
    cursor += forte.widthOfTextAtSize(letra, 10.5) + 5.2;
  }
};

/** Escreve como desenho: quem lê o arquivo não encontra letra nenhuma. */
const comoDesenho = async (texto, x, y, tamanho, c) => {
  const fonte = fontkit.create(await readFile(`${pasta}-400.ttf`));
  const escala = tamanho / fonte.unitsPerEm;
  let cursor = x;
  for (const [i, glifo] of fonte.layout(texto).glyphs.entries()) {
    const caminho = glifo.path.scale(1, -1).toSVG();
    if (caminho) pagina.drawSvgPath(caminho, { x: cursor, y: A - y, scale: escala, color: c, borderWidth: 0 });
    cursor += fonte.layout(texto).positions[i].xAdvance * escala;
  }
};

pagina.drawRectangle({ x: 0, y: 0, width: 200, height: A, color: vinho });

// Ordem de criação: primeiro a lateral de baixo para cima, depois os cargos, e o nome por último.
espacado('IDIOMAS', 28, 640, claro);
escrever('Inglês intermediário', 28, 662, { cor: claro });
escrever('Espanhol básico', 28, 678, { cor: claro });

espacado('HABILIDADES', 28, 420, claro);
for (const [i, h] of ['Excel avançado', 'Power BI', 'SAP (estoque)', 'Negociação', 'Gestão de equipe', 'Inventário'].entries()) {
  const y = 444 + i * 28;
  escrever(h, 28, y, { cor: claro });
  pagina.drawRectangle({ x: 28, y: A - y - 9, width: 140, height: 3, color: cor('8F4763') });
  pagina.drawRectangle({ x: 28, y: A - y - 9, width: [126, 100, 112, 90, 104, 130][i], height: 3, color: claro });
}

const cargo = (y, titulo, empresa, data, linhas) => {
  escrever(data, 228, y, { fonte: medio, tamanho: 8.5, cor: vinho });
  for (const [i, l] of linhas.entries()) escrever(l, 228, y + 34 + i * 14, { fonte: leve, tamanho: 9, cor: cinza });
  escrever(empresa, 228, y + 17, { fonte: medio, tamanho: 9 });
  escrever(titulo, 320, y, { fonte: forte, tamanho: 11 });
};

cargo(560, 'Auxiliar de estoque', 'Mercado Bom Dia', '2017 a 2019', [
  'Recebimento e conferência de mercadorias.',
  'Inventário mensal de 4 mil itens.',
]);
cargo(300, 'Coordenadora de logística', 'Transportes Serra Azul', '2022 a 2026', [
  'Equipe de 14 pessoas em dois turnos.',
  'Reduziu o atraso das entregas de 11% para 4%.',
  'Implantou o roteiro digital da frota.',
]);
espacado('EXPERIÊNCIA', 228, 268, vinho);
cargo(432, 'Analista de logística', 'Distribuidora Vale Verde', '2019 a 2022', [
  'Controle de 6 mil itens no SAP.',
  'Negociação de frete com 20 transportadoras.',
  'Painel de entregas no Power BI.',
]);

espacado('CONTATO', 28, 250, claro);
await comoDesenho('(11) 90000-1234', 28, 276, 9, claro);
await comoDesenho('marina@exemplo.com.br', 28, 296, 9, claro);
escrever('Guarulhos, SP', 28, 316, { cor: claro });

espacado('FORMAÇÃO', 228, 668, vinho);
escrever('Tecnologia em Logística', 228, 692, { fonte: medio, tamanho: 10 });
escrever('Faculdade Central de Guarulhos, 2018', 228, 708, { fonte: leve, cor: cinza });

escrever('Marina Duarte', 228, 92, { fonte: forte, tamanho: 30, cor: vinho });
escrever('Coordenadora de logística', 228, 116, { tamanho: 13, cor: cinza });
for (const [i, l] of [
  'Nove anos organizando estoque, frota e gente.',
  'Procuro uma operação grande para deixar mais simples.',
].entries())
  escrever(l, 228, 160 + i * 15, { fonte: leve, tamanho: 9.5 });

// Retrato desenhado: círculo com cabeça e ombros.
pagina.drawCircle({ x: 100, y: A - 120, size: 58, color: cor('E9B7C6') });
pagina.drawSvgPath('M-38 44 C-34 14 -16 8 0 8 C16 8 34 14 38 44 A58 58 0 0 1 -38 44 Z', {
  x: 100,
  y: A - 120,
  color: cor('F7DDE5'),
  borderWidth: 0,
});
pagina.drawCircle({ x: 100, y: A - 106, size: 22, color: cor('B9785A') });
pagina.drawSvgPath('M-24 4 C-28 -30 28 -30 24 4 C20 -10 -8 -12 -24 4 Z', {
  x: 100,
  y: A - 110,
  color: cor('3A1D22'),
  borderWidth: 0,
});

doc.setTitle('Currículo de exemplo (pessoa inventada)');
doc.setProducer('gerar-exemplo.mjs');
await writeFile('public/exemplo.pdf', await doc.save());
console.log('public/exemplo.pdf pronto');
