import type { Analise } from '../analise';
import type { Parte, Problema } from '../leitura/tipos';
import { achar, botao, copiar, criar } from './dom';
import { fraseEmTexto, fraseNova, vazias } from './lacunas';

const OUTRAS_NA_TELA = 5;

const irParaMarca = () => document.querySelector('.marca-texto')?.scrollIntoView({ block: 'center', behavior: 'smooth' });

/** O que sai aparece riscado: a frase toda, ou só a palavra que não diz nada. */
function riscar(texto: string, risca?: string[]) {
  if (!risca) return [criar('del', '', texto)];
  const partes = texto.split(new RegExp(`(${risca.join('|')})`, 'iu'));
  return partes.map((p) => (risca.includes(p.toLowerCase()) ? criar('del', '', p) : p));
}

export function mostrarTroca({ antes, risca, depois }: NonNullable<Problema['troca']>, paraPreencher = true) {
  const caixa = criar('div', 'troca');
  if (antes)
    caixa.append(criar('p', 'rotulo', risca ? 'Tire só isto' : 'Está assim'), criar('p', 'antes', ...riscar(antes, risca)));
  caixa.append(criar('p', 'rotulo', antes && !risca ? 'Escreva assim' : 'Acrescente'), fraseNova(depois, paraPreencher));
  return caixa;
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
function corpoDaMudanca({ detalhe, conserto, troca, outras = [], trechos }: Problema) {
  const corpo: Node[] = [criar('p', '', detalhe)];
  if (conserto) corpo.push(criar('p', 'conserto', conserto));
  if (troca) corpo.push(mostrarTroca(troca));

  const ligacoes = criar('div', 'ligacoes');
  if (troca) ligacoes.append(botaoDeCopiar(troca.depois));
  if (trechos.length > 0) ligacoes.append(botao('ligacao ver-na-folha', 'Ver no currículo', irParaMarca));
  if (ligacoes.childElementCount > 0) corpo.push(ligacoes);
  if (outras.length > 0) {
    const naTela = outras.slice(0, OUTRAS_NA_TELA);
    const titulo = naTela.length === 1 ? 'Ver mais uma como esta' : `Ver mais ${naTela.length} como esta`;
    const trocas = naTela.flatMap((outra) => [mostrarTroca(outra), botaoDeCopiar(outra.depois)]);
    corpo.push(criar('details', 'outras', criar('summary', '', titulo), ...trocas));
  }
  return corpo;
}

function emTexto({ mudancas }: Analise) {
  const linhas = mudancas.flatMap((m, i) => {
    const trocas = [m.troca, ...(m.outras ?? [])].filter((t) => t !== undefined);
    return [
      `${i + 1}. ${m.titulo}`,
      m.detalhe,
      m.conserto,
      ...trocas.flatMap((t) => [t.antes ? `Está assim: ${t.antes}` : '', `Escreva assim: ${fraseEmTexto(t.depois)}`]),
      '\n',
    ].filter(Boolean);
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
    // No celular, do segundo passo em diante a mudança fica com a tela inteira.
    if (porClique) achar('robo').scrollIntoView({ block: matchMedia('(max-width: 44rem)').matches ? 'start' : 'nearest' });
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
