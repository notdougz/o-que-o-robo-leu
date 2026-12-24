import { comparar, VAGA_DE_EXEMPLO, type Pedido } from '../analise/vaga';
import type { Lugar } from '../analise/termos';
import type { Parte } from '../leitura/tipos';
import { achar, botao, continuarDe, copiar, criar, irParaRobo } from './dom';
import { fraseEmTexto, fraseNova, vazias } from './lacunas';

const emLista = (itens: string[]) => (itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : (itens[0] ?? ''));

const emMinuscula = (nome: string) => (/^\p{Lu}\p{Ll}/u.test(nome) ? nome.charAt(0).toLowerCase() + nome.slice(1) : nome);

/** Cada coisa no seu lugar. O que é jeito de trabalhar só convence contado dentro de um trabalho. */
const LUGARES: [Lugar, (nomes: string[]) => Parte[][]][] = [
  ['habilidades', (nomes) => [[`Habilidades: ${nomes.join(', ')}.`]]],
  ['formacao', (nomes) => [[`Formação: ${nomes.join(', ')}, `, { falta: 'curso, escola e ano' }, '.']]],
  ['idiomas', (nomes) => nomes.map((nome) => [`Idiomas: ${nome}, `, { falta: 'nível' }, '.'])],
  [
    'experiencia',
    (nomes) =>
      nomes.map((nome) => [
        `Trabalhei com ${emMinuscula(nome)} em `,
        { falta: 'qual empresa' },
        ': ',
        { falta: 'o que você fez' },
        '.',
      ]),
  ],
  [
    'setor',
    (nomes) =>
      nomes.map((nome) => [
        `Trabalhei em ${emMinuscula(nome)}, em `,
        { falta: 'qual lugar' },
        ': ',
        { falta: 'o que você fez' },
        '.',
      ]),
  ],
];

/** O texto da vaga de um lado, o currículo do outro. Compara palavra com palavra, tudo na página. */
export class Vaga {
  private fala = 'O que a vaga pede?';
  private curriculo = '';
  private readonly texto = achar<HTMLTextAreaElement>('texto-da-vaga');
  private readonly pedido = achar('pedir-vaga');
  private readonly resposta = achar('resposta-da-vaga');
  private readonly aviso = achar('aviso-da-vaga');

  constructor(private readonly falar: (fala: string) => void) {
    achar('comparar').addEventListener('click', () => this.comparar(true));
    achar('vaga-de-exemplo').addEventListener('click', () => {
      this.texto.value = VAGA_DE_EXEMPLO;
      this.comparar(true);
    });
  }

  abrir(curriculo: string) {
    this.curriculo = curriculo;
    if (!this.resposta.hidden) this.comparar(false);
  }

  retomar() {
    this.falar(this.fala);
  }

  private trocarDeVaga() {
    this.resposta.hidden = true;
    this.pedido.hidden = false;
    this.fala = 'O que a vaga pede?';
    this.retomar();
    this.texto.focus();
  }

  private comparar(porClique: boolean) {
    const { tem, falta, abaixo } = comparar(this.texto.value, this.curriculo);
    const total = tem.length + falta.length + abaixo.length;
    this.aviso.hidden = total > 0;
    this.aviso.textContent = this.texto.value.trim()
      ? 'Não achei requisitos neste texto. Cole a parte da vaga que lista o que ela pede.'
      : 'Cole o texto da vaga primeiro.';
    if (total === 0) return;

    this.fala =
      falta.length === 0
        ? abaixo.length > 0
          ? `A vaga pede ${emMinuscula(abaixo[0]!.nome)} ${abaixo[0]!.pede}`
          : 'Seu currículo fala de tudo que eu achei na vaga'
        : falta.length === 1
          ? `A vaga pede ${falta[0]!.nome}, e seu currículo não diz`
          : `A vaga pede ${falta.length} coisas que seu currículo não diz`;
    this.pedido.hidden = true;
    this.resposta.hidden = false;
    this.resposta.replaceChildren(
      ...(falta.length > 0 ? this.oQueFalta(falta) : []),
      ...abaixo.map(({ nome, pede, diz }) =>
        criar('p', 'conserto', `${nome}: a vaga pede ${pede}, e o seu currículo diz ${diz}. Se você já passou disso, atualize.`),
      ),
      ...(tem.length > 0
        ? [criar('p', 'ja-tem', criar('strong', '', 'Você já tem: '), `${emLista(tem.map((p) => p.nome))}.`)]
        : []),
      criar('p', 'miudo', 'Comparo palavras. Cada empresa usa um sistema, então isto não prevê o resultado.'),
      botao('ligacao', 'Comparar com outra vaga', () => this.trocarDeVaga()),
    );
    this.retomar();
    if (!porClique) return;
    continuarDe(this.resposta);
    irParaRobo();
  }

  private oQueFalta(falta: Pedido[]) {
    const marcados = new Set<Pedido>();
    const pronto = criar('div', 'troca pronto');
    pronto.hidden = true;

    const mostrarPronto = () => {
      const escolhidos = falta.filter((p) => marcados.has(p));
      const linhas = LUGARES.flatMap(([lugar, montar]) => {
        const nomes = escolhidos.filter((p) => p.lugar === lugar).map((p) => p.nome);
        return nomes.length > 0 ? montar(nomes) : [];
      });
      pronto.hidden = linhas.length === 0;
      const quem: HTMLButtonElement = botao(
        'ligacao',
        'Copiar',
        () => void copiar(quem, linhas.map(fraseEmTexto).join('\n'), linhas.flatMap(vazias).length),
      );
      pronto.replaceChildren(criar('p', 'rotulo', 'Acrescente no currículo'), ...linhas.map((l) => fraseNova(l)), quem);
    };

    const itens = falta.map((pedido) => {
      const caixa = criar('input');
      caixa.type = 'checkbox';
      caixa.addEventListener('change', () => {
        if (caixa.checked) marcados.add(pedido);
        else marcados.delete(pedido);
        mostrarPronto();
      });
      return criar('li', '', criar('label', '', caixa, criar('span', '', pedido.nome)));
    });
    return [
      criar('p', '', 'Marque o que você tem de verdade. Vão perguntar na entrevista.'),
      criar('ul', 'pedidos', ...itens),
      pronto,
    ];
  }
}
