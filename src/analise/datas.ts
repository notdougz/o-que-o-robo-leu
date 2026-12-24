import type { Trecho } from '../leitura/tipos';
import { semAcento } from './frases';

export interface Periodo {
  /** Meses contados desde o ano zero, para comparar. */
  inicio: number;
  fim: number;
  temMes: boolean;
  texto: string;
  trecho: Trecho;
}

const MESES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');
const MES = String.raw`(?:(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?|(?:0?[1-9]|1[0-2])(?=\s?[\/.\-]))`;
const DATA = String.raw`(?:(${MES})\s*(?:[\/.\-]|de)?\s*)?((?:19|20)\d{2})`;
const HOJE = String.raw`(?:o\s+)?(?:atual(?:mente)?|hoje|presente|momento|agora|cursando|em andamento)`;
const PERIODO = new RegExp(String.raw`(?<!\d)${DATA}\s*(?:a|ate(?:\s+o)?|-|–|—|\/)\s*(?:${DATA}|(${HOJE}))(?!\d)`, 'g');

const numeroDoMes = (mes: string | undefined, padrao: number) => {
  if (!mes) return padrao;
  const n = Number.parseInt(mes, 10);
  return Number.isNaN(n) ? Math.max(0, MESES.indexOf(mes.slice(0, 3))) : n - 1;
};

export function acharPeriodos(trechos: Trecho[]): Periodo[] {
  return trechos.flatMap((trecho) =>
    [...semAcento(trecho.texto).matchAll(PERIODO)].map((m) => {
      const [texto, mesA, anoA, mesB, anoB] = m;
      return {
        inicio: Number(anoA) * 12 + numeroDoMes(mesA, 0),
        fim: anoB ? Number(anoB) * 12 + numeroDoMes(mesB, 11) : Infinity,
        temMes: Boolean(mesA),
        texto: trecho.texto.slice(m.index, m.index + texto.length),
        trecho,
      };
    }),
  );
}
