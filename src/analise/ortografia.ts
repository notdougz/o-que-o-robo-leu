/** Palavras de currículo que só existem com acento. Quem fica de fora é porque sem acento também é palavra ("pratica", "analise"). */
const CERTAS = `experiência experiências formação informações informação gestão técnico técnica técnicos técnicas básico intermediário avançado inglês
português francês logística estágio estagiário estagiária período liderança comunicação negociação organização produção administração
informática responsável relatório relatórios serviço serviços área áreas graduação pós-graduação educação competências conclusão instituição
universitário auxílio usuários usuário funcionários funcionário horário comércio escritório secretário secretária acadêmico acadêmica
manutenção instalação criação elaboração coordenação supervisão operação seleção integração implantação implementação execução avaliação
programação automação comunicações reuniões atenção função funções atribuições qualificação qualificações certificação certificações
mecânico mecânica elétrica elétrico eletrônica eletrônico farmácia estatística matemática pedagógico pedagógica jurídico jurídica
contábil móveis veículos veículo máquinas máquina público matrícula currículo título sênior júnior fluência
dinâmico dinâmica proatividade disponível início término último últimos médio telefônico telefônica bancária bancário tributário
orçamento orçamentos preço preços licença conferência agência eficiência prevenção segurança solução soluções inovação satisfação
sólida sólido fácil rápido rápida possível também através além após até não são voluntário voluntária domínio raciocínio lógico lógica
código códigos módulo módulos método métodos tecnológico científico clínica clínico saúde família próprio próprios débito cartão cartões
caminhão caminhões avaliações ações decisão decisões revisão padrão padrões visão missão pressão expressão impressão versão
satisfatório necessário necessários diário diária diárias farmacêutico farmacêutica obrigatório acessível flexível`;

/** Troca de letra que o corretor às vezes deixa passar. */
const ERRADAS: Record<string, string> = {
  concerteza: 'com certeza',
  menas: 'menos',
  seje: 'seja',
  atravez: 'através',
  atravéz: 'através',
  previlégio: 'privilégio',
  excessão: 'exceção',
  excelencia: 'excelência',
  impecilho: 'empecilho',
  disponibilidadde: 'disponibilidade',
  gerênciar: 'gerenciar',
  gerenciamneto: 'gerenciamento',
  atendimeto: 'atendimento',
  desenvolvimeto: 'desenvolvimento',
  profisional: 'profissional',
  proficional: 'profissional',
  proficionais: 'profissionais',
  conhecimeto: 'conhecimento',
  adiministrativo: 'administrativo',
  admnistrativo: 'administrativo',
  adiministração: 'administração',
  equipamemtos: 'equipamentos',
  relacionamneto: 'relacionamento',
  comprometimeto: 'comprometimento',
  responsavél: 'responsável',
};

const pelar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SEM_ACENTO = new Map(
  CERTAS.split(/\s+/)
    .filter((c) => pelar(c) !== c)
    .map((certa) => [pelar(certa), certa]),
);

export interface Correcao {
  errada: string;
  certa: string;
}

const comoEstava = (certa: string, original: string) =>
  original === original.toUpperCase() && original.length > 1
    ? certa.toLocaleUpperCase('pt-BR')
    : /^\p{Lu}/u.test(original)
      ? certa.charAt(0).toLocaleUpperCase('pt-BR') + certa.slice(1)
      : certa;

export function acharErros(texto: string): Correcao[] {
  const semEnderecos = texto.replace(/\S*(@|:\/\/|www\.|\.com|\.br|linkedin|github)\S*/gi, ' ');
  const achadas = new Map<string, Correcao>();
  for (const [palavra] of semEnderecos.matchAll(/\p{L}+(?:-\p{L}+)*/gu)) {
    const chave = palavra.toLocaleLowerCase('pt-BR').normalize('NFC');
    const certa = SEM_ACENTO.get(chave) ?? ERRADAS[chave];
    if (certa && !achadas.has(chave)) achadas.set(chave, { errada: palavra, certa: comoEstava(certa, palavra) });
  }
  return [...achadas.values()];
}
