import type { Leitura, Trecho } from '../leitura/tipos';

/** Uma frase inteira do currículo, mesmo que na página ela ocupe duas ou três linhas. */
export interface Frase {
  texto: string;
  trechos: Trecho[];
  secao: Secao | undefined;
}

export type Secao = 'resumo' | 'experiencia' | 'formacao' | 'habilidades' | 'cursos' | 'idiomas' | 'contato' | 'outra';

const TITULOS: [Secao, RegExp][] = [
  ['experiencia', /^(minhas? )?(experi[eê]ncias?|hist[oó]rico|trajet[oó]ria|work experience|experience|atua[cç][aã]o)\b/i],
  ['formacao', /^(forma[cç][aã]o|educa[cç][aã]o|escolaridade|gradua[cç][aã]o|education|dados acad[eê]micos)\b/i],
  ['resumo', /^(resumo|perfil|sobre( mim)?|objetivos?|apresenta[cç][aã]o|quem sou( eu)?|summary|about)\b/i],
  [
    'habilidades',
    /^(habilidades|compet[eê]ncias|conhecimentos?|qualifica[cç][oõ]es|ferramentas|tecnologias|aptid[oõ]es|(hard |soft )?skills|inform[aá]tica)\b/i,
  ],
  ['cursos', /^(cursos?|certifica[cç][oõ]es|certificados|forma[cç][aã]o complementar|extracurricular|qualifica[cç][aã]o)\b/i],
  ['idiomas', /^(idiomas?|l[ií]nguas?|languages)\b/i],
  ['contato', /^(contatos?|dados( pessoais)?|informa[cç][oõ]es( pessoais)?)\b/i],
  [
    'outra',
    /^(projetos?|volunt|pr[eê]mios|interesses|hobbies|refer[eê]ncias|atividades|portf[oó]lio|informa[cç][oõ]es adicionais)\b/i,
  ],
];

const LETRAS_SOLTAS = /(?:^|\s)(?:\p{L}\s){3,}\p{L}(?=\s|$)/gu;
const MARCADOR = /^\s*[•●▪■◦‣∙·*➢➤✓✔\-–—\uE000-\uF8FF]+\s*/u;
const SO_MARCADOR = /^\s*[•●▪■◦‣∙·*➢➤✓✔\-–—o\uE000-\uF8FF]\s*$/u;

/** "E X P E R I Ê N C I A" vira "EXPERIÊNCIA", sem mexer em texto comum. */
export const juntarLetras = (texto: string) =>
  texto.replace(LETRAS_SOLTAS, (letras) => letras.replace(/(?<=\p{L})\s(?=\p{L})/gu, ''));

export function qualSecao(texto: string): Secao | undefined {
  const limpo = juntarLetras(texto)
    .replace(/[:.]\s*$/, '')
    .trim();
  if (limpo.length > 42 || limpo.split(/\s+/).length > 5 || /\d/.test(limpo)) return undefined;
  const achada = TITULOS.find(([, busca]) => busca.test(limpo))?.[0];
  if (!achada) return undefined;
  // "Experiência com vendas" é frase. "Experiência" e "EXPERIÊNCIA PROFISSIONAL" são títulos.
  const resto = limpo.split(/\s+/).slice(1).join(' ');
  return /^(com|em|de|na|no|para|como)\b/i.test(resto) && limpo !== limpo.toUpperCase() ? undefined : achada;
}

const base = (t: Trecho) => t.y + t.altura;

/** O título que manda no trecho: o mais perto para cima, primeiro na mesma coluna. */
function secaoDe(trecho: Trecho, titulos: { trecho: Trecho; secao: Secao }[], largura: number): Secao | undefined {
  const antes = titulos.filter(
    ({ trecho: t }) => t.pagina < trecho.pagina || (t.pagina === trecho.pagina && t.y <= trecho.y + trecho.altura * 0.6),
  );
  const perto = (limite: number) =>
    antes
      .filter(({ trecho: t }) => Math.abs(t.x - trecho.x) < largura * limite)
      .sort((a, b) => b.trecho.pagina - a.trecho.pagina || b.trecho.y - a.trecho.y)[0];
  // Data alinhada à direita fica longe do título, mas é dele.
  return (perto(0.13) ?? perto(0.42) ?? perto(1))?.secao;
}

/** Junta as linhas de uma mesma frase, pela posição na página e não pela ordem do arquivo. */
export function acharFrases({ trechos, paginas }: Leitura): Frase[] {
  const titulos = trechos.flatMap((trecho) => {
    const secao = qualSecao(trecho.texto);
    return secao ? [{ trecho, secao }] : [];
  });
  const ehTitulo = new Set(titulos.map((t) => t.trecho));
  const alturas = trechos.map((t) => t.altura).sort((a, b) => a - b);
  const comum = alturas[Math.floor(alturas.length / 2)] ?? 10;

  const linhas = trechos
    .filter((t) => !ehTitulo.has(t) && !SO_MARCADOR.test(t.texto) && t.texto.trim())
    .sort((a, b) => a.pagina - b.pagina || a.y - b.y || a.x - b.x);

  const blocos: { trechos: Trecho[]; comMarcador: boolean }[] = [];
  for (const linha of linhas) {
    const comMarcador = MARCADOR.test(linha.texto) && !/^\s*[-–—]\s*\d/.test(linha.texto);
    const anterior = comMarcador
      ? undefined
      : blocos.findLast(({ trechos: [primeiro, ...resto], comMarcador: marcado }) => {
          const ultimo = resto.at(-1) ?? primeiro!;
          const vao = linha.y - base(ultimo);
          const recuo = linha.x - primeiro!.x;
          return (
            ultimo.pagina === linha.pagina &&
            Math.abs(ultimo.altura - linha.altura) < comum * 0.12 &&
            vao > -comum * 0.5 &&
            vao < comum * 0.95 &&
            (Math.abs(linha.x - ultimo.x) < 3 || (marcado && !resto.length && recuo > 0 && recuo < comum * 2.6)) &&
            continua(ultimo.texto, linha.texto)
          );
        });
    if (anterior) anterior.trechos.push(linha);
    else blocos.push({ trechos: [linha], comMarcador });
  }

  return blocos.flatMap(({ trechos: doBloco }) => {
    const texto = juntarLetras(doBloco.map((t) => t.texto).join(' '))
      .replace(MARCADOR, '')
      .replace(/(\p{L})- (?=\p{Ll})/gu, '$1-')
      .trim();
    if (!texto) return [];
    const largura = paginas[doBloco[0]!.pagina]?.largura ?? 595;
    return [{ texto, trechos: doBloco, secao: secaoDe(doBloco[0]!, titulos, largura) }];
  });
}

/** A linha de baixo continua a de cima se a de cima não fechou, ou se a de baixo começa no meio de uma frase. */
function continua(cima: string, baixo: string) {
  if (/^\p{Ll}/u.test(baixo)) return true;
  if (/[,(]\s*$|\s(e|de|do|da|dos|das|em|no|na|com|para|por|a|o|as|os|ou)\s*$/i.test(cima)) return true;
  return cima.length > 58 && !/[.;:!?]\s*$/.test(cima) && !/^\d{4}|^\S+@/.test(baixo);
}

/** Corta um bloco em frases, sem quebrar "Ltda." nem número com ponto. */
export const separar = (texto: string) =>
  texto
    .split(/(?<=\p{Ll}{2,}[.;!?])\s+(?=[\p{Lu}\d])|;\s+/u)
    .map((f) => f.replace(MARCADOR, '').trim())
    .filter(Boolean);

export const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
