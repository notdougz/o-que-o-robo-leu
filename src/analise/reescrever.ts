import type { Parte } from '../leitura/tipos';
import { separar } from './frases';
import { ehInfinitivo, ehPassado, ficaPronto, noPassado, noPresente, pedeFiz, trazerParaHoje, verboDoNome } from './verbos';

export interface Troca {
  partes: Parte[];
  titulo: string;
  /** Por que a frase de antes é fraca. */
  porque: string;
  /** O que ficou de fora quando a frase era comprida e só a primeira ideia foi reescrita. */
  sobra?: string;
}

const RESPONSAVEL = /^(?:eu\s+)?(?:ser\s+|fui\s+|era\s+|sou\s+)?respons[aá]vel\s+(por|pelo|pela|pelos|pelas|no|na|em|de)\s+/i;
const ROTULO = /^(?:principais\s+)?(?:atividades|atribui[cç][oõ]es|fun[cç][oõ]es|responsabilidades)[^:]{0,24}:\s*/i;
const ATUEI =
  /^(?:atua[cç][aã]o|atuei|atuava|atuando|trabalhei|trabalhava|trabalhando)\s+(?:diretamente\s+)?(em|no|na|nos|nas|com)\s+/i;
const AJUDA =
  /^(?:aux[ií]lio|apoio|ajuda|auxiliei|auxiliava|auxiliando|auxiliar|ajudei|ajudava|ajudando|ajudar|apoiei|apoiar)\s+(em|no|na|nos|nas|a|ao|à|aos|às|o|os|as)\s+/i;
const PARTICIPEI = /^(?:participa[cç][aã]o|participei|participava|participar)\s+(em|no|na|nos|nas|de|do|da|dos|das)\s+/i;
const SUPORTE = /^suporte\s/i;
/** "Realização de vendas" esconde o verbo atrás de outro. */
const REALIZAR =
  /^(?:realiza[cç][aã]o|realizar|realizei|realizava|realizando|execu[cç][aã]o|executar|executei|executava|efetuar|efetuei|efetuava)\s+(?:de\s+|do\s+|da\s+|dos\s+|das\s+|o\s+|a\s+|os\s+|as\s+)?/i;

const ARTIGO: Record<string, string> = {
  de: '', do: 'o ', da: 'a ', dos: 'os ', das: 'as ', a: '', ao: 'o ', à: 'a ', aos: 'os ', às: 'as ', em: '', no: 'o ', na: 'a ', nos: 'os ', nas: 'as ',
}; // prettier-ignore
const COM_DE: Record<string, string> = {
  em: 'de', no: 'do', na: 'da', nos: 'dos', nas: 'das', de: 'de', do: 'do', da: 'da', dos: 'dos', das: 'das',
}; // prettier-ignore

const maiuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
const minuscula = (texto: string) =>
  /^\p{Lu}\p{Ll}/u.test(texto) ? texto.charAt(0).toLocaleLowerCase('pt-BR') + texto.slice(1) : texto;

type Tempo = (verbo: string) => string;

/** "e de pedidos" perde o "de" quando o verbo passa a mandar na frase inteira. */
const soltarEmendas = (texto: string) =>
  texto.replace(/ e (de|do|da|dos|das|ao|à|aos|às) /g, (_, p: string) => ` e ${ARTIGO[p]}`);

/** As outras tarefas da mesma frase também viram verbo: "e emissão de notas" vira "e emiti notas". */
function restoDaFrase(texto: string, tempo: Tempo) {
  return texto
    .replace(/(?<!compras?)(, | e )(\p{L}+) (\p{L}+)/gu, (tudo, liga: string, nome: string, depois: string) => {
      const verbo = verboDoNome(nome);
      if (!verbo) return pedeFiz(nome) ? `${liga}${tempo('fazer')} ${nome} ${depois}` : tudo;
      if (/^(de|do|da|dos|das|ao|aos|à|às)$/.test(depois)) return `${liga}${tempo(verbo)} ${ARTIGO[depois]}\u0000`;
      return /^(com|em|no|na|nos|nas|para)$/.test(depois)
        ? `${liga}${tempo(verbo)} ${depois}`
        : `${liga}${tempo('fazer')} ${nome} ${depois}`;
    })
    .replace(/\u0000 /g, '')
    .replace(/(, | e )(\p{Ll}+) (?=\p{L})/gu, (tudo, liga: string, palavra: string) =>
      ehInfinitivo(palavra) ? `${liga}${tempo(palavra)} ` : tudo,
    );
}

/** Troca o começo da frase por um verbo. Devolve nada quando não sabe fazer isso direito. */
function comecarComVerbo(texto: string, tempo: Tempo): string | undefined {
  const primeira = /^\p{L}[\p{L}-]*/u.exec(texto)?.[0];
  if (!primeira) return undefined;
  const depois = texto.slice(primeira.length);

  if (ehInfinitivo(primeira) && /^\s\p{L}/u.test(depois)) return tempo(primeira) + restoDaFrase(depois, tempo);

  // Uma ou mais tarefas em lista: "Recebimento, conferência e separação de mercadorias".
  const lista = /^(\p{L}+(?:, \p{L}+)*(?: e \p{L}+)?)(?=\s|$)/u.exec(texto)?.[1];
  const nomes = lista?.split(/, | e /) ?? [];
  const quantos = nomes.every(verboDoNome) ? nomes.length : verboDoNome(primeira) ? 1 : 0;
  if (quantos > 0) {
    const verbos = nomes.slice(0, quantos).map((n) => tempo(verboDoNome(n)!));
    const usado = quantos === nomes.length && quantos > 1 ? lista! : primeira;
    const resto = texto.slice(usado.length).trim();
    const juntos = verbos.length > 1 ? `${verbos.slice(0, -1).join(', ')} e ${verbos.at(-1)}` : verbos[0]!;
    if (!resto) return juntos;
    const [, prep, objeto] = /^(\S+)\s+(.+)$/u.exec(resto) ?? [];
    const p = prep?.toLowerCase();
    if (p && objeto && /^(de|do|da|dos|das|a|ao|à|aos|às)$/.test(p))
      return `${juntos} ${ARTIGO[p]}${soltarEmendas(restoDaFrase(objeto, tempo))}`;
    if (p && /^(com|em|no|na|nos|nas|para|por|via|pelo|pela|junto)$/.test(p)) return `${juntos} ${restoDaFrase(resto, tempo)}`;
    // "Treino os vendedores" e "cadastro clientes" já são verbos: a pessoa escreveu do jeito certo.
    if (noPresente(verboDoNome(primeira)!) === primeira.toLowerCase()) return undefined;
    // "Atendimento telefônico": o verbo não aceita o adjetivo, então a tarefa fica inteira.
    return `${tempo('fazer')} ${minuscula(texto)}`;
  }
  if (pedeFiz(primeira)) return `${tempo('fazer')} ${minuscula(texto)}`;
  return undefined;
}

const TEM_NUMERO =
  /\d|\b(dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|doze|quinze|vinte|trinta|cem|mil|dezenas|centenas)\b/i;
export const temNumero = (texto: string) => TEM_NUMERO.test(texto.replace(/\b(19|20)\d{2}\b/g, ''));

type Pergunta = [assunto: RegExp, partes: Parte[]];
const quantos = (antes: string, depois: string, falta = 'quantos'): Parte[] => [`, ${antes}`, { falta }, ` ${depois}`];

/** O verbo já diz o que perguntar. */
const PELO_VERBO: Pergunta[] = [
  [/^vend/i, quantos('com média de R$ ', 'por mês', 'quanto')],
  [/^(reduzi|aumentei|diminu)/i, [', de ', { falta: 'quanto era' }, ' para ', { falta: 'quanto ficou' }]],
  [/^(melhorei|otimizei|padronizei|automatizei|integrei|garanti|zelei)/i, []],
  [/^(prospectei|captei|visitei|contratei|recrutei|selecionei)/i, quantos('cerca de ', 'por mês')],
  [/^(carreguei|descarreguei)/i, quantos('cerca de ', 'por dia')],
];

/** Senão, o assunto da frase diz. */
const PELO_ASSUNTO: Pergunta[] = [
  [/p[uú]blico|visitantes?|h[oó]spedes?|passageiros/i, quantos('cerca de ', 'pessoas por dia', 'quantas')],
  [/chamados?|pedidos?|atendimentos/i, quantos('cerca de ', 'por dia')],
  [/liga[cç][oõ]es|entregas?|encomendas?|refei[cç][oõ]es|salas?|quartos?|banheiros?/i, quantos('cerca de ', 'por dia', 'quantas')],
  [/equipes?|times?/i, quantos('com ', 'pessoas', 'quantas')],
  [/estoques?|almoxarifado/i, quantos('com cerca de ', 'itens')],
  [/mercadorias?|produtos?|materia(l|is)|pe[cç]as?|itens/i, quantos('cerca de ', 'itens por dia')],
  [/caixas?/i, quantos('com cerca de R$ ', 'por dia', 'quanto')],
  [/aulas?|turmas?|alunos?/i, quantos('para cerca de ', 'alunos')],
  [/sistemas?|sites?|aplicativos?|apps?|apis?|softwares?|p[aá]ginas?/i, quantos('para cerca de ', 'usuários')],
  [/relat[oó]rios?|boletos?|documentos?|contratos?|processos?|pagamentos?|or[cç]amentos?|equipamentos?|computadores/i, quantos('cerca de ', 'por mês')],
  [/notas?|planilhas?|contas|m[aá]quinas?|campanhas?/i, quantos('cerca de ', 'por mês', 'quantas')],
  [/reuni[oõ]es|visitas?/i, quantos('cerca de ', 'por semana', 'quantas')],
]; // prettier-ignore

/** Gente se conta antes do nome: "treinei [quantos] vendedores". */
const GENTE =
  /^(funcion[aá]ri[oa]s|colaboradores|vendedor[ea]s|estagi[aá]ri[oa]s|atendentes|operadores|aprendizes|auxiliares|candidat[oa]s)$/i;

/** A pergunta que cabe em uma tarefa só: "emiti notas fiscais" pede quantas por mês. */
function perguntarDaTarefa(tarefa: string): Parte[] | undefined {
  const [verbo = '', ...resto] = tarefa.split(/\s+/);
  const limpas = resto.slice(0, 3).map((palavra) => palavra.replace(/[,.;]$/, ''));

  const gente = limpas.findIndex((p) => GENTE.test(p));
  // Só quando a pessoa é o assunto: em "dei suporte aos vendedores", o que se conta não é ela.
  if (gente >= 0 && limpas.slice(0, gente).every((p) => /^(os|as|nov[oa]s)$/i.test(p))) {
    const depois = resto.join(' ').replace(/^(os|as) /, '');
    return [`${verbo} `, { falta: /as$/.test(limpas[gente]!) ? 'quantas' : 'quantos' }, ` ${depois}`];
  }

  const pergunta = perguntaPeloVerbo(verbo) ?? perguntaPeloAssunto(verbo, limpas);
  if (!pergunta || pergunta.length === 0) return undefined;
  // "Gerenciei a equipe de vendas e o planejamento": o número fica na equipe, antes do segundo assunto.
  const [, assunto = '', outro = ''] = /^(.+?)( e (?:o|a|os|as) .+)?$/u.exec(resto.join(' ')) ?? [];
  if (/equipe$/.test(assunto) && pergunta[0] === ', com ')
    return [`${verbo} ${assunto} de `, ...pergunta.slice(1), outro].filter((p) => p !== '');
  return [`${verbo} ${assunto}`, ...pergunta, outro && `,${outro}`].filter((p) => p !== '');
}

const perguntaPeloVerbo = (verbo: string) => PELO_VERBO.find(([busca]) => busca.test(verbo))?.[1];

function perguntaPeloAssunto(verbo: string, palavras: string[]): Parte[] | undefined {
  const todoDia = /^(atendi|recebi|acompanhei|fiz|orientei|transportei|entreguei)$/i.test(verbo);
  // Só vale se o assunto é o que vem logo depois do verbo: em "garanti a satisfação do cliente", não é o cliente.
  for (const palavra of palavras) {
    if (/^(clientes?|pacientes?|fornecedores)$/i.test(palavra))
      return quantos('cerca de ', todoDia && !/^forn/i.test(palavra) ? 'por dia' : 'por mês');
    const achada = PELO_ASSUNTO.find(([busca]) => new RegExp(`^(${busca.source})$`, 'i').test(palavra));
    if (achada) return achada[1];
  }
  return undefined;
}

/** Põe na frase o que falta para ela virar prova: um número, junto do que ele conta, ou o que mudou. */
export function completar(texto: string): Parte[] {
  if (temNumero(texto)) return [texto, '.'];
  const tarefas = texto.split(/(?=(?:, | e )\p{Ll}+)/u).reduce<string[]>((lista, pedaco) => {
    const verbo = /^(?:, | e )(\p{Ll}+)/u.exec(pedaco)?.[1];
    if (lista.length && !(verbo && ehPassado(verbo))) lista[lista.length - 1] += pedaco;
    else lista.push(pedaco);
    return lista;
  }, []);
  // De trás para a frente: a pergunta no fim da frase é a mais fácil de ler.
  for (let i = tarefas.length - 1; i >= 0; i--) {
    const [liga, tarefa] = [/^(?:, | e )?/.exec(tarefas[i]!)![0], tarefas[i]!.replace(/^(, | e )/, '')];
    const partes = perguntarDaTarefa(tarefa);
    if (!partes) continue;
    const [comeco, ...resto] = partes as [string, ...Parte[]];
    const depois = tarefas.slice(i + 1).join('');
    // Com a pergunta no meio, "e" pede vírgula para as tarefas não se misturarem.
    const emenda = typeof partes[1] === 'string' && partes[1].startsWith(',');
    return [tarefas.slice(0, i).join('') + liga + comeco, ...resto, emenda ? depois.replace(/^ e /, ', e ') : depois, '.'].filter(
      (p) => p !== '',
    );
  }
  // O que se faz uma vez e fica pronto mostra valor pelo que mudou depois.
  const ultimo = /^(?:, | e )?(\p{L}+)/u.exec(tarefas.at(-1)!)?.[1] ?? '';
  // Parede e muro ficam prontos também, mas ninguém mede o que mudou com eles.
  return ficaPronto(ultimo) && !/^constru/i.test(ultimo)
    ? [texto, '. Com isso, ', { falta: 'o que mudou, com número' }, '.']
    : [texto, '.'];
}

const LIMITE = 120;

/** Frase comprida vira a primeira ideia dela. O resto merece outra linha. */
function primeiraIdeia(texto: string) {
  const frase = (separar(texto)[0] ?? texto).replace(/[\s.;,:]+$/, '');
  if (frase.length <= LIMITE) return frase;
  const corte = Math.max(frase.lastIndexOf(', ', LIMITE), frase.lastIndexOf(' e ', LIMITE), frase.lastIndexOf(' (', LIMITE));
  return corte > 40 ? frase.slice(0, corte) : frase;
}

const PELA_TAREFA = [
  'Comece a frase pelo verbo',
  'O nome da tarefa cabe em qualquer pessoa. O verbo mostra que é você quem faz.',
] as const;
const FAZENDO: Parte[] = [', ', { falta: 'fazendo o quê' }];
const COM_QUE_FREQUENCIA: Parte[] = [', ', { falta: 'com que frequência' }];

/** "Controlei estoque" pede artigo, e "atendi o cliente" foi mais de um. */
const arredondar = (texto: string) =>
  texto
    .replace(/(\p{L}+) (estoque|caixa)(?!\p{L})/giu, (tudo, verbo: string, coisa: string) =>
      ehPassado(verbo) ? `${verbo} o ${coisa}` : tudo,
    )
    .replace(/^(\p{L}+) equipe(?!\p{L})/iu, '$1 uma equipe')
    .replace(/^(\p{L}+) (qualidade|produção)(?!\p{L})/iu, '$1 a $2')
    .replace(/(atendi) (?:o|a) (cliente|paciente|aluno)(?!\p{L})/iu, '$1 $2s');

function montar(texto: string, titulo: string, porque: string, fim?: Parte[]): Troca {
  const pronta = maiuscula(arredondar(texto.trim()));
  return { partes: fim && !temNumero(pronta) ? [pronta, ...fim, '.'] : completar(pronta), titulo, porque };
}

/** "Treino de quem entra" e "Treino quem entra" são a mesma frase. Conselho assim só cansa. */
function mudouPouco(antes: string, partes: Parte[]) {
  const palavras = (texto: string) => texto.toLowerCase().match(/\p{L}+/gu) ?? [];
  const velhas = new Set(palavras(antes));
  return partes.every((p) => typeof p === 'string' && palavras(p).every((palavra) => velhas.has(palavra)));
}

/** Reescreve a frase fraca com um verbo na frente. Frase que já começa bem não volta. */
export function reescrever(original: string, trabalhoAtual = false): Troca | undefined {
  const inteira = original.replace(ROTULO, '').replace(/[\s.;,:]+$/, '');
  const texto = primeiraIdeia(inteira);
  const troca = trocar(texto);
  // Quem já escreveu do jeito certo não precisa de conselho.
  if (!troca) return undefined;
  if (trabalhoAtual) {
    const comeco = troca.partes[0];
    // Só o primeiro verbo decide o tempo, e a frase inteira acompanha.
    const hoje = typeof comeco === 'string' && trazerParaHoje(comeco) !== comeco;
    if (hoje) troca.partes = troca.partes.map((p, i) => (typeof p === 'string' ? trazerParaHoje(p, i > 0) : p));
  }
  if (mudouPouco(inteira, troca.partes)) return undefined;
  const sobra = inteira
    .slice(texto.length)
    .replace(/^[\s,;.(]+|^\s*e /, '')
    .replace(/^incluindo /, '');
  return sobra.length > 12 ? { ...troca, sobra } : troca;
}

function trocar(texto: string): Troca | undefined {
  if (texto.split(/\s+/).length < 2) return undefined;

  const ajuda = AJUDA.exec(texto);
  if (ajuda && !/^auxiliar (de|a?dministrativ)/i.test(texto)) {
    const resto = texto.slice(ajuda[0].length);
    const verbo = comecarComVerbo(resto, (v) => v);
    const p = ajuda[1]!.toLowerCase();
    const frase = verbo
      ? `Ajudei a ${minuscula(verbo)}`
      : `Ajudei ${/^(ao|à|aos|às)$/.test(p) ? ARTIGO[p] : p === 'a' ? 'a ' : `${p} `}${resto}`;
    return montar(
      frase,
      'Diga qual foi a sua parte',
      'Ajudar pode ser pouco ou muito. Quem lê não tem como saber.',
      verbo ? COM_QUE_FREQUENCIA : FAZENDO,
    );
  }

  const participei = PARTICIPEI.exec(texto);
  if (participei)
    return montar(
      `Participei ${COM_DE[participei[1]!.toLowerCase()]} ${texto.slice(participei[0].length)}`,
      'Diga qual foi a sua parte',
      'Participar pode ser pouco ou muito. Quem lê não tem como saber.',
      FAZENDO,
    );

  if (SUPORTE.test(texto)) return montar(`Dei ${minuscula(texto)}`, ...PELA_TAREFA);
  if (/^(apoio|aux[ií]lio|assist[eê]ncia)\s+\S+\s+\S/i.test(texto))
    return montar(
      `Dei ${minuscula(texto)}`,
      'Diga qual foi a sua parte',
      'Apoiar pode ser pouco ou muito. Quem lê não tem como saber.',
      FAZENDO,
    );

  const responsavel = RESPONSAVEL.exec(texto);
  if (responsavel) {
    const resto = texto
      .slice(responsavel[0].length)
      .replace(/(, | e )(?:pelo|pela|pelos|pelas|por) (?=(\p{L}+))/gu, (tudo, liga: string, nome: string) =>
        verboDoNome(nome) || ehInfinitivo(nome) ? liga : tudo,
      );
    const p = responsavel[1]!
      .toLowerCase()
      .replace(/^pel/, 'd')
      .replace(/^(por|em)$/, 'de')
      .replace(/^n([oa])$/, 'd$1');
    return montar(
      comecarComVerbo(resto, noPassado) ?? `Cuidei ${p} ${resto}`,
      'Troque "responsável por" por um verbo',
      'Ser responsável não diz se você fez. O verbo diz.',
    );
  }

  const atuei = ATUEI.exec(texto);
  if (atuei) {
    const resto = texto
      .slice(atuei[0].length)
      .replace(/(, | e )(?:em|no|na|nos|nas) (?=(\p{L}+))/gu, (tudo, liga: string, nome: string) =>
        verboDoNome(nome) ? liga : tudo,
      );
    const verbo = comecarComVerbo(resto, noPassado);
    return verbo
      ? montar(
          verbo,
          'Troque "atuei" pelo verbo da tarefa',
          'Atuar serve para qualquer trabalho. O verbo da tarefa mostra o seu.',
        )
      : undefined;
  }

  const realizar = REALIZAR.exec(texto);
  const escondida = realizar && texto.slice(realizar[0].length);
  if (escondida && verboDoNome(escondida.split(/\s/)[0]!))
    return montar(
      comecarComVerbo(escondida, noPassado)!,
      'Tire o "realizar" do caminho',
      '"Realizar" só empurra para depois o verbo que interessa.',
    );

  const verbo = comecarComVerbo(texto, noPassado);
  if (!verbo) return undefined;
  if (ehInfinitivo(texto.split(/\s/)[0]!))
    return montar(verbo, 'Conte em primeira pessoa', 'Assim parece a descrição da vaga, e não o seu trabalho.');
  return montar(verbo, ...PELA_TAREFA);
}

export const emTexto = (partes: Parte[]) => partes.map((p) => (typeof p === 'string' ? p : `[${p.falta}]`)).join('');
