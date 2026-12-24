import { acharNome, contatosLidos, EH_TITULO, textoCorrido } from '../leitura/problemas';
import type { Leitura, Parte, Problema, Trecho } from '../leitura/tipos';
import { acharPeriodos, type Periodo } from './datas';
import { acharFrases, qualSecao, semAcento, separar, type Frase } from './frases';
import { acharErros } from './ortografia';
import { completar, reescrever, temNumero } from './reescrever';
import { ferramentasNo } from './termos';
import { ehPassado } from './verbos';

/** Corta entre palavras, nunca no meio de uma. */
const curto = (texto: string, limite: number) =>
  texto.length > limite ? `${texto.slice(0, texto.lastIndexOf(' ', limite)).replace(/[\s,;.]+$/, '')}…` : texto;
const emLista = (itens: string[]) => (itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : (itens[0] ?? ''));
const palavrasDe = (texto: string) => texto.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p));

interface Feito {
  texto: string;
  trechos: Trecho[];
  /** Está embaixo de uma data que ainda não terminou. */
  atual: boolean;
}

/** O que as regras precisam saber do currículo, achado uma vez só. */
interface Curriculo {
  leitura: Leitura;
  texto: string;
  frases: Frase[];
  /** O que a pessoa conta que fez, uma frase por vez, sem cargo, empresa nem data. */
  feitos: Feito[];
}

const NOME_DE_CARGO = /^(assistente|auxiliar(?! (no|na|nos|nas|em|a|o|os|as|ao|à|aos)\s)|analista|atendente|coordenador|gerente|supervisor|vendedor|operador|t[eé]cnic|estagi[aá]ri|desenvolvedor|consultor|diretor|l[ií]der|recepcionista|motorista|professor|enfermeir|jovem|menor|encarregad|ajudante|caixa\b|cargo\b|empresa\b|fun[cç][aã]o:)/i; // prettier-ignore

/** Cargo e nome de empresa vêm com quase toda palavra em maiúscula: "Mercado Bom Dia". */
function pareceNome(texto: string) {
  const grandes = palavrasDe(texto).filter((p) => p.length > 3);
  return !/[.;]$/.test(texto) && grandes.length > 1 && grandes.every((p) => /^\p{Lu}/u.test(p));
}

function conhecer(leitura: Leitura): Curriculo {
  const frases = acharFrases(leitura);
  const temExperiencia = frases.some((f) => f.secao === 'experiencia');
  const alturas = leitura.trechos.map((t) => t.altura).sort((a, b) => a - b);
  const comum = alturas[Math.floor(alturas.length / 2)] ?? 10;
  const periodos = acharPeriodos(leitura.trechos);
  const feitos = frases
    .filter((f) => (temExperiencia ? f.secao === 'experiencia' : f.secao === undefined || f.secao === 'outra'))
    .filter((f) => f.trechos[0]!.altura < comum * 1.16)
    .flatMap((f) => separar(f.texto).map((texto) => ({ texto, trechos: f.trechos, atual: ehDeAgora(f.trechos[0]!, periodos) })))
    .filter(({ texto }) => {
      const quantas = palavrasDe(texto).length;
      return quantas >= 2 && !NOME_DE_CARGO.test(texto) && !pareceNome(texto) && !(quantas < 7 && acharPeriodos([{ ...VAZIO, texto }]).length);
    }); // prettier-ignore
  return { leitura, texto: textoCorrido(leitura.trechos), frases, feitos };
}

/** A data que manda na frase é a primeira para cima, na mesma página ou na de antes. */
function ehDeAgora(frase: Trecho, periodos: Periodo[]) {
  const altura = (t: Trecho) => t.pagina * 10_000 + t.y;
  const acima = periodos.filter((p) => altura(p.trecho) <= altura(frase) + 2).sort((a, b) => altura(b.trecho) - altura(a.trecho));
  return acima[0]?.fim === Infinity;
}

const VAZIO: Trecho = { texto: '', pagina: 0, x: 0, y: 0, largura: 0, altura: 0 };

/** Os conselhos são para currículo em português. Em outra língua, só a leitura é conferida. */
export function emPortugues(texto: string) {
  const conta = (busca: RegExp) => texto.match(busca)?.length ?? 0;
  return conta(/(?<!\p{L})(de|da|do|em|para|com|e)(?!\p{L})/giu) >= conta(/(?<!\p{L})(the|and|of|with|for|in|to)(?!\p{L})/giu);
}

const MOSTRAR = 3;

function frasesFracas({ feitos }: Curriculo): Problema[] {
  const vistas = new Set<string>();
  const fracas = feitos.flatMap((feito) => {
    if (vistas.has(feito.texto)) return [];
    vistas.add(feito.texto);
    const troca = reescrever(feito.texto, feito.atual);
    return troca ? [{ ...feito, troca }] : [];
  });
  // "Responsável por" é o caso mais claro, então vem antes. O resto segue a ordem da página.
  // Dentro de cada tipo, a que ainda não tem número é a que mais ganha com a troca.
  const falta = (f: (typeof fracas)[number]) => Number(/respons/.test(f.troca.titulo)) * 2 + Number(!temNumero(f.texto));
  fracas.sort((a, b) => falta(b) - falta(a));

  // Um cartão para cada tipo de troca, e as frases parecidas ficam juntas dentro dele.
  const porTipo = new Map<string, typeof fracas>();
  for (const f of fracas) porTipo.set(f.troca.titulo, [...(porTipo.get(f.troca.titulo) ?? []), f]);
  return [...porTipo.values()].slice(0, MOSTRAR).map((grupo) => {
    const [primeira, ...outras] = grupo as [(typeof grupo)[number], ...typeof grupo];
    return {
      id: 'fraca',
      titulo: primeira.troca.titulo,
      detalhe: primeira.troca.porque,
      conserto: primeira.troca.sobra ? `A frase era comprida. Conte em outra linha: "${curto(primeira.troca.sobra, 90)}".` : '',
      grave: true,
      trechos: primeira.trechos,
      troca: { antes: primeira.texto, depois: primeira.troca.partes },
      outras: outras.map((o) => ({ antes: o.texto, depois: o.troca.partes })),
    };
  });
}

const COMECA_COM_VERBO = /^\p{L}{2,}(ava|ia|ou|eu|iu)$/iu;

function semNumeros({ feitos }: Curriculo): Problema | undefined {
  const comNumero = feitos.filter((f) => temNumero(f.texto));
  if (feitos.length < 3 || comNumero.length / feitos.length >= 0.3) return undefined;
  const [primeira, ...outras] = feitos.flatMap((feito) => {
    const verbo = feito.texto.split(/\s/)[0]!;
    const comecaBem = ehPassado(verbo.toLowerCase()) || COMECA_COM_VERBO.test(verbo);
    if (!comecaBem || feito.texto.length > 130 || temNumero(feito.texto) || reescrever(feito.texto)) return [];
    const depois = completar(feito.texto.replace(/[\s.;,]+$/, ''));
    return depois.some((p) => typeof p !== 'string') ? [{ ...feito, depois }] : [];
  });
  // As frases fracas já saem com o espaço do número. Repetir o conselho sem exemplo seria só mais um passo.
  if (!primeira && feitos.some((f) => reescrever(f.texto))) return undefined;
  return {
    id: 'numeros',
    titulo: comNumero.length === 0 ? 'Diga quanto: nenhuma frase tem número' : 'Diga quanto: quase nenhuma frase tem número',
    detalhe: 'Muita gente fez a mesma coisa. O número mostra o tamanho do que você fez.',
    conserto: primeira
      ? ''
      : 'Ponha um número em cada trabalho: quantas pessoas, quantos itens, quanto dinheiro ou quanto tempo.',
    grave: true,
    trechos: primeira?.trechos ?? [],
    ...(primeira && { troca: { antes: primeira.texto, depois: primeira.depois } }),
    outras: outras.slice(0, 3).map((o) => ({ antes: o.texto, depois: o.depois })),
  };
}

const CLICHES: [RegExp, Parte[]][] = [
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

const palavraInteira = (busca: RegExp, texto: string) => new RegExp(`${busca.source}\\p{L}*`, 'iu').exec(texto)![0].toLowerCase();

/** A frase em que a palavra está, sem trazer o parágrafo inteiro. */
function aoRedor(texto: string, palavra: string) {
  const frase = separar(texto).find((f) => f.toLowerCase().includes(palavra)) ?? texto;
  if (frase.length <= 170) return frase;
  const onde = frase.toLowerCase().indexOf(palavra);
  const inicio = onde > 80 ? frase.indexOf(' ', onde - 60) + 1 : 0;
  return `${inicio ? '…' : ''}${curto(frase.slice(inicio), 160)}`;
}

function cliches({ frases }: Curriculo): Problema | undefined {
  const achados = CLICHES.flatMap(([busca, prova]) => {
    const frase = frases.find((f) => f.secao !== 'experiencia' && f.secao !== 'formacao' && busca.test(f.texto));
    return frase ? [{ palavra: palavraInteira(busca, frase.texto), prova, frase }] : [];
  });
  const primeiro = achados[0];
  if (!primeiro) return undefined;
  const nomes = achados.map((a) => `"${a.palavra}"`);
  return {
    id: 'cliche',
    titulo: `Troque ${nomes.length > 2 ? `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}` : emLista(nomes)} por um exemplo`,
    detalhe: 'Quase todo currículo diz isso. Tire a palavra, deixe o resto e conte uma situação.',
    conserto: '',
    grave: false,
    trechos: [...new Set(achados.flatMap((a) => a.frase.trechos))],
    troca: { antes: aoRedor(primeiro.frase.texto, primeiro.palavra), risca: [primeiro.palavra], depois: primeiro.prova },
    outras: achados.slice(1, 4).map((a) => ({ antes: a.palavra, depois: a.prova })),
  };
}

const OBJETIVO_VAGO =
  /(consegu|busc|procur|desej|almej|em busca de|à procura de|quero|gostaria|ingressar|integrar|fazer parte|atuar|contribuir).{0,80}(oportunidade|primeiro emprego|crescer|crescimento|desafi|desenvolver|desenvolvimento|aprend|recoloca|mercado de trabalho|quadro de|novos conhecimentos|empresa)/i;

function objetivo({ frases }: Curriculo): Problema | undefined {
  const frase = frases.find(
    (f) => f.secao !== 'experiencia' && f.secao !== 'formacao' && f.secao !== 'cursos' && OBJETIVO_VAGO.test(f.texto),
  );
  if (!frase) return undefined;
  const primeiroEmprego = !frases.some((f) => f.secao === 'experiencia');
  return {
    id: 'objetivo',
    titulo: 'Seu objetivo serve para qualquer vaga',
    detalhe: 'Quem lê quer saber qual cargo você quer e por que daria certo. Troque por duas frases curtas, no alto da página.',
    conserto: '',
    grave: false,
    trechos: frase.trechos,
    troca: {
      antes: curto(frase.texto, 150),
      depois: primeiroEmprego
        ? ['Quero trabalhar com ', { falta: 'o quê' }, '. Já fiz ', { falta: 'um curso ou projeto' }, ' e sei ', { falta: 'o que você sabe fazer' }, '.']
        : [{ falta: 'O cargo da vaga' }, ' com ', { falta: 'quantos' }, ' anos em ', { falta: 'sua área' }, '. ', { falta: 'Seu melhor resultado' }, '.'],
    },
  }; // prettier-ignore
}

const DOCUMENTOS: [RegExp, string][] = [
  [/\bCPF\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/, 'CPF'],
  [/\bRG\b\s*:?\s*\d|\b\d{1,2}\.\d{3}\.\d{3}-[\dXx]\b|\bRG\b/, 'RG'],
  [/\bPIS\b|\bCTPS\b|carteira de trabalho n/i, 'carteira de trabalho'],
  [/t[ií]tulo de eleitor/i, 'título de eleitor'],
];
const PESSOAIS: [RegExp, string][] = [
  [/\b(solteir|casad|divorciad|vi[uú]v)[oa](\(a\))?\b|estado civil|uni[aã]o est[aá]vel/i, 'estado civil'],
  [/\b\d{2} anos( de idade)?\s*$|\b\d{2} anos,|\bidade\s*:|nascimento|nascid[oa] em/i, 'idade'],
  [/\b(\d|um|uma|dois|duas|sem|tenho|possui) filh[oa]s?\b|filhos\s*:/i, 'filhos'],
  [/\b(cat[oó]lic|evang[eé]lic|esp[ií]rita|religi[aã]o)/i, 'religião'],
  [/\b(rua|avenida|av\.|travessa|alameda|rodovia)\s.{3,60}\b\d{1,5}\b|\bCEP\b/i, 'endereço completo'],
  [/pretens[aã]o salarial|[uú]ltimo sal[aá]rio/i, 'pretensão salarial'],
  [/filia[cç][aã]o\s*:|nome (da m[aã]e|do pai)/i, 'nome dos pais'],
];

function dadosPessoais({ leitura: { trechos }, frases }: Curriculo): Problema[] {
  const foraDoTrabalho = new Set(
    frases.filter((f) => f.secao !== 'experiencia' && f.secao !== 'formacao' && f.secao !== 'cursos').flatMap((f) => f.trechos),
  );
  const procurar = (lista: [RegExp, string][], onde: Trecho[]) =>
    lista.flatMap(([busca, nome]) => {
      const achados = onde.filter((t) => busca.test(t.texto));
      return achados.length ? [{ nome, achados }] : [];
    });
  const documentos = procurar(DOCUMENTOS, trechos);
  const outros = procurar(
    PESSOAIS,
    trechos.filter((t) => foraDoTrabalho.has(t)),
  );
  const saida: Problema[] = [];
  if (documentos.length)
    saida.push({
      id: 'documento',
      titulo: `Tire ${emLista(documentos.map((d) => d.nome))} do currículo`,
      detalhe: 'O currículo passa por muita gente que você não conhece, e número de documento serve para golpe.',
      conserto: 'Apague a linha. A empresa pede os documentos na hora de contratar.',
      grave: true,
      trechos: documentos.flatMap((d) => d.achados),
    });
  if (outros.length)
    saida.push({
      id: 'pessoais',
      titulo: `Tire ${emLista(outros.map((o) => o.nome))}`,
      detalhe: 'Isso não ajuda a decidir e ocupa o alto da página, que é o lugar mais lido.',
      conserto: outros.some((o) => o.nome === 'endereço completo') ? 'Do endereço, deixe só a cidade e o estado.' : 'Apague e suba o que mostra o seu trabalho.',
      grave: false,
      trechos: outros.flatMap((o) => o.achados),
    }); // prettier-ignore
  return saida;
}

function datas({ leitura, frases, feitos }: Curriculo): Problema[] {
  const daExperiencia = frases.filter((f) => f.secao === 'experiencia');
  if (daExperiencia.length === 0) return [];
  const trechos = daExperiencia.flatMap((f) => f.trechos);
  const periodos = acharPeriodos(trechos).sort((a, b) => a.trecho.pagina - b.trecho.pagina || a.trecho.y - b.trecho.y);
  if (periodos.length === 0) {
    if (feitos.length < 2 || trechos.some((t) => /\b(19|20)\d{2}\b/.test(t.texto))) return [];
    return [
      {
        id: 'semData',
        titulo: 'Faltam as datas dos trabalhos',
        detalhe: 'Sem data, ninguém sabe quanto tempo você ficou nem o que é recente.',
        conserto: 'Ponha ao lado de cada cargo, com mês e ano.',
        grave: true,
        trechos: [],
        troca: { depois: [{ falta: 'Seu cargo' }, ', ', { falta: 'mês' }, '/', { falta: 'ano' }, ' a ', { falta: 'mês' }, '/', { falta: 'ano' }] },
      },
    ]; // prettier-ignore
  }

  const saida: Problema[] = [];
  const mesmaColuna = periodos.every(
    (p) => Math.abs(p.trecho.x - periodos[0]!.trecho.x) < (leitura.paginas[0]?.largura ?? 595) * 0.4,
  );
  const subindo = periodos.every((p, i) => i === 0 || p.inicio > periodos[i - 1]!.inicio);
  if (periodos.length > 1 && mesmaColuna && subindo)
    saida.push({
      id: 'cronologia',
      titulo: 'Comece pelo trabalho mais recente',
      detalhe: `A lista abre com ${periodos[0]!.texto} e deixa ${periodos.at(-1)!.texto} para o fim. O mais recente é o que mais conta.`,
      conserto: 'Inverta a ordem: o trabalho de agora em cima, o mais antigo embaixo.',
      grave: true,
      trechos: [periodos[0]!.trecho, periodos.at(-1)!.trecho],
    });
  const semMes = periodos.filter((p) => !p.temMes);
  if (semMes.length === periodos.length) {
    const [primeiro] = semMes as [(typeof semMes)[number]];
    const comMes = primeiro.texto
      .split(/(?=(?:19|20)\d{2})/)
      .flatMap((pedaco): Parte[] => (/^\d/.test(pedaco) ? [{ falta: 'mês' }, `/${pedaco}`] : [pedaco]));
    saida.push({
      id: 'semMes',
      titulo: 'Ponha o mês junto do ano',
      detalhe: 'Só com o ano, "2024 a 2025" pode ser um mês ou quase dois anos. A Gupy pede mês e ano ao lado do cargo.',
      conserto: '',
      grave: false,
      trechos: semMes.map((p) => p.trecho),
      troca: { antes: primeiro.texto, depois: comMes.filter((p) => p !== '') },
    });
  }
  return saida;
}

function escrita({ leitura: { trechos }, texto }: Curriculo): Problema | undefined {
  const erros = acharErros(texto);
  if (erros.length === 0) return undefined;
  const mostrados = erros.slice(0, 6);
  return {
    id: 'escrita',
    titulo: erros.length === 1 ? 'Corrija uma palavra' : `Corrija ${erros.length} palavras`,
    detalhe:
      erros.length > 7
        ? 'O texto está quase todo sem acento. Isso salta aos olhos de quem lê e atrapalha a busca do sistema.'
        : 'É rápido de arrumar e salta aos olhos de quem lê.',
    conserto: erros.length > mostrados.length ? 'Passe o corretor do Word ou do Google Docs no arquivo inteiro.' : '',
    grave: true,
    trechos: trechos.filter((t) => erros.some((e) => new RegExp(`(?<!\\p{L})${e.errada}(?!\\p{L})`, 'u').test(t.texto))),
    troca: { antes: mostrados.map((e) => e.errada).join(', '), depois: [mostrados.map((e) => e.certa).join(', ')] },
  };
}

function blocos({ frases }: Curriculo): Problema | undefined {
  const bloco = frases
    .filter((f) => palavrasDe(f.texto).length > (f.secao === 'experiencia' ? 48 : f.secao === 'resumo' ? 70 : Infinity))
    .sort((a, b) => b.texto.length - a.texto.length)[0];
  if (!bloco) return undefined;
  const linhas = separar(bloco.texto);
  return {
    id: 'bloco',
    titulo: 'Quebre este bloco em linhas',
    detalhe: `São ${palavrasDe(bloco.texto).length} palavras de uma vez. Quem lê muitos currículos por dia passa o olho e pula.`,
    conserto:
      linhas.length > 1
        ? `Aqui cabem ${linhas.length} linhas, uma para cada frase. Corte as que não mostram nada.`
        : 'Faça uma linha para cada coisa que você fez, começando pelo verbo.',
    grave: false,
    trechos: bloco.trechos,
  };
}

function tamanho({ leitura: { paginas }, texto }: Curriculo): Problema | undefined {
  const quantas = palavrasDe(texto).length;
  if (paginas.length > 2)
    return {
      id: 'tamanho',
      titulo: `Corte de ${paginas.length} para 2 páginas`,
      detalhe: 'O que importa se perde no meio. Os trabalhos antigos podem ficar com uma linha cada.',
      conserto: 'Deixe por inteiro só o que tem a ver com a vaga e aconteceu nos últimos dez anos.',
      grave: false,
      trechos: [],
    };
  if (quantas < 90)
    return {
      id: 'tamanho',
      titulo: 'Conte mais sobre o que você fez',
      detalhe: `O currículo inteiro tem ${quantas} palavras. Falta informação para alguém escolher você.`,
      conserto: 'Escreva duas ou três linhas sobre cada trabalho, bico, curso ou projeto. Trabalho voluntário também vale.',
      grave: false,
      trechos: [],
    };
  return undefined;
}

function ferramentas({ texto, frases, leitura: { trechos } }: Curriculo): Problema | undefined {
  const pacote = trechos.find((t) => /pacote office|microsoft office|inform[aá]tica( b[aá]sica| intermedi[aá]ria| avan[cç]ada)?\s*$|no[cç][oõ]es de inform[aá]tica/i.test(t.texto) && !/excel|t[eé]cnic|curso|faculdade|gradua/i.test(t.texto)); // prettier-ignore
  if (pacote && !/excel/i.test(texto))
    return {
      id: 'ferramentas',
      titulo: 'Diga quais programas você usa',
      detalhe: 'O sistema procura pelo nome de cada programa. Escreva um por um e o que você faz nele.',
      conserto: '',
      grave: false,
      trechos: [pacote],
      troca: { antes: curto(pacote.texto, 80), depois: ['Excel para ', { falta: 'o que você faz nele' }, ', Word e PowerPoint'] },
    };
  const achadas = ferramentasNo(texto);
  if (frases.some((f) => f.secao === 'habilidades')) return undefined;
  return {
    id: 'ferramentas',
    titulo: achadas.length > 1 ? 'Junte as ferramentas em uma linha' : 'Diga com que ferramentas você trabalha',
    detalhe:
      achadas.length > 1
        ? 'Elas estão espalhadas pelo texto. Uma lista com título ajuda o sistema e quem lê com pressa.'
        : 'Programa, máquina, sistema da empresa: é por esses nomes que procuram um currículo.',
    conserto: '',
    grave: false,
    trechos: [],
    troca: {
      depois: achadas.length > 1 ? [`Habilidades: ${achadas.slice(0, 8).join(', ')}`] : ['Habilidades: ', { falta: 'uma ferramenta' }, ', ', { falta: 'outra' }, ', ', { falta: 'mais uma' }],
    },
  }; // prettier-ignore
}

function idiomaSemNivel({ leitura: { trechos } }: Curriculo): Problema | undefined {
  const solto = trechos.find((t) => /^[•\-\s]*(ingl[eê]s|espanhol|franc[eê]s|alem[aã]o|italiano)\s*[.;]?$/i.test(t.texto));
  if (!solto) return undefined;
  const linha = trechos.filter((t) => t !== solto && t.pagina === solto.pagina && Math.abs(t.y - solto.y) < solto.altura * 1.9);
  if (linha.some((t) => /b[aá]sico|intermedi|avan[cç]|fluente|nativo|\b[abc][12]\b|t[eé]cnico|leitura/i.test(t.texto)))
    return undefined;
  const nome = solto.texto.replace(/[•\-\s.;]/g, '');
  return {
    id: 'idioma',
    titulo: `Diga o seu nível de ${nome.toLowerCase()}`,
    detalhe: 'Sem o nível, quem lê imagina o mais baixo.',
    conserto: '',
    grave: false,
    trechos: [solto],
    troca: { antes: solto.texto, depois: [`${nome} `, { falta: 'básico, intermediário ou avançado' }] },
  };
}

/** O nome escrito: na maior letra da página ou depois de "Nome:". */
function nomeEscrito({ trechos }: Leitura): string | undefined {
  const comRotulo = trechos.map((t) => /^nome( completo)?\s*:\s*(\p{L}.{4,50})$/iu.exec(t.texto)?.[2]).find(Boolean);
  const maior = acharNome(trechos);
  return comRotulo ?? (maior && !qualSecao(maior.texto) ? maior.texto : undefined);
}

function tituloDoArquivo({ leitura }: Curriculo): Problema | undefined {
  const titulo = leitura.trechos.slice(0, 6).find((t) => EH_TITULO.test(t.texto));
  if (!titulo) return undefined;
  const nome = nomeEscrito(leitura);
  return {
    id: 'titulo',
    titulo: 'Abra com o seu nome',
    detalhe:
      'Todo mundo já sabe que é um currículo. O alto da página é o lugar mais lido, e é ali que muito sistema procura o nome.',
    conserto: '',
    grave: false,
    trechos: [titulo],
    troca: { antes: titulo.texto, depois: [nome ?? { falta: 'Seu nome' }] },
  };
}

function emailSemNome({ leitura }: Curriculo): Problema | undefined {
  const { trechos } = leitura;
  const { email } = contatosLidos(trechos);
  const nome = nomeEscrito(leitura);
  if (!email || !nome) return undefined;
  const partes = semAcento(nome).split(/\s+/).filter((p) => p.length > 2 && !/^(dos|das)$/.test(p)); // prettier-ignore
  const local = semAcento(email.split('@')[0]!);
  if (partes.length < 2 || partes.some((p) => local.includes(p.slice(0, 4)))) return undefined;
  if (/^(contato|vagas|curriculo|comercial|oi|ola)/.test(local)) return undefined;
  return {
    id: 'emailSemNome',
    titulo: 'Use um e-mail com o seu nome',
    detalhe: 'Apelido no e-mail passa impressão de descuido, e é a primeira coisa que a empresa copia.',
    conserto: 'Criar outro é grátis e leva dois minutos.',
    grave: false,
    trechos: trechos.filter((t) => t.texto.includes('@')),
    troca: { antes: email, depois: [{ falta: 'seu nome e sobrenome' }, '@', { falta: 'onde você criou' }] },
  };
}

function linkedin({ leitura: { links }, texto }: Curriculo): Problema | undefined {
  // Só para quem trabalha com computador: em muita profissão ninguém usa, e o conselho seria perda de tempo.
  if (ferramentasNo(texto).length < 2) return undefined;
  if (/linked\s?in/i.test(texto) || links.some((l) => /linkedin/i.test(l))) return undefined;
  return {
    id: 'linkedin',
    titulo: 'Ponha o link do seu LinkedIn',
    detalhe: 'Se você tem perfil lá, quem gostou do currículo vai procurar. Facilite.',
    conserto: 'Se não tem, tudo bem: pule esta.',
    grave: false,
    trechos: [],
    troca: { depois: ['linkedin.com/in/', { falta: 'seu nome' }] },
  };
}

export function acharMelhorias(leitura: Leitura): Problema[] {
  const cv = conhecer(leitura);
  if (!emPortugues(cv.texto)) return [];
  return [
    ...frasesFracas(cv),
    ...dadosPessoais(cv),
    ...datas(cv),
    semNumeros(cv),
    cliches(cv),
    objetivo(cv),
    escrita(cv),
    blocos(cv),
    tamanho(cv),
    ferramentas(cv),
    idiomaSemNivel(cv),
    tituloDoArquivo(cv),
    emailSemNome(cv),
    linkedin(cv),
  ].filter((p) => p !== undefined);
}

/** O que já está bom, para a pessoa não mexer onde não precisa. */
export function acharAcertos(leitura: Leitura, problemas: Problema[]): string[] {
  const cv = conhecer(leitura);
  const tem = (...ids: string[]) => problemas.some((p) => ids.includes(p.id));
  if (tem('foto', 'fonte')) return [];
  const comNumero = cv.feitos.filter((f) => temNumero(f.texto)).length;
  const nomes = ferramentasNo(cv.texto);
  const { paginas } = leitura;
  return [
    !tem('email', 'telefone', 'nome', 'titulo') && 'Nome, e-mail e telefone chegam inteiros.',
    !tem('ordem', 'colunas', 'nome') && 'O texto é lido na ordem certa.',
    !tem('secoes', 'soletrado') && 'O robô acha as seções de experiência e formação.',
    comNumero > 1 && !tem('numeros') && `${comNumero} frases têm número, e número convence.`,
    !tem('semData', 'semMes', 'cronologia') && acharPeriodos(leitura.trechos).length > 0 && 'As datas têm mês e ano, do mais recente para o mais antigo.',
    nomes.length > 1 && `Você cita ferramentas pelo nome: ${emLista(nomes.slice(0, 4))}.`,
    !tem('tamanho') && (paginas.length === 1 ? 'Cabe em uma página.' : `Cabe em ${paginas.length} páginas.`),
  ].filter((a) => a !== false); // prettier-ignore
}
