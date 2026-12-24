import { acharProblemas } from '../leitura/problemas';
import type { Leitura, Problema, Trecho } from '../leitura/tipos';
import { acharAcertos, acharMelhorias } from './conteudo';

export { emPortugues } from './conteudo';

/** Do que mais pesa para o que menos pesa. Primeiro o que impede a leitura, depois o que convence quem lê. */
const ORDEM = [
  'foto', 'fonte', 'documento', 'email', 'telefone', 'nome', 'titulo', 'ordem', 'soletrado', 'escondido', 'semData', 'cronologia',
  'fraca', 'escrita', 'secoes', 'colunas', 'numeros', 'objetivo', 'cliche', 'bloco', 'pessoais', 'icones', 'tamanho',
  'ferramentas', 'idioma', 'emailSemNome', 'semMes', 'linkedin',
]; // prettier-ignore

export interface Analise {
  mudancas: Problema[];
  acertos: string[];
}

export function analisar(leitura: Leitura, invisiveis: Trecho[] = []): Analise {
  const daLeitura = acharProblemas(leitura, invisiveis);
  const semLeitura = daLeitura.some((p) => p.id === 'foto' || p.id === 'fonte');
  const mudancas = [...daLeitura, ...(semLeitura ? [] : acharMelhorias(leitura))];
  mudancas.sort((a, b) => ORDEM.indexOf(a.id) - ORDEM.indexOf(b.id));
  return { mudancas, acertos: acharAcertos(leitura, mudancas) };
}
