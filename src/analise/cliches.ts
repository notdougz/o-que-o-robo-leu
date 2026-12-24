import type { Parte } from '../leitura/tipos';
import { semAcento, separar } from './frases';

/** O que todo currículo diz e, no lugar, a situação que mostra a mesma coisa. */
export const CLICHES: [RegExp, Parte[]][] = [
  [/pr[oó][- ]?ativ[oa]|proatividade/i, ['Percebi ', { falta: 'qual problema' }, ' e ', { falta: 'o que você fez' }, '.']],
  [/din[aâ]mic[oa]/i, ['Cuidei de ', { falta: 'uma tarefa' }, ' e de ', { falta: 'outra' }, ' no mesmo turno.']],
  [/comunicativ[oa]|boa comunica[cç][aã]o|facilidade (de|em|na|para) (se )?comunica/i, ['Expliquei ', { falta: 'o quê' }, ' para ', { falta: 'quem' }, '.']],
  [/(trabalh[oa]r?|esp[ií]rito|bom relacionamento) (em|de) (equipe|grupo)/i, ['Trabalhei com ', { falta: 'quantas' }, ' pessoas para ', { falta: 'fazer o quê' }, '.']],
  [/foco em resultados?|focad[oa] em resultados?|orientad[oa] a resultados?/i, ['Bati ', { falta: 'qual meta' }, ' em ', { falta: 'quando' }, '.']],
  [/(f[aá]cil|facilidade|r[aá]pid[oa]|vontade) (de |em |para |no )?(aprend|adapta)/i, ['Aprendi ', { falta: 'o quê' }, ' em ', { falta: 'quanto tempo' }, ' e já usei em ', { falta: 'onde' }, '.']],
  [/comprometid[oa]|comprometimento|dedicad[oa]|esfor[cç]ad[oa]|responsabilidade e /i, ['Fiquei ', { falta: 'quantos' }, ' anos em ', { falta: 'qual empresa' }, ' e assumi ', { falta: 'o quê' }, '.']],
  [/organizad[oa](?! por)/i, ['Organizei ', { falta: 'o quê' }, ' e ', { falta: 'o que melhorou' }, '.']],
  [/perfeccionista|detalhista/i, ['Revisei ', { falta: 'o quê' }, ' e reduzi os erros de ', { falta: 'quanto' }, ' para ', { falta: 'quanto' }, '.']],
  [/motivad[oa]|apaixonad[oa] por/i, ['Estudei ', { falta: 'o quê' }, ' por conta própria, por ', { falta: 'quanto tempo' }, '.']],
]; // prettier-ignore

/** O clichê como a pessoa escreveu, com a palavra inteira no fim. */
export const palavraInteira = (busca: RegExp, texto: string) =>
  new RegExp(`${busca.source}\\p{L}*`, 'iu').exec(texto)![0].trim().toLowerCase();

/** Palavras que só servem de apoio ao clichê. Sozinhas, não dizem nada. */
const DE_APOIO = new Set(
  (
    'sou uma um pessoa profissional muito muita bem bastante com e de do da em no na nos nas para por a o as os ser tenho possuo alto alta grande bom boa ' +
    'otimo otima facilidade capacidade espirito me considero sempre extremamente totalmente pessoas equipe grupo trabalho trabalhar novas novos coisas ' +
    'comunicar comunicacao relacionamento interpessoal lidar foco resultados responsavel responsabilidade pontual pontualidade adaptar aprender se'
  ).split(' '),
);
const temAssunto = (texto: string) => (semAcento(texto).match(/[a-z]+/g) ?? []).some((p) => !DE_APOIO.has(p));

/**
 * A frase sem os clichês. Vazia quando não sobra nada que valha a linha.
 * Sem resposta quando a emenda ficaria torta: aí quem ajusta é a pessoa.
 */
export function tirarCliches(frase: string, palavras: string[]): string | undefined {
  const pedacos = frase.replace(/[\s.;]+$/, '').split(/(, | e )/);
  const ficam: { texto: string; liga: string }[] = [];
  let saiu: string | undefined;
  for (let i = 0; i < pedacos.length; i += 2) {
    const pedaco = pedacos[i]!;
    const cliche = palavras.find((p) => pedaco.toLowerCase().includes(p));
    if (!cliche && temAssunto(pedaco)) {
      // "com facilidade de aprender e lidar com máquinas": sem o começo, o resto fica solto.
      if (saiu && /(^|\s)(com|de|em|para)\s/i.test(saiu) && !/^com\s/i.test(pedaco)) return undefined;
      ficam.push({ texto: pedaco, liga: saiu ? ', ' : (pedacos[i - 1] ?? '') });
      saiu = undefined;
      continue;
    }
    const onde = cliche ? pedaco.toLowerCase().indexOf(cliche) : 0;
    const resto = cliche ? `${pedaco.slice(0, onde)}${pedaco.slice(onde + cliche.length)}`.trim() : '';
    if (temAssunto(resto)) {
      // "Técnica de enfermagem dedicada" perde só o adjetivo do fim.
      if (cliche!.includes(' ') || onde + cliche!.length < pedaco.trimEnd().length) return undefined;
      ficam.push({ texto: resto, liga: pedacos[i - 1] ?? '' });
      saiu = undefined;
    } else saiu = pedaco;
  }
  if (ficam.length === 0) return '';
  const texto = ficam.map(({ texto, liga }, i) => (i === 0 ? '' : liga) + texto).join('');
  return `${texto.charAt(0).toLocaleUpperCase('pt-BR')}${texto.slice(1)}.`;
}

/** A frase em que a palavra está, sem trazer o parágrafo inteiro. */
export function aoRedor(texto: string, palavra: string) {
  const frase = separar(texto).find((f) => f.toLowerCase().includes(palavra)) ?? texto;
  if (frase.length <= 170) return { frase, inteira: true };
  const onde = frase.toLowerCase().indexOf(palavra);
  const inicio = onde > 80 ? frase.indexOf(' ', onde - 60) + 1 : 0;
  const fim = frase.length > inicio + 160 ? frase.lastIndexOf(' ', inicio + 160) : frase.length;
  return {
    frase: `${inicio ? '…' : ''}${frase.slice(inicio, fim).replace(/[\s,;.]+$/, '')}${fim < frase.length ? '…' : ''}`,
    inteira: false,
  };
}
