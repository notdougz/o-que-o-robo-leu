import { linhaPorLinha, linhasDaPagina } from './juntar';
import type { Leitura, Problema, Trecho } from './tipos';

const EMAIL = /[\w.+-]+\s?@\s?[\w-]+(\.[\w-]+)+/;
/** Celular ou fixo do Brasil, com ou sem +55, com ou sem DDD entre parênteses. */
const TELEFONE = /(\+?55[\s.-]?)?\(?\b[1-9]\d\)?[\s.-]?9?[\s.-]?\d{4}[\s.-]?\d{4}\b/;
/** Letras com espaço no meio: "E X P E R I Ê N C I A". */
const SOLETRADO = /(?:^|\s)(?:\p{L}\s){3,}\p{L}(?=\s|$)/u;
/** Área particular do Unicode (onde moram os ícones), caractere de troca e controles. */
/** As bolinhas de lista do Word moram na mesma área, e nenhum leitor se atrapalha com elas. */
const BOLINHAS = /[\uF0A7\uF0A8\uF0B7\uF0D8\uF0FC\uF076]/g;
const SIMBOLO_PERDIDO = /[\uE000-\uF8FF\uFFFD\u0000-\u0008\u000E-\u001F]|[\u{F0000}-\u{10FFFD}]/u;

const SECOES = [
  { nome: 'Experiência', busca: /experi[eê]ncia|hist[oó]rico profissional|trajet[oó]ria|experience/i },
  { nome: 'Formação', busca: /forma[cç][aã]o|educa[cç][aã]o|escolaridade|gradua[cç][aã]o|education/i },
];

const curto = (texto: string, limite = 46) => (texto.length > limite ? `${texto.slice(0, limite).trimEnd()}…` : texto);

/** "E X P E R I Ê N C I A" vira "EXPERIÊNCIA", sem mexer em texto comum. */
const juntarLetras = (texto: string) =>
  texto.replace(new RegExp(SOLETRADO.source, 'gu'), (letras) => letras.replace(/(?<=\p{L})\s(?=\p{L})/gu, ''));

export const textoCorrido = (trechos: Trecho[]) => trechos.map((t) => t.texto).join('\n');

/** "Curriculum vitae" em letra grande não é o nome de ninguém. */
export const EH_TITULO = /^\s*curr[ií]cul(o|um)( vitae| profissional)?\s*$/i;

/** O nome costuma ser a maior letra da primeira página. */
export function acharNome(trechos: Trecho[]): Trecho | undefined {
  const daPrimeira = trechos.filter((t) => t.pagina === 0 && /\p{L}{2,}/u.test(t.texto) && !EH_TITULO.test(t.texto));
  if (daPrimeira.length < 4) return undefined;
  const maior = daPrimeira.reduce((a, b) => (b.altura > a.altura ? b : a));
  const alturas = daPrimeira.map((t) => t.altura).sort((a, b) => a - b);
  const comum = alturas[Math.floor(alturas.length / 2)] ?? maior.altura;
  return maior.altura > comum * 1.35 ? maior : undefined;
}

function semTexto({ trechos, paginas }: Leitura): Problema | undefined {
  const letras = textoCorrido(trechos).replace(/\s/g, '').length;
  if (letras >= 40 * Math.max(1, paginas.length)) return undefined;
  return {
    id: 'foto',
    titulo: 'Seu currículo é uma foto',
    detalhe:
      letras === 0 ? 'O robô abriu o arquivo e não achou nenhuma letra.' : `O robô abriu o arquivo e achou só ${letras} letras.`,
    conserto:
      'Isso acontece quando o PDF nasce de um scanner, de um print ou de um arquivo achatado. Exporte de novo pelo Word, Google Docs ou Canva, na opção PDF com texto.',
    grave: true,
    trechos: [],
  };
}

function fonteQuebrada({ trechos }: Leitura): Problema | undefined {
  const ruins = trechos.filter((t) => {
    const semEspaco = t.texto.replace(/\s/g, '');
    const perdidos = [...semEspaco].filter((c) => SIMBOLO_PERDIDO.test(c)).length;
    return semEspaco.length > 3 && perdidos / semEspaco.length > 0.4;
  });
  if (ruins.length < 3) return undefined;
  return {
    id: 'fonte',
    titulo: 'A letra que você usou vira código',
    detalhe: `Na tela aparece normal, mas ${ruins.length} trechos chegam ao robô como símbolos sem sentido.`,
    conserto: 'Troque a fonte por uma comum (Arial, Calibri, Roboto) e exporte o PDF de novo.',
    grave: true,
    trechos: ruins,
  };
}

function icones({ trechos }: Leitura): Problema | undefined {
  const comIcone = trechos.filter((t) => SIMBOLO_PERDIDO.test(t.texto.replace(BOLINHAS, '')));
  if (comIcone.length === 0) return undefined;
  return {
    id: 'icones',
    titulo: comIcone.length === 1 ? 'Um ícone virou lixo' : `${comIcone.length} ícones viraram lixo`,
    detalhe: 'O desenho de telefone ou de envelope chega como um símbolo que não existe.',
    conserto: 'Troque o ícone pela palavra: "Telefone:", "E-mail:", "LinkedIn:".',
    grave: false,
    trechos: comIcone,
  };
}

function soletrados({ trechos }: Leitura): Problema | undefined {
  const separados = trechos.filter((t) => SOLETRADO.test(t.texto));
  const primeiro = separados[0];
  if (!primeiro) return undefined;
  return {
    id: 'soletrado',
    titulo:
      separados.length === 1 ? 'Um título foi lido letra por letra' : `${separados.length} títulos foram lidos letra por letra`,
    detalhe: 'O espaço entre as letras foi parar no texto. Quem busca a palavra inteira não acha.',
    conserto: 'Tire o espaçamento entre letras dos títulos. No Canva, zere o "Espaçamento entre letras".',
    grave: true,
    trechos: separados,
    troca: { antes: curto(primeiro.texto), depois: [curto(juntarLetras(primeiro.texto))] },
  };
}

function contato({ trechos, links }: Leitura): Problema[] {
  const texto = textoCorrido(trechos);
  const achados: Problema[] = [];
  if (!EMAIL.test(texto)) {
    const soLink = links.some((l) => l.startsWith('mailto:'));
    achados.push({
      id: 'email',
      titulo: 'Seu e-mail sumiu',
      detalhe: soLink
        ? 'Ele só existe como link clicável. No texto que o robô lê, não aparece.'
        : 'Não há nenhum e-mail no texto que o robô leu.',
      conserto: 'Se você vê o e-mail no PDF, ele está como imagem ou desenho. Escreva como texto comum.',
      grave: true,
      trechos: [],
      troca: { depois: [{ falta: 'seu e-mail' }] },
    });
  }
  if (!TELEFONE.test(texto)) {
    achados.push({
      id: 'telefone',
      titulo: 'Seu telefone sumiu',
      detalhe: 'Não há nenhum número com DDD no texto que o robô leu.',
      conserto: 'Se você vê o telefone no PDF, ele está como imagem ou desenho. Escreva como texto comum, com DDD.',
      grave: true,
      trechos: [],
      troca: { depois: [{ falta: 'seu telefone, com DDD' }] },
    });
  }
  return achados;
}

/** Quantas vezes a leitura volta para cima na página. Duas colunas bem guardadas voltam uma vez só. */
export function saltosParaCima({ trechos, paginas }: Leitura): number {
  let saltos = 0;
  for (let i = 1; i < trechos.length; i++) {
    const antes = trechos[i - 1]!;
    const agora = trechos[i]!;
    const altura = paginas[agora.pagina]?.altura ?? 842;
    if (antes.pagina === agora.pagina && antes.y - agora.y > altura * 0.08) saltos++;
  }
  return saltos;
}

function ordem(leitura: Leitura): Problema | undefined {
  const { trechos, paginas } = leitura;
  const saltos = saltosParaCima(leitura);
  if (saltos <= paginas.length * 2) return undefined;
  return {
    id: 'ordem',
    titulo: 'A ordem está embaralhada',
    detalhe: `A leitura volta para o alto da página ${saltos} vezes. Um cargo pode acabar colado na data de outro.`,
    conserto:
      'O arquivo guarda os blocos na ordem em que você criou, não na ordem da página. Use um modelo de uma coluna só ou refaça em um editor de texto.',
    grave: true,
    trechos: trechos.filter((t, i) => {
      const antes = trechos[i - 1];
      const altura = paginas[t.pagina]?.altura ?? 842;
      return antes?.pagina === t.pagina && antes.y - t.y > altura * 0.08;
    }),
  };
}

function nomeAtrasado({ trechos }: Leitura): Problema | undefined {
  const nome = acharNome(trechos);
  const primeiro = trechos[0];
  if (!nome || !primeiro) return undefined;
  const posicao = trechos.indexOf(nome);
  if (posicao < 4) return undefined;
  return {
    id: 'nome',
    titulo: 'Seu nome não vem primeiro no arquivo',
    detalhe:
      `Antes de "${curto(nome.texto, 30)}" há ${posicao} trechos. O primeiro é "${curto(primeiro.texto, 34)}".` +
      (linhaPorLinha(trechos).indexOf(nome) < 4 ? ' O robô que lê linha por linha acerta, mas nem todo sistema lê assim.' : ''),
    conserto: 'Deixe o nome no alto, sozinho na primeira linha, fora de caixa lateral.',
    grave: true,
    trechos: [primeiro, nome],
  };
}

const FRASE = /\p{L}{2,}\s+\S*\p{L}{2,}/u;
const CONTATO = /@|https?:|www\.|\.com|linkedin|github|\d{4}[\s.-]?\d{4}/i;

function colunas({ trechos, paginas }: Leitura): Problema | undefined {
  // Só conta a linha em que há frase dos dois lados. Data à direita e contatos lado a lado são normais.
  const cruzadas = linhasDaPagina(trechos).filter((linha) =>
    linha.some((t, i) => {
      const seguinte = linha[i + 1];
      const largura = paginas[t.pagina]?.largura ?? 595;
      if (!seguinte || seguinte.x - (t.x + t.largura) < largura * 0.025) return false;
      return [t, seguinte].every((lado) => FRASE.test(lado.texto) && !CONTATO.test(lado.texto));
    }),
  );
  if (cruzadas.length < 4) return undefined;
  const frases = cruzadas.map((linha) => linha.map((t) => t.texto).join(' '));
  const exemplo = frases.find((f) => f.length > 30 && f.length <= 72) ?? frases[0]!;
  return {
    id: 'colunas',
    titulo: 'Alguns sistemas vão misturar suas colunas',
    detalhe: `Quem lê a página de lado a lado junta tudo na mesma frase: "${curto(exemplo, 72)}".`,
    conserto: 'Para mandar por sistema, use uma versão de uma coluna. A bonita fica para mandar direto a uma pessoa.',
    grave: false,
    trechos: cruzadas.flat(),
  };
}

function secoes({ trechos }: Leitura): Problema | undefined {
  // Título soletrado já tem aviso próprio: aqui só entra o que não existe de jeito nenhum.
  const texto = trechos.map((t) => juntarLetras(t.texto)).join('\n');
  const faltando = SECOES.filter((s) => !s.busca.test(texto)).map((s) => s.nome);
  if (faltando.length === 0) return undefined;
  return {
    id: 'secoes',
    titulo: `Ele não achou a seção ${faltando.join(' nem ')}`,
    detalhe: 'O sistema separa o currículo pelos títulos. Sem o título que ele espera, o conteúdo fica solto.',
    conserto: `Use o nome mais comum como título: ${faltando.map((f) => `"${f}"`).join(' e ')}.${
      faltando.includes('Experiência') ? ' Ainda não trabalhou? Crie a seção "Cursos e projetos" e conte ali.' : ''
    }`,
    grave: false,
    trechos: [],
  };
}

/** `invisiveis` vem de fora porque depende da página desenhada, e não só do texto. */
export function acharProblemas(leitura: Leitura, invisiveis: Trecho[] = []): Problema[] {
  const foto = semTexto(leitura);
  if (foto) return [foto];
  const quebrada = fonteQuebrada(leitura);
  if (quebrada) return [quebrada];

  const escondido: Problema | undefined = invisiveis.length
    ? {
        id: 'escondido',
        titulo: 'Tem texto escondido na página',
        detalhe: `Você não vê, mas o robô lê: "${curto(invisiveis.map((t) => t.texto).join(' '), 60)}". O recrutador também recebe esse texto.`,
        conserto: 'Se foi de propósito, tire: quem abre o texto percebe na hora. Se não foi, apague a caixa perdida.',
        grave: true,
        trechos: invisiveis,
      }
    : undefined;

  const problemas = [
    ...contato(leitura),
    nomeAtrasado(leitura),
    ordem(leitura),
    soletrados(leitura),
    escondido,
    secoes(leitura),
    icones(leitura),
    colunas(leitura),
  ].filter((p) => p !== undefined);

  return problemas.sort((a, b) => Number(b.grave) - Number(a.grave));
}

export const contatosLidos = (trechos: Trecho[]) => {
  const texto = textoCorrido(trechos);
  return {
    email: texto.match(EMAIL)?.[0].replace(/\s/g, ''),
    telefone: texto.match(TELEFONE)?.[0].trim(),
  };
};
