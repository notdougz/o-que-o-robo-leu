/** Nome da tarefa e o verbo que mora dentro dele. "Controle de estoque" vira "controlar". */
const NOMES: Record<string, string> = {
  abastecimento: 'abastecer',
  abertura: 'abrir',
  acompanhamento: 'acompanhar',
  administração: 'administrar',
  agendamento: 'agendar',
  alimentação: 'alimentar',
  análise: 'analisar',
  aplicação: 'aplicar',
  apresentação: 'apresentar',
  apuração: 'apurar',
  armazenagem: 'armazenar',
  armazenamento: 'armazenar',
  arquivamento: 'arquivar',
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
  capacitação: 'capacitar',
  captação: 'captar',
  carga: 'carregar',
  carregamento: 'carregar',
  classificação: 'classificar',
  cobrança: 'cobrar',
  compra: 'comprar',
  conciliação: 'conciliar',
  condução: 'conduzir',
  conferência: 'conferir',
  configuração: 'configurar',
  consolidação: 'consolidar',
  construção: 'construir',
  contagem: 'contar',
  contratação: 'contratar',
  controle: 'controlar',
  coordenação: 'coordenar',
  correção: 'corrigir',
  corte: 'cortar',
  costura: 'costurar',
  criação: 'criar',
  definição: 'definir',
  descarga: 'descarregar',
  descarregamento: 'descarregar',
  desenvolvimento: 'desenvolver',
  digitação: 'digitar',
  distribuição: 'distribuir',
  divulgação: 'divulgar',
  documentação: 'documentar',
  edição: 'editar',
  elaboração: 'elaborar',
  embalagem: 'embalar',
  emissão: 'emitir',
  ensino: 'ensinar',
  entrega: 'entregar',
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
  gerenciamento: 'gerenciar',
  gerência: 'gerenciar',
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
  levantamento: 'levantar',
  liderança: 'liderar',
  limpeza: 'limpar',
  mapeamento: 'mapear',
  mediação: 'mediar',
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
  registro: 'registrar',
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
  transporte: 'transportar',
  treino: 'treinar',
  treinamento: 'treinar',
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
  'cotação',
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

/** Primeira pessoa do passado: "organizar" vira "organizei", "cadastrar" vira "cadastrei", "aplicar" vira "apliquei". */
export function noPassado(verbo: string): string {
  const v = sentido(verbo);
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

const PASSADOS = new Set([...Object.values(NOMES).map(noPassado), ...Object.values(IRREGULARES)]);
/** "emiti", "conferi", "organizei": onde começa outra tarefa dentro da mesma frase. */
export const ehPassado = (palavra: string) => PASSADOS.has(sentido(palavra)) || /^\p{Ll}{2,}ei$/u.test(palavra);
