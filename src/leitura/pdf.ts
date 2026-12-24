import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import enderecoDoWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { juntarPedacos } from './juntar';
import type { Leitura, Trecho } from './tipos';

pdfjs.GlobalWorkerOptions.workerSrc = enderecoDoWorker;

/** Um leitor só para todos os arquivos: depois de carregado, a página funciona até sem internet. */
const leitor = new pdfjs.PDFWorker();

export const LIMITE_MB = 15;
export const LIMITE_PAGINAS = 6;

export class ErroDeLeitura extends Error {}

export interface CurriculoAberto {
  leitura: Leitura;
  totalDePaginas: number;
  desenhar(pagina: number, canvas: HTMLCanvasElement, larguraEmPixels: number): Promise<void>;
  fechar(): void;
}

const pasta = (nome: string) => new URL(`${import.meta.env.BASE_URL}pdfjs/${nome}/`, document.baseURI).href;

async function lerPagina(pagina: PDFPageProxy, indice: number): Promise<Trecho[]> {
  const visao = pagina.getViewport({ scale: 1 });
  const conteudo = await pagina.getTextContent();
  const pedacos: Trecho[] = [];
  for (const item of conteudo.items) {
    if (!('str' in item)) continue;
    const [a, b, c, d, e, f] = pdfjs.Util.transform(visao.transform, item.transform) as number[];
    const altura = Math.hypot(c!, d!) || Math.hypot(a!, b!);
    pedacos.push({
      texto: item.str,
      pagina: indice,
      x: e!,
      y: f! - altura * 0.82,
      largura: item.width,
      altura,
    });
  }
  return pedacos;
}

export async function abrirPdf(arquivo: ArrayBuffer): Promise<CurriculoAberto> {
  const tarefa = pdfjs.getDocument({
    data: new Uint8Array(arquivo),
    worker: leitor,
    standardFontDataUrl: pasta('standard_fonts'),
    cMapUrl: pasta('cmaps'),
    wasmUrl: pasta('wasm'),
    cMapPacked: true,
    enableXfa: false,
    verbosity: 0,
  });

  let documento: PDFDocumentProxy;
  try {
    documento = await tarefa.promise;
  } catch (erro) {
    void tarefa.destroy();
    if (erro instanceof Error && erro.name === 'PasswordException') {
      throw new ErroDeLeitura(
        'Este PDF tem senha. O sistema da vaga também não abriria. Salve uma cópia sem senha e tente de novo.',
      );
    }
    throw new ErroDeLeitura('Não consegui abrir este arquivo como PDF. Exporte o currículo de novo e tente outra vez.');
  }

  const quantas = Math.min(documento.numPages, LIMITE_PAGINAS);
  const paginas = await Promise.all(Array.from({ length: quantas }, (_, i) => documento.getPage(i + 1)));
  const pedacos = (await Promise.all(paginas.map(lerPagina))).flat();
  const anotacoes = (await Promise.all(paginas.map((p) => p.getAnnotations()))).flat() as { url?: string; unsafeUrl?: string }[];

  return {
    totalDePaginas: documento.numPages,
    leitura: {
      paginas: paginas.map((p) => {
        const { width, height } = p.getViewport({ scale: 1 });
        return { largura: width, altura: height };
      }),
      trechos: juntarPedacos(pedacos),
      links: anotacoes.map((a) => a.url ?? a.unsafeUrl ?? '').filter(Boolean),
    },
    async desenhar(indice, canvas, larguraEmPixels) {
      const pagina = paginas[indice];
      if (!pagina) return;
      const escala = larguraEmPixels / pagina.getViewport({ scale: 1 }).width;
      const viewport = pagina.getViewport({ scale: escala });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await pagina.render({ canvas, viewport }).promise;
    },
    fechar: () => void tarefa.destroy(),
  };
}

/** Texto que o PDF guarda mas que não aparece no desenho: cor igual à do fundo ou letra minúscula. */
export function acharInvisiveis(trechos: Trecho[], canvas: HTMLCanvasElement, larguraDaPagina: number): Trecho[] {
  const pincel = canvas.getContext('2d', { willReadFrequently: true });
  if (!pincel) return [];
  const escala = canvas.width / larguraDaPagina;
  return trechos.filter((t) => {
    if (t.texto.replace(/\s/g, '').length < 4) return false;
    if (t.altura < 2) return true;
    const x = Math.max(0, Math.floor(t.x * escala));
    const y = Math.max(0, Math.floor(t.y * escala));
    const largura = Math.min(canvas.width - x, Math.ceil(t.largura * escala));
    const altura = Math.min(canvas.height - y, Math.ceil(t.altura * escala));
    if (largura < 4 || altura < 3) return false;
    const { data } = pincel.getImageData(x, y, largura, altura);
    let menor = 255;
    let maior = 0;
    for (let i = 0; i < data.length; i += 4) {
      const luz = data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11;
      if (luz < menor) menor = luz;
      if (luz > maior) maior = luz;
    }
    return maior - menor < 12;
  });
}
