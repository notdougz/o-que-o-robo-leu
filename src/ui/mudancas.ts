import type { Analise } from '../analise';
import type { Parte, Problema } from '../leitura/tipos';
import { achar, botao, continuarDe, copiar, criar, irParaRobo } from './dom';
import { fraseEmTexto, fraseNova, vazias } from './lacunas';

const irParaMarca = () => document.querySelector('.marca-texto')?.scrollIntoView({ block: 'center', behavior: 'smooth' });

/** O que sai aparece riscado: a frase toda, ou só as palavras que não dizem nada. */
function riscar(texto: string, risca?: string[]) {
  if (!risca) return [criar('del', '', texto)];
  const partes = texto.split(new RegExp(`(${risca.join('|')})`, 'giu'));
  return partes.map((p) => (risca.includes(p.toLowerCase()) ? criar('del', '', p) : p));
}

type Troca = NonNullable<Problema['troca']>;

/** O nome de cada parte da troca, igual na tela e no texto copiado. */
function rotulos({ antes, risca, fica }: Troca) {
  if (!antes) return { antes: '', depois: 'Acrescente' };
  if (!risca) return { antes: 'Está assim', depois: 'Escreva assim' };
  if (risca.includes(antes)) return { antes: 'Tire', depois: 'Acrescente' };
  return { antes: fica ? 'Está assim' : 'Tire o que está riscado e ajuste a frase', depois: 'E acrescente' };
}

export function mostrarTroca(troca: Troca, paraPreencher = true) {
  const { antes, risca, fica, depois } = troca;
  const nomes = rotulos(troca);
  const caixa = criar('div', 'troca');
  if (antes) caixa.append(criar('p', 'rotulo', nomes.antes), criar('p', 'antes', ...riscar(antes, risca)));
  if (fica) caixa.append(criar('p', 'rotulo', 'Fica assim'), criar('p', 'nova', fica));
  caixa.append(criar('p', 'rotulo', nomes.depois), fraseNova(depois, paraPreencher));
  return caixa;
}

function trocaEmTexto(troca: Troca) {
  const { antes, risca, fica, depois } = troca;
  const nomes = rotulos(troca);
  const tirar = risca && !fica ? `Tire: ${risca.join(', ')}` : '';
  return [
    tirar || (antes && `${nomes.antes}: ${antes}`),
    fica && `Fica assim: ${fica}`,
    `${nomes.depois}: ${fraseEmTexto(depois)}`,
  ];
}

function botaoDeCopiar(depois: Parte[]) {
  const quem: HTMLButtonElement = botao(
    'ligacao',
    'Copiar frase',
    () => void copiar(quem, fraseEmTexto(depois), vazias(depois).length),
  );
  return quem;
}

/** Uma mudança: por que, como arrumar e, quando dá, a frase pronta. */
function corpoDaMudanca({ detalhe, conserto, troca, outras = [], fecho, trechos }: Problema) {
  const corpo: Node[] = [criar('p', '', detalhe)];
  if (conserto) corpo.push(criar('p', 'conserto', conserto));
  if (troca) corpo.push(mostrarTroca(troca));

  const ligacoes = criar('div', 'ligacoes');
  if (troca) ligacoes.append(botaoDeCopiar(troca.depois));
  if (trechos.length > 0) ligacoes.append(botao('ligacao ver-na-folha', 'Ver no currículo', irParaMarca));
  if (ligacoes.childElementCount > 0) corpo.push(ligacoes);
  if (outras.length > 0) {
    const titulo = outras.length === 1 ? 'Ver mais uma como esta' : `Ver mais ${outras.length} como esta`;
    const trocas = outras.flatMap((outra) => [mostrarTroca(outra), botaoDeCopiar(outra.depois)]);
    corpo.push(criar('details', 'outras', criar('summary', '', titulo), ...trocas, ...(fecho ? [criar('p', '', fecho)] : [])));
  }
  return corpo;
}

function emTexto({ mudancas }: Analise) {
  const linhas = mudancas.flatMap((m, i) => {
    const trocas = [m.troca, ...(m.outras ?? [])].filter((t) => t !== undefined);
    return [`${i + 1}. ${m.titulo}`, m.detalhe, m.conserto, ...trocas.flatMap(trocaEmTexto), '\n'].filter(Boolean);
  });
  return ['O que mudar no currículo\n', ...linhas].join('\n').replace(/\n{3,}/g, '\n\n').trim(); // prettier-ignore
}

interface Avisos {
  /** O robô fala o título, e o currículo mostra onde está. */
  aoMostrar(fala: string, mudanca: Problema | undefined): void;
  irParaVaga(): void;
}

/** As mudanças, uma por vez, da que mais pesa para a que menos pesa. O último passo é o que já está bom. */
export class Mudancas {
  private analise: Analise = { mudancas: [], acertos: [] };
  private nota = '';
  private passo = 0;
  private readonly corpo = achar('mudanca');
  private readonly conta = achar('conta');
  private readonly anterior = achar<HTMLButtonElement>('anterior');
  private readonly proxima = achar<HTMLButtonElement>('proxima');

  constructor(private readonly avisos: Avisos) {
    this.anterior.addEventListener('click', () => this.ir(this.passo - 1, true));
    this.proxima.addEventListener('click', () => this.ir(this.passo + 1, true));
  }

  abrir(analise: Analise, nota: string) {
    this.analise = analise;
    this.nota = nota;
    this.ir(0, false);
  }

  /** Repete a fala e a marca do passo de agora, ao voltar para esta aba. */
  retomar() {
    this.avisos.aoMostrar(...this.fala());
  }

  private fala(): [string, Problema | undefined] {
    const { mudancas, acertos } = this.analise;
    const mudanca = mudancas[this.passo];
    if (mudanca) return [mudanca.titulo, mudanca];
    return [acertos.length > 0 ? 'Isto aqui já está bom' : 'Era isso', undefined];
  }

  private ir(passo: number, porClique: boolean) {
    const { mudancas } = this.analise;
    this.passo = Math.max(0, Math.min(mudancas.length, passo));
    const mudanca = mudancas[this.passo];
    this.corpo.replaceChildren(...(mudanca ? corpoDaMudanca(mudanca) : this.fim()));
    this.corpo.classList.toggle('troca-de-passo', porClique);
    this.conta.textContent = mudanca ? `${this.passo + 1} de ${mudancas.length}` : '';
    this.anterior.hidden = this.passo === 0;
    this.proxima.hidden = !mudanca;
    this.proxima.textContent = this.passo + 1 < mudancas.length ? 'Próxima mudança' : 'Ver o que já está bom';
    this.retomar();
    if (!porClique) return;
    if (!mudanca) continuarDe(this.corpo);
    else if (this.passo === 0) this.proxima.focus({ preventScroll: true });
    irParaRobo();
  }

  private fim() {
    const { mudancas, acertos } = this.analise;
    const corpo: Node[] = [criar('ul', 'acertos', ...acertos.map((a) => criar('li', '', a)))];
    if (this.nota) corpo.push(criar('p', '', this.nota));
    const acoes = criar(
      'div',
      'acoes',
      botao('botao', 'Comparar com uma vaga', () => this.avisos.irParaVaga()),
    );
    if (mudancas.length > 0) {
      const quem: HTMLButtonElement = botao(
        'ligacao',
        'Copiar todas as mudanças',
        () => void copiar(quem, emTexto(this.analise)),
      );
      acoes.append(quem);
    }
    corpo.push(acoes);
    return corpo;
  }
}
