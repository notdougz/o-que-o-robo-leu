import '@fontsource-variable/gabarito';
import '@fontsource/dm-mono/latin-400.css';
import exemplo from './exemplo.json';
import { linhaPorLinha } from './leitura/juntar';
import { acharProblemas } from './leitura/problemas';
import type { Leitura, Problema, Trecho } from './leitura/tipos';
import { Caminho } from './ui/caminho';

const achar = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const cena = achar('cena');
const titulo = achar('titulo');
const resumo = achar('resumo');
const entrada = achar<HTMLInputElement>('arquivo');
const botao = document.querySelector<HTMLLabelElement>('label[for=arquivo]')!;
const erro = achar('erro');
const paginas = achar('paginas');
const legenda = achar('legenda');
const lido = achar<HTMLOListElement>('lido');
const nomeLido = achar('nome-lido');
const soltar = achar('soltar');

const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
const textoInicial = { titulo: titulo.textContent!, resumo: resumo.textContent!, legenda: legenda.textContent! };

/** Um currículo já lido: o texto, o desenho das páginas e o que o desenho não mostra. */
interface Lido {
  leitura: Leitura;
  desenhos: (HTMLCanvasElement | HTMLImageElement)[];
  invisiveis: Trecho[];
  totalDePaginas: number;
}

let leituraAtual: Leitura | undefined;
let caminho: Caminho | undefined;
let rodada = 0;
let animacao = 0;

const carregarLeitor = () => import('./leitura/pdf');

function emOrdem(): Trecho[] {
  const trechos = leituraAtual?.trechos ?? [];
  const modo = document.querySelector<HTMLInputElement>('input[name=modo]:checked')?.value;
  return modo === 'linha' ? linhaPorLinha(trechos) : trechos;
}

function cumprimentar(trecho: Trecho | undefined) {
  const texto = trecho?.texto ?? '';
  nomeLido.textContent = texto ? `${texto.length > 30 ? `${texto.slice(0, 30).trimEnd()}…` : texto}?` : '… não achei nenhum.';
}

async function ler(animar: boolean) {
  if (!leituraAtual || !caminho) return;
  const trechos = emOrdem();
  const itens = trechos.map((trecho) => {
    const item = document.createElement('li');
    item.textContent = trecho.texto;
    item.addEventListener('pointerenter', () => caminho?.marcar([trecho]));
    return item;
  });
  const itemDo = new Map(trechos.map((t, i) => [t, itens[i]!]));
  itemPorTrecho = itemDo;

  caminho.tracar(trechos);
  if (cena.dataset.estado === 'exemplo') caminho.apontarSumidos(Object.values(SUMIDOS_DO_EXEMPLO).flat());
  caminho.marcar([]);
  cumprimentar(trechos[0]);
  lido.replaceChildren(...itens);
  lido.scrollTop = 0;

  const anda = animar && !semMovimento.matches && trechos.length > 0;
  cena.classList.toggle('lendo', anda);
  if (anda) for (const item of itens) item.classList.add('por-ler');
  const minhaVez = ++animacao;
  await caminho.andar(anda ? Math.min(5000, 900 + trechos.length * 70) : 0, (trecho) => {
    const item = itemDo.get(trecho);
    item?.classList.remove('por-ler');
    if (anda && item) {
      const sobra = item.offsetTop + item.offsetHeight - lido.clientHeight;
      if (sobra > lido.scrollTop) lido.scrollTop = sobra;
    }
  });
  if (minhaVez !== animacao) return;
  cena.classList.remove('lendo');
  // Volta ao começo: é nas primeiras linhas que se vê o estrago.
  if (anda) lido.scrollTo({ top: 0, behavior: 'smooth' });
}

let itemPorTrecho = new Map<Trecho, HTMLLIElement>();

function listar(problemas: Problema[], lista: HTMLElement) {
  lista.replaceChildren(
    ...problemas.map((problema) => {
      const item = document.createElement('li');
      item.className = problema.grave ? 'grave' : 'leve';
      const nome = document.createElement(problema.trechos.length ? 'button' : 'p');
      nome.className = 'nome-do-problema';
      nome.textContent = problema.titulo;
      if (nome instanceof HTMLButtonElement) {
        nome.type = 'button';
        nome.title = 'Mostrar no currículo';
        nome.addEventListener('click', () => mostrar(problema));
      }
      const detalhe = document.createElement('p');
      detalhe.textContent = problema.detalhe;
      const conserto = document.createElement('p');
      conserto.className = 'conserto';
      conserto.textContent = problema.conserto;
      item.append(nome, detalhe, conserto);
      return item;
    }),
  );
}

function mostrar(problema: Problema) {
  caminho?.marcar(problema.trechos);
  for (const item of lido.children) item.classList.remove('marcado');
  const itens = problema.trechos.map((t) => itemPorTrecho.get(t)).filter((i) => i !== undefined);
  for (const item of itens) item.classList.add('marcado');
  if (itens[0]) lido.scrollTop = itens[0].offsetTop - 40;
  achar('folha').scrollIntoView({ block: 'nearest', behavior: semMovimento.matches ? 'auto' : 'smooth' });
}

async function lerPdf(dados: ArrayBuffer): Promise<Lido> {
  const { abrirPdf, acharInvisiveis } = await carregarLeitor();
  const pdf = await abrirPdf(dados);
  try {
    const { leitura, totalDePaginas } = pdf;
    const larguraNaTela = Math.min(900, Math.max(360, paginas.clientWidth)) * Math.min(2, devicePixelRatio || 1);
    const invisiveis: Trecho[] = [];
    const desenhos = await Promise.all(
      leitura.paginas.map(async (pagina, i) => {
        const canvas = document.createElement('canvas');
        await pdf.desenhar(i, canvas, larguraNaTela);
        const daPagina = leitura.trechos.filter((t) => t.pagina === i);
        invisiveis.push(...acharInvisiveis(daPagina, canvas, pagina.largura));
        return canvas;
      }),
    );
    return { leitura, desenhos, invisiveis, totalDePaginas };
  } finally {
    pdf.fechar();
  }
}

function colocar({ leitura, desenhos, invisiveis, totalDePaginas }: Lido, deExemplo: boolean) {
  caminho?.parar();
  const novoCaminho = new Caminho(leitura.paginas);
  leituraAtual = leitura;
  caminho = novoCaminho;
  paginas.replaceChildren(
    ...desenhos.map((desenho, i) => {
      const folha = document.createElement('div');
      folha.className = 'pagina';
      folha.append(desenho, novoCaminho.folhas[i]!);
      return folha;
    }),
  );

  const problemas = acharProblemas(leitura, invisiveis);
  if (deExemplo) for (const p of problemas) p.trechos = SUMIDOS_DO_EXEMPLO[p.id] ?? p.trechos;
  cena.dataset.estado = deExemplo ? 'exemplo' : 'resultado';
  cena.classList.toggle('limpo', problemas.length === 0);
  achar('explica-exemplo').hidden = !deExemplo;
  achar('voltar').hidden = deExemplo;
  achar('problemas').hidden = deExemplo;

  if (deExemplo) {
    titulo.textContent = textoInicial.titulo;
    resumo.textContent = textoInicial.resumo;
    legenda.textContent = textoInicial.legenda;
    botao.textContent = 'Testar meu currículo';
    listar(problemas, achar('problemas-exemplo'));
  } else {
    titulo.textContent = frase(problemas);
    resumo.textContent = problemas.length
      ? naoEhCurriculo(problemas)
        ? 'O robô não achou e-mail, telefone, experiência nem formação. Se for mesmo o seu currículo, veja abaixo como arrumar.'
        : problemas.some((p) => p.trechos.length > 0)
          ? 'Toque nos itens sublinhados para ver onde estão no currículo.'
          : 'Veja abaixo o que aconteceu e como arrumar.'
      : 'Nome, e-mail, telefone e seções chegaram inteiros e na ordem. Agora é com o que está escrito.';
    legenda.textContent =
      totalDePaginas > leitura.paginas.length
        ? `Li as ${leitura.paginas.length} primeiras páginas de ${totalDePaginas}.`
        : leitura.trechos.length > 0
          ? 'A linha azul é o caminho que o robô fez.'
          : 'Sem linha azul: o robô não achou texto nenhum aqui.';
    botao.textContent = 'Testar outro';
    listar(problemas, achar('problemas'));
    titulo.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: semMovimento.matches ? 'auto' : 'smooth' });
  }
  void ler(true);
}

/** No exemplo, o telefone e o e-mail são desenhos. Está aqui onde eles ficam, para a página poder apontar. */
const SUMIDOS_DO_EXEMPLO: Record<string, Trecho[]> = {
  telefone: [{ texto: '(11) 90000-1234', pagina: 0, x: 28, y: 268, largura: 70, altura: 9 }],
  email: [{ texto: 'marina@exemplo.com.br', pagina: 0, x: 28, y: 288, largura: 109, altura: 9 }],
};

const naoEhCurriculo = (problemas: Problema[]) =>
  ['email', 'telefone'].every((id) => problemas.some((p) => p.id === id)) &&
  problemas.some((p) => p.id === 'secoes' && p.titulo.includes(' nem '));

function frase(problemas: Problema[]) {
  if (naoEhCurriculo(problemas)) return 'Isto é mesmo um currículo?';
  if (problemas[0]?.id === 'foto' || problemas[0]?.id === 'fonte') return 'O robô não leu quase nada';
  if (problemas.length === 0) return 'O robô leu tudo certo';
  if (problemas.every((p) => !p.grave))
    return problemas.length === 1 ? 'O robô leu bem, com uma ressalva' : `O robô leu bem, com ${problemas.length} ressalvas`;
  return problemas.length === 1 ? 'Uma coisa deu errado na leitura' : `${problemas.length} coisas deram errado na leitura`;
}

async function receber(arquivo: File | undefined) {
  if (!arquivo) return;
  erro.hidden = true;
  const reclamar = (texto: string) => {
    erro.textContent = cena.dataset.estado === 'resultado' ? `${texto} O resultado na tela é do arquivo anterior.` : texto;
    erro.hidden = false;
  };
  const minhaRodada = ++rodada;
  cena.classList.add('abrindo');
  try {
    const { LIMITE_MB, ErroDeLeitura } = await carregarLeitor();
    if (!/\.pdf$/i.test(arquivo.name) && arquivo.type !== 'application/pdf')
      throw new ErroDeLeitura('Este arquivo não é PDF. No Word ou no Google Docs, use "Salvar como PDF" e teste de novo.');
    if (arquivo.size > LIMITE_MB * 1024 * 1024)
      throw new ErroDeLeitura(
        `Este PDF tem mais de ${LIMITE_MB} MB. Muitos sistemas recusam bem antes disso. Exporte uma versão mais leve.`,
      );
    const novo = await lerPdf(await arquivo.arrayBuffer());
    if (minhaRodada === rodada) colocar(novo, false);
  } catch (e) {
    if (minhaRodada !== rodada) return;
    const { ErroDeLeitura } = await carregarLeitor().catch(() => ({ ErroDeLeitura: undefined }));
    reclamar(
      ErroDeLeitura && e instanceof ErroDeLeitura
        ? e.message
        : 'Algo falhou ao ler este PDF. Exporte o currículo de novo e tente outra vez.',
    );
  } finally {
    if (minhaRodada === rodada) cena.classList.remove('abrindo');
    entrada.value = '';
  }
}

/** O exemplo já vem lido (scripts/gerar-pronto.mjs). Assim a primeira tela não espera o leitor de PDF. */
function abrirExemplo() {
  rodada++;
  cena.classList.remove('abrindo');
  const { largura, altura } = exemplo.paginas[0]!;
  const desenho = new Image(largura, altura);
  desenho.src = `${import.meta.env.BASE_URL}exemplo.webp`;
  desenho.alt = 'Currículo inventado de Marina Duarte, com duas colunas';
  colocar({ leitura: exemplo, desenhos: [desenho], invisiveis: [], totalDePaginas: 1 }, true);
}

/** Lê o PDF do exemplo sem mostrar nada: o leitor fica carregado e a página funciona até sem internet. */
async function aquecer() {
  const resposta = await fetch(`${import.meta.env.BASE_URL}exemplo.pdf`);
  await lerPdf(await resposta.arrayBuffer());
  document.documentElement.dataset.leitor = 'pronto';
}

entrada.addEventListener('change', () => void receber(entrada.files?.[0]));
achar('voltar').addEventListener('click', () => {
  erro.hidden = true;
  abrirExemplo();
});
for (const radio of document.querySelectorAll('input[name=modo]')) radio.addEventListener('change', () => void ler(true));
lido.addEventListener('pointerleave', () => caminho?.marcar([]));

achar('copiar').addEventListener('click', async (evento) => {
  const quem = evento.currentTarget as HTMLButtonElement;
  try {
    await navigator.clipboard.writeText(
      emOrdem()
        .map((t) => t.texto)
        .join('\n'),
    );
    quem.textContent = 'Texto copiado';
  } catch {
    quem.textContent = 'O navegador não deixou copiar';
  }
  setTimeout(() => (quem.textContent = 'Copiar este texto'), 2200);
});

let dentro = 0;
const temArquivo = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false;
addEventListener('dragenter', (e) => {
  if (temArquivo(e)) soltar.hidden = ++dentro <= 0;
});
addEventListener('dragleave', (e) => {
  if (temArquivo(e)) soltar.hidden = --dentro <= 0;
});
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  dentro = 0;
  soltar.hidden = true;
  void receber(e.dataTransfer?.files[0]);
});

abrirExemplo();
const depoisDeAbrir = () => setTimeout(() => void aquecer().catch(() => undefined), 200);
if (document.readyState === 'complete') depoisDeAbrir();
else addEventListener('load', depoisDeAbrir, { once: true });
