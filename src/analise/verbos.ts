/** Nome da tarefa e o verbo que mora dentro dele. "Controle de estoque" vira "controlar". */
const NOMES: Record<string, string> = {
  abastecimento: 'abastecer',
  abertura: 'abrir',
  acompanhamento: 'acompanhar',
  administração: 'administrar',
  aferição: 'aferir',
  agendamento: 'agendar',
  alimentação: 'alimentar',
  análise: 'analisar',
  aplicação: 'aplicar',
  apresentação: 'apresentar',
  apuração: 'apurar',
  armazenagem: 'armazenar',
  armazenamento: 'armazenar',
  arquivamento: 'arquivar',
  assentamento: 'assentar',
  assessoria: 'assessorar',
  atendimento: 'atender',
  atualização: 'atualizar',
  auditoria: 'auditar',
  aumento: 'aumentar',
  automação: 'automatizar',
  automatização: 'automatizar',
  avaliação: 'avaliar',
  cadastramento: 'cadastrar',
  cadastro: 'cadastrar',
  cálculo: 'calcular',
  capacitação: 'capacitar',
  captação: 'captar',
  carga: 'carregar',
  carregamento: 'carregar',
  classificação: 'classificar',
  cobrança: 'cobrar',
  coleta: 'coletar',
  compra: 'comprar',
  conciliação: 'conciliar',
  condução: 'conduzir',
  conferência: 'conferir',
  configuração: 'configurar',
  conserto: 'consertar',
  consolidação: 'consolidar',
  construção: 'construir',
  contagem: 'contar',
  contratação: 'contratar',
  controle: 'controlar',
  coordenação: 'coordenar',
  correção: 'corrigir',
  corte: 'cortar',
  costura: 'costurar',
  cotação: 'cotar',
  criação: 'criar',
  definição: 'definir',
  descarga: 'descarregar',
  descarregamento: 'descarregar',
  desenvolvimento: 'desenvolver',
  digitação: 'digitar',
  digitalização: 'digitalizar',
  distribuição: 'distribuir',
  divulgação: 'divulgar',
  documentação: 'documentar',
  edição: 'editar',
  elaboração: 'elaborar',
  embalagem: 'embalar',
  emissão: 'emitir',
  empacotamento: 'empacotar',
  encaminhamento: 'encaminhar',
  ensino: 'ensinar',
  entrega: 'entregar',
  envio: 'enviar',
  esterilização: 'esterilizar',
  estocagem: 'estocar',
  estruturação: 'estruturar',
  etiquetagem: 'etiquetar',
  execução: 'executar',
  expedição: 'expedir',
  exportação: 'exportar',
  extração: 'extrair',
  fabricação: 'fabricar',
  faturamento: 'faturar',
  fechamento: 'fechar',
  filmagem: 'filmar',
  fiscalização: 'fiscalizar',
  gerência: 'gerenciar',
  gerenciamento: 'gerenciar',
  gestão: 'gerenciar',
  gravação: 'gravar',
  higienização: 'higienizar',
  homologação: 'homologar',
  implantação: 'implantar',
  implementação: 'implementar',
  importação: 'importar',
  inspeção: 'inspecionar',
  instalação: 'instalar',
  integração: 'integrar',
  intermediação: 'intermediar',
  lançamento: 'lançar',
  lavagem: 'lavar',
  levantamento: 'levantar',
  liderança: 'liderar',
  limpeza: 'limpar',
  mapeamento: 'mapear',
  mediação: 'mediar',
  medição: 'medir',
  melhoria: 'melhorar',
  migração: 'migrar',
  modelagem: 'modelar',
  monitoramento: 'monitorar',
  montagem: 'montar',
  movimentação: 'movimentar',
  negociação: 'negociar',
  operação: 'operar',
  organização: 'organizar',
  orientação: 'orientar',
  otimização: 'otimizar',
  padronização: 'padronizar',
  pagamento: 'pagar',
  pesquisa: 'pesquisar',
  pintura: 'pintar',
  planejamento: 'planejar',
  precificação: 'precificar',
  preenchimento: 'preencher',
  preparação: 'preparar',
  preparo: 'preparar',
  processamento: 'processar',
  produção: 'produzir',
  programação: 'programar',
  prospecção: 'prospectar',
  publicação: 'publicar',
  rastreamento: 'rastrear',
  realização: 'fazer',
  recebimento: 'receber',
  recepção: 'recepcionar',
  recrutamento: 'recrutar',
  redação: 'escrever',
  redução: 'reduzir',
  refatoração: 'refatorar',
  reforma: 'reformar',
  registro: 'registrar',
  remoção: 'remover',
  renovação: 'renovar',
  reposição: 'repor',
  resolução: 'resolver',
  revisão: 'revisar',
  roteirização: 'roteirizar',
  seleção: 'selecionar',
  separação: 'separar',
  solda: 'soldar',
  soldagem: 'soldar',
  solicitação: 'solicitar',
  supervisão: 'supervisionar',
  teste: 'testar',
  tradução: 'traduzir',
  transferência: 'transferir',
  transporte: 'transportar',
  treinamento: 'treinar',
  treino: 'treinar',
  troca: 'trocar',
  usinagem: 'usinar',
  validação: 'validar',
  venda: 'vender',
  verificação: 'verificar',
  visita: 'visitar',
  vistoria: 'vistoriar',
};

/** Tarefas que não viram um verbo só: pedem "Fiz" na frente. */
const COM_FIZ = [
  'manutenção',
  'triagem',
  'inventário',
  'contato',
  'ligações',
  'backup',
  'leitura',
  'acolhimento',
  'balanço',
  'orçamento',
  'follow-up',
  'reparo',
  'admissão',
  'rescisão',
  'ronda',
  'vigilância',
  'curadoria',
];

const IRREGULARES: Record<string, string> = {
  dar: 'dei',
  dizer: 'disse',
  estar: 'estive',
  fazer: 'fiz',
  ler: 'li',
  manter: 'mantive',
  obter: 'obtive',
  poder: 'pude',
  por: 'pus',
  prever: 'previ',
  propor: 'propus',
  compor: 'compus',
  repor: 'repus',
  expor: 'expus',
  rever: 'revi',
  saber: 'soube',
  ser: 'fui',
  ter: 'tive',
  trazer: 'trouxe',
  ver: 'vi',
  vir: 'vim',
};

/** Palavras com cara de verbo que não são. "Auxiliar de estoque" é cargo. */
const NAO_SAO_VERBOS = new Set(
  (
    'auxiliar celular militar escolar particular popular regular similar familiar hospitalar domiciliar superior exterior interior ' +
    'anterior posterior maior menor melhor pior mulher qualquer caráter lar bar mar setor valor fator motor diretor gestor supervisor ' +
    'coordenador analisador vendedor operador professor consultor motorista prazer lugar titular complementar curricular preliminar ' +
    'par solar nuclear linear secular líder'
  ).split(' '),
);

const sentido = (texto: string) => texto.toLocaleLowerCase('pt-BR').normalize('NFC');
const NOMES_NO_PLURAL = new Map<string, string>();
for (const [nome, verbo] of Object.entries(NOMES)) {
  NOMES_NO_PLURAL.set(nome, verbo);
  NOMES_NO_PLURAL.set(nome.endsWith('ção') || nome.endsWith('são') ? `${nome.slice(0, -2)}ões` : `${nome}s`, verbo);
  // Muita gente escreve sem acento, e o conselho continua valendo.
  const pelado = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!NOMES_NO_PLURAL.has(pelado)) NOMES_NO_PLURAL.set(pelado, verbo);
}

export const verboDoNome = (nome: string) => NOMES_NO_PLURAL.get(sentido(nome));
export const pedeFiz = (nome: string) => COM_FIZ.includes(sentido(nome));

export function ehInfinitivo(palavra: string) {
  const p = sentido(palavra);
  return /^\p{Ll}{2,}([aei]r|por)$/u.test(p) && !NAO_SAO_VERBOS.has(p);
}

const NO_PRESENTE: Record<string, string> = {
  dar: 'dou',
  dizer: 'digo',
  estar: 'estou',
  expedir: 'expeço',
  fazer: 'faço',
  ler: 'leio',
  mediar: 'medeio',
  intermediar: 'intermedeio',
  medir: 'meço',
  obter: 'obtenho',
  poder: 'posso',
  prevenir: 'previno',
  saber: 'sei',
  ser: 'sou',
  trazer: 'trago',
  vir: 'venho',
};

/** O que se faz uma vez e fica pronto. No trabalho atual continua no passado: "implantei", e não "implanto". */
const FICA_PRONTO = new Set(
  (
    'aumentar automatizar construir criar desenvolver diminuir estruturar garantir implantar integrar implementar lançar melhorar migrar otimizar padronizar ' +
    'reduzir refatorar'
  ).split(' '),
);

/** De "conferi" de volta para "conferir". Enche conforme os verbos são usados. */
const infinitivos = new Map<string, string>();

/** Primeira pessoa do passado: "organizar" vira "organizei", "aplicar" vira "apliquei". */
export function noPassado(verbo: string): string {
  const v = sentido(verbo);
  const pronto = conjugarNoPassado(v);
  infinitivos.set(pronto, v);
  return pronto;
}

function conjugarNoPassado(v: string) {
  const irregular = IRREGULARES[v];
  if (irregular) return irregular;
  const raiz = v.slice(0, -2);
  if (v.endsWith('car')) return `${v.slice(0, -3)}quei`;
  if (v.endsWith('çar')) return `${v.slice(0, -3)}cei`;
  if (v.endsWith('gar')) return `${v.slice(0, -3)}guei`;
  if (v.endsWith('ar')) return `${raiz}ei`;
  if (/[aou]ir$/.test(v) && !/[gq]uir$/.test(v)) return `${raiz}í`;
  return `${raiz}i`;
}

/** Primeira pessoa do presente: "organizo", "confiro", "distribuo", "corrijo". */
export function noPresente(verbo: string): string {
  const v = sentido(verbo);
  const irregular = NO_PRESENTE[v];
  if (irregular) return irregular;
  const raiz = v.slice(0, -2);
  if (/por$/.test(v) && v.length < 9) return `${v.slice(0, -2)}onho`;
  if (/(^|[a-z])ver$/.test(v) && /^(pre|re)?ver$/.test(v)) return `${raiz}ejo`;
  if (/ter$/.test(v) && /^(man|con|ob|re|de)?ter$/.test(v)) return `${raiz}enho`;
  if (/ear$/.test(v)) return `${v.slice(0, -3)}eio`;
  if (/cer$/.test(v)) return `${v.slice(0, -3)}ço`;
  if (/zir$/.test(v)) return `${raiz}o`;
  if (/air$/.test(v)) return `${raiz}io`;
  if (/g[ei]r$/.test(v)) return `${v.slice(0, -3)}jo`;
  if (/guir$/.test(v)) return `${v.slice(0, -4)}go`;
  // "Conferir" vira "confiro", "servir" vira "sirvo": o "e" da raiz fecha.
  if (/(fer|serv|vest|segu|sug|dig)ir$/.test(v)) return `${raiz.replace(/e(?=[^e]*$)/, 'i')}o`;
  return `${raiz}o`;
}

/** Passa para o presente os verbos de uma frase já montada, se ela fala de tarefa que se repete. */
export function trazerParaHoje(frase: string, meio = false): string {
  const primeiro = infinitivos.get(sentido(/^\p{L}+/u.exec(frase)?.[0] ?? ''));
  if (!meio && (!primeiro || FICA_PRONTO.has(primeiro))) return frase;
  return frase.replace(/(^|, e |, | e )(\p{L}+)/gu, (tudo, antes: string, palavra: string) => {
    const infinitivo = infinitivos.get(sentido(palavra));
    if (!infinitivo || (meio && !antes)) return tudo;
    const hoje = noPresente(infinitivo);
    return antes + (antes ? hoje : hoje.charAt(0).toLocaleUpperCase('pt-BR') + hoje.slice(1));
  });
}

export const ficaPronto = (passado: string) => FICA_PRONTO.has(infinitivos.get(sentido(passado)) ?? '');

const PASSADOS = new Set([...Object.values(NOMES).map(noPassado), ...Object.values(IRREGULARES)]);
/** "emiti", "conferi", "organizei": onde começa outra tarefa dentro da mesma frase. */
export const ehPassado = (palavra: string) => PASSADOS.has(sentido(palavra)) || /^\p{Ll}{2,}ei$/u.test(palavra);
for (const verbo of ['ajudar', 'cuidar', 'dar', 'participar', 'aumentar', 'diminuir', 'garantir', ...FICA_PRONTO])
  noPassado(verbo);
