import '@fontsource-variable/gabarito';
import '@fontsource/dm-mono/latin-400.css';
import exemplo from './exemplo.json';
import { linhaPorLinha } from './leitura/juntar';
import { textoCorrido } from './leitura/problemas';
import type { Leitura, Problema, Trecho } from './leitura/tipos';
import { analisar, emPortugues } from './analise';
import { Caminho } from './ui/caminho';
import { achar, botao as botaoDe, copiar, criar, irParaRobo } from './ui/dom';
import { mostrarTroca, Mudancas } from './ui/mudancas';
import { Vaga } from './ui/vaga';

const cena = achar('cena');
const titulo = achar('titulo');
const resumo = achar('resumo');
const entrada = achar<HTMLInputElement>('arquivo');
const botao = document.querySelector<HTMLLabelElement>('label[for=arquivo]')!;
const erro = achar('erro');
const paginas = achar('paginas');
const legenda = achar('legenda');
const lido = achar<HTMLOListElement>('lido');
const balao = achar('balao');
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
/** O exemplo não é da pessoa: muda o título e o que aparece marcado. */
let deExemplo = true;
let avisoDePaginas = '';
let rodada = 0;
let animacao = 0;

const carregarLeitor = () => import('./leitura/pdf');

function emOrdem(): Trecho[] {
  const trechos = leituraAtual?.trechos ?? [];
  const modo = document.querySelector<HTMLInputElement>('input[name=modo]:checked')?.value;
  return modo === 'linha' ? linhaPorLinha(trechos) : trechos;
}

/** No exemplo e na aba do texto, o robô diz quem ele acha que é a pessoa: a primeira coisa que leu. */
function cumprimentar(trecho = emOrdem()[0]) {
  const texto = trecho?.texto ?? '';
  const nome = texto.length > 30 ? `${texto.slice(0, 30).trimEnd()}…` : texto;
  balao.replaceChildren('Seu nome é ', nome ? criar('strong', '', `${nome}?`) : '… não achei nenhum.');
}

type Aba = 'mudar' | 'vaga' | 'lido';
const ABAS: Aba[] = ['mudar', 'vaga', 'lido'];
let abaAtual: Aba = 'lido';

function abrirAba(aba: Aba) {
  abaAtual = aba;
  cena.dataset.aba = aba;
  for (const nome of ABAS) {
    const botao = achar(`aba-${nome}`);
    botao.ariaSelected = String(nome === aba);
    botao.tabIndex = nome === aba ? 0 : -1;
    achar(`painel-${nome}`).hidden = nome !== aba;
  }
  legenda.textContent = avisoDePaginas || (aba === 'lido' ? 'Em azul, o caminho que o robô fez.' : '');
  caminho?.marcar([]);
  if (aba === 'mudar') mudancas.retomar();
  else if (aba === 'vaga') vaga.retomar();
  else {
    cumprimentar();
    lido.scrollTop = 0;
  }
}

function falar(fala: string) {
  balao.textContent = fala;
}

const mudancas = new Mudancas({
  aoMostrar(fala, mudanca) {
    falar(fala);
    mostrar(mudanca?.trechos ?? []);
  },
  irParaVaga() {
    abrirAba('vaga');
    achar('aba-vaga').focus({ preventScroll: true });
    irParaRobo();
  },
});
const vaga = new Vaga(falar);

/** Marca no currículo e leva a folha até lá. No celular a folha fica embaixo, então a página não se mexe. */
function mostrar(trechos: Trecho[]) {
  caminho?.marcar(trechos);
  const marca = paginas.querySelector('.marca-texto');
  if (!marca || cena.dataset.estado !== 'resultado') return;
  const [caixa, janela] = [marca.getBoundingClientRect(), paginas.getBoundingClientRect()];
  if (caixa.top < janela.top || caixa.bottom > janela.bottom)
    paginas.scrollBy({ top: caixa.top - janela.top - janela.height / 3, behavior: semMovimento.matches ? 'auto' : 'smooth' });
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

  caminho.tracar(trechos);
  if (deExemplo) caminho.apontarSumidos(Object.values(SUMIDOS_DO_EXEMPLO).flat());
  if (abaAtual === 'lido') cumprimentar(trechos[0]);
  lido.replaceChildren(...itens);
  lido.scrollTop = 0;

  const anda = animar && !semMovimento.matches && trechos.length > 0;
  cena.classList.toggle('lendo', anda);
  if (anda) for (const item of itens) item.classList.add('por-ler');
  const minhaVez = ++animacao;
  await caminho.andar(anda ? Math.min(deExemplo ? 5000 : 2200, 900 + trechos.length * 70) : 0, (trecho) => {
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

function colocar({ leitura, desenhos, invisiveis }: Lido) {
  caminho?.parar();
  const novoCaminho = new Caminho(leitura.paginas);
  leituraAtual = leitura;
  caminho = novoCaminho;
  paginas.replaceChildren(
    ...desenhos.map((desenho, i) => {
      const folha = criar('div', 'pagina', desenho);
      folha.append(novoCaminho.folhas[i]!);
      return folha;
    }),
  );
  const analise = analisar(leitura, invisiveis);
  if (deExemplo) for (const m of analise.mudancas) m.trechos = SUMIDOS_DO_EXEMPLO[m.id] ?? m.trechos;
  return analise;
}

/** Troca a página entre o começo, que é o exemplo, e o resultado. */
function mudarEstado(estado: 'exemplo' | 'resultado') {
  const noComeco = estado === 'exemplo';
  cena.dataset.estado = estado;
  cena.classList.remove('limpo');
  achar('amostra').hidden = !noComeco;
  achar('copiar').hidden = noComeco;
  document.querySelector<HTMLElement>('.modos')!.hidden = noComeco;
  achar('voltar').hidden = noComeco;
  achar('abas').hidden = noComeco;
  botao.textContent = noComeco ? 'Testar meu currículo' : deExemplo ? 'Testar o meu' : 'Testar outro';
}

function abrirResultado(lido: Lido) {
  const analise = colocar(lido);
  const { leitura, totalDePaginas } = lido;
  const texto = textoCorrido(leitura.trechos);
  mudarEstado('resultado');
  cena.classList.toggle('limpo', analise.mudancas.length === 0);
  titulo.textContent = frase(analise.mudancas);
  resumo.textContent = naoEhCurriculo(analise.mudancas)
    ? 'Não achei e-mail, telefone, experiência nem formação. Se for mesmo o seu currículo, veja como arrumar.'
    : analise.mudancas.length > 1
      ? 'Da mais importante para a menos importante, uma por vez.'
      : analise.mudancas.length === 0
        ? 'Não quer dizer perfeito. Falta ver se ele fala do que a vaga pede.'
        : '';
  avisoDePaginas =
    totalDePaginas > leitura.paginas.length ? `Li as ${leitura.paginas.length} primeiras páginas de ${totalDePaginas}.` : '';
  mudancas.abrir(
    analise,
    leitura.trechos.length > 0 && !emPortugues(texto)
      ? 'Este currículo não está em português, então conferi só a leitura, não as frases.'
      : '',
  );
  vaga.abrir(texto);
  abrirAba('mudar');
  titulo.focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: semMovimento.matches ? 'auto' : 'smooth' });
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

function frase(lista: Problema[]) {
  const de = deExemplo ? 'neste currículo' : 'no seu currículo';
  if (naoEhCurriculo(lista)) return 'Isto é mesmo um currículo?';
  if (lista[0]?.id === 'foto' || lista[0]?.id === 'fonte') return 'O robô não leu quase nada';
  if (lista.length === 0) return 'Seu currículo passou no que eu confiro';
  return lista.length === 1 ? `Uma coisa para mudar ${de}` : `${lista.length} coisas para mudar ${de}`;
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
    if (minhaRodada !== rodada) return;
    deExemplo = false;
    abrirResultado(novo);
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
function lerExemplo(): Lido {
  rodada++;
  deExemplo = true;
  cena.classList.remove('abrindo');
  const { largura, altura } = exemplo.paginas[0]!;
  const desenho = new Image(largura, altura);
  desenho.src = `${import.meta.env.BASE_URL}exemplo.webp`;
  desenho.alt = 'Currículo inventado de Marina Duarte, com duas colunas';
  return { leitura: exemplo, desenhos: [desenho], invisiveis: [], totalDePaginas: 1 };
}

function abrirComeco() {
  const analise = colocar(lerExemplo());
  mudarEstado('exemplo');
  titulo.textContent = textoInicial.titulo;
  resumo.textContent = textoInicial.resumo;
  // Uma troca de verdade, já na primeira tela: é isto que a pessoa vem buscar.
  const troca = analise.mudancas.find((m) => m.id === 'fraca')?.troca;
  const verTudo = botaoDe('ligacao', `Ver as ${analise.mudancas.length} mudanças deste exemplo`, () => {
    erro.hidden = true;
    abrirResultado(lerExemplo());
  });
  achar('amostra').replaceChildren(...(troca ? [mostrarTroca(troca, false)] : []), verTudo);
  avisoDePaginas = '';
  abrirAba('lido');
  legenda.textContent = textoInicial.legenda;
  void ler(true);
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
  abrirComeco();
  scrollTo({ top: 0 });
});
achar('abas').addEventListener('keydown', (e) => {
  const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!passo) return;
  const aba = ABAS[(ABAS.indexOf(abaAtual) + passo + ABAS.length) % ABAS.length]!;
  abrirAba(aba);
  achar(`aba-${aba}`).focus();
});
for (const aba of ABAS) achar(`aba-${aba}`).addEventListener('click', () => abrirAba(aba));
for (const radio of document.querySelectorAll('input[name=modo]')) radio.addEventListener('change', () => void ler(true));
lido.addEventListener('pointerleave', () => caminho?.marcar([]));

achar<HTMLButtonElement>('copiar').addEventListener('click', (e) => {
  const texto = emOrdem().map((t) => t.texto);
  void copiar(e.currentTarget as HTMLButtonElement, texto.join('\n'));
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

abrirComeco();
const depoisDeAbrir = () => setTimeout(() => void aquecer().catch(() => undefined), 200);
if (document.readyState === 'complete') depoisDeAbrir();
else addEventListener('load', depoisDeAbrir, { once: true });
