/** Um pedaço de texto como o PDF guarda: o que está escrito e onde. Medidas em pontos, com o zero no alto da página. */
export interface Trecho {
  texto: string;
  pagina: number;
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface Pagina {
  largura: number;
  altura: number;
}

export interface Leitura {
  paginas: Pagina[];
  /** Na ordem em que o arquivo guarda, que é a ordem em que muitos leitores entregam. */
  trechos: Trecho[];
  /** Endereços que só existem como link clicável (mailto:, tel:, https:). */
  links: string[];
}

/** Texto pronto ou um espaço que só a pessoa sabe preencher. */
export type Parte = string | { falta: string };

export interface Problema {
  id: string;
  /** O que aconteceu, em uma frase curta. */
  titulo: string;
  /** O que o robô leu, com as palavras do próprio currículo quando dá. */
  detalhe: string;
  conserto: string;
  /** Problema grave some com informação; o leve só atrapalha em alguns sistemas. */
  grave: boolean;
  trechos: Trecho[];
  /** Quando dá para mostrar pronto: como está no currículo e como pode ficar. */
  troca?: {
    antes?: string;
    /** Só estas palavras saem. Sem isto, a frase inteira é trocada. */
    risca?: string[];
    /** A frase sem o que foi riscado, quando a emenda não fica torta. */
    fica?: string;
    depois: Parte[];
  };
  /** Outras frases com a mesma troca, para não repetir a explicação. */
  outras?: NonNullable<Problema['troca']>[];
  /** O que dizer depois das outras frases. */
  fecho?: string;
}
