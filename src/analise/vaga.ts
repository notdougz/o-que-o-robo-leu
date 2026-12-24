import { juntarLetras, semAcento } from './frases';
import { aparece, TERMOS, type Lugar } from './termos';

export interface Pedido {
  nome: string;
  /** A linha da vaga em que o pedido aparece. */
  linha: string;
  /** Onde pôr no currículo. */
  lugar: Lugar;
}

export interface Comparacao {
  tem: Pedido[];
  falta: Pedido[];
}

/** Uma vaga inventada, para quem quer ver como funciona antes de colar a sua. */
export const VAGA_DE_EXEMPLO = `Coordenação de Logística, Guarulhos

O que você vai fazer
- Coordenar a equipe do centro de distribuição em três turnos
- Controlar o estoque e o inventário rotativo
- Acompanhar indicadores de entrega
- Negociar frete com transportadoras

O que a vaga pede
- Ensino superior em Logística ou Administração
- Experiência com roteirização de entregas e gestão de frota
- Excel avançado e SAP
- Conhecimento em WMS e Power BI
- Inglês intermediário

Oferecemos vale-refeição, vale-transporte e plano de saúde.`;

/** Parte da vaga que fala da empresa e do salário, não do que ela pede. */
const NAO_E_PEDIDO =
  /^(benef[ií]cios|oferecemos|o que oferecemos|remunera[cç][aã]o|sal[aá]rio|local|hor[aá]rio|jornada|sobre (a|n[oó]s)|quem somos|contrata[cç][aã]o|modelo de|etapas|processo seletivo|como se candidatar)/i;
const E_PEDIDO =
  /^(requisitos|o que (esperamos|buscamos|voc[eê]|precisa)|responsabilidades|atividades|atribui[cç][oõ]es|qualifica[cç][oõ]es|diferenciais|desej[aá]vel|perfil|conhecimentos|compet[eê]ncias|principais|voc[eê] (vai|ser[aá])|descri[cç][aã]o|forma[cç][aã]o|experi[eê]ncia|habilidades|obrigat[oó]rio)/i;
const BENEFICIO =
  /vale[- ](transporte|refei|alimenta)|plano (de sa[uú]de|odonto)|seguro de vida|gympass|wellhub|\bPLR\b|day off|aux[ií]lio (creche|home)|R\$\s?\d/i;

/** "Experiência com roteirização de entregas": o que vem depois é o que a vaga quer. */
const GATILHO =
  /(?:experi[eê]ncia|viv[eê]ncia|conhecimentos?|dom[ií]nio|no[cç][oõ]es|pr[aá]tica|familiaridade|habilidade|curso|certifica[cç][aã]o)(?:\s+(?:pr[eé]via|comprovada|s[oó]lid[oa]s?|avan[cç]ad[oa]s?|b[aá]sic[oa]s?|intermedi[aá]ri[oa]s?|anterior|pr[aá]tica|t[eé]cnic[oa]s?))*\s+(?:com|em|no|na|nos|nas|de|do|da|dos|das|para)\s+(.+)/iu;

const VAZIAS = new Set(
  'a o e as os um uma de do da dos das em no na nos nas com para por ao aos que se ou como mais ser ter outros outras area areas funcao funcoes cargo mercado empresa similar similares afins semelhante semelhantes anos ano minimo menos desejavel diferencial obrigatorio obrigatoria necessario nivel rotina rotinas atividades geral gerais equipe segmento ramo setor uso ferramentas sistemas processos avancado avancada basico basica intermediario intermediaria completo completa vaga trabalho dia'.split(
    ' ',
  ),
);
const SIGLAS_COMUNS = new Set('CLT PJ RH SP RJ MG RS PR SC BA PE CE GO DF ES AM PA MT MS VT VR VA PCD PLR CEP CPF RG CV TI LTDA SA ME BR OK NA EM DE DO DA NO OU AO SE'.split(' ')); // prettier-ignore

/** Corta o fim que varia: "roteirização", "roteirizar" e "roteirizei" ficam iguais. */
export function raiz(palavra: string) {
  const p = semAcento(palavra).replace(/[^a-z0-9+#]/g, '');
  if (p.length < 6) return p.replace(/s$/, '');
  const cortada = p.replace(/(amentos?|imentos?|acao|acoes|icao|icoes|adora?|edora?|idora?|adores|edores|ando|endo|indo|ados?|adas?|idos?|idas?|ares|ar|er|ir|ei|ou|ico|ica|icos|icas|ista|istas|oes|ao|ais|eis|al|as|os|es|a|o|e|s)$/, ''); // prettier-ignore
  return cortada.length >= 4 ? cortada : p.slice(0, 5);
}

const palavras = (texto: string) => texto.split(/[^\p{L}\d+#.-]+/u).filter(Boolean);
const quePesam = (texto: string) => palavras(texto).filter((p) => p.length > 1 && !VAZIAS.has(semAcento(p)));

function linhasQuePedem(vaga: string) {
  let valendo = true;
  return vaga
    .split(/\n+|(?<=\p{Ll}{2}[.;!?])\s+(?=\p{Lu})/u)
    .map((l) => l.replace(/^[\s•●▪·*✓✔➢\-–—]+/, '').trim())
    .filter((linha) => {
      if (NAO_E_PEDIDO.test(linha)) valendo = false;
      else if (E_PEDIDO.test(linha)) valendo = true;
      return linha && valendo && !BENEFICIO.test(linha);
    });
}

/** O que a vaga pede e dá para reconhecer sem adivinhar: nomes conhecidos, siglas e o que vem depois de "experiência com". */
export function acharPedidos(vaga: string): Pedido[] {
  const pedidos: (Pedido & { onde: number })[] = [];
  const linhas = linhasQuePedem(vaga);
  linhas.forEach((linha, n) => {
    const limpa = semAcento(linha);
    const daLinha: (Pedido & { onde: number })[] = [];
    for (const termo of TERMOS) {
      if (!aparece(termo, linha, limpa)) continue;
      const i = Math.min(...termo.formas.map((f) => limpa.indexOf(f)).filter((x) => x >= 0));
      daLinha.push({ nome: termo.nome, linha, lugar: termo.lugar, onde: n * 1000 + i });
    }
    const formas = daLinha.flatMap((p) => [p.nome, ...(TERMOS.find((t) => t.nome === p.nome)?.formas ?? [])]);
    const cobertas = new Set(formas.flatMap((f) => quePesam(f).map(raiz)));

    for (const m of linha.matchAll(/(?<![\p{L}\d])[A-Z][A-Z0-9]{1,5}(?:-\d+)?(?![\p{L}\d])/gu)) {
      if (SIGLAS_COMUNS.has(m[0]) || cobertas.has(raiz(m[0])) || linha === linha.toUpperCase()) continue;
      daLinha.push({ nome: m[0], linha, lugar: 'habilidades', onde: n * 1000 + m.index });
      cobertas.add(raiz(m[0]));
    }

    const gatilho = GATILHO.exec(linha);
    if (gatilho) {
      const inicio = gatilho.index + gatilho[0].length - gatilho[1]!.length;
      for (const pedaco of gatilho[1]!.split(/,|;|:|\/|\(|\)|\.\s|\.$|\s(?:e|ou|e\/ou|para|que|como|será|é)\s/u)) {
        const nome = (GATILHO.exec(pedaco)?.[1] ?? pedaco)
          .trim()
          .replace(/^(?:com|em|no|na|nos|nas|de|do|da|dos|das|a|o|as|os)\s+/i, '');
        const pesam = quePesam(nome);
        if (
          pesam.length === 0 ||
          palavras(nome).length > 4 ||
          /\d|^disponib/i.test(nome) ||
          pesam.some((p) => cobertas.has(raiz(p)))
        )
          continue;
        daLinha.push({
          nome: nome.charAt(0).toUpperCase() + nome.slice(1),
          linha,
          lugar: 'experiencia',
          onde: n * 1000 + inicio + gatilho[1]!.indexOf(pedaco),
        });
        for (const p of pesam) cobertas.add(raiz(p));
      }
    }
    pedidos.push(...daLinha);
  });

  const vistos = new Set<string>();
  return pedidos
    .sort((a, b) => a.onde - b.onde)
    .filter(({ nome }) => {
      const chave = quePesam(nome).map(raiz).join(' ');
      if (vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    })
    .map(({ nome, linha, lugar }) => ({ nome, linha, lugar }));
}

export function comparar(vaga: string, curriculo: string): Comparacao {
  const texto = juntarLetras(curriculo);
  const limpo = semAcento(texto);
  const raizes = new Set(palavras(texto).map(raiz));
  const resultado: Comparacao = { tem: [], falta: [] };
  for (const pedido of acharPedidos(vaga)) {
    const termo = TERMOS.find((t) => t.nome === pedido.nome);
    const achou = (termo && aparece(termo, texto, limpo)) || quePesam(pedido.nome).every((p) => raizes.has(raiz(p)));
    resultado[achou ? 'tem' : 'falta'].push(pedido);
  }
  return resultado;
}
