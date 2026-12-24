import type { Pagina, Trecho } from '../leitura/tipos';

const SVG = 'http://www.w3.org/2000/svg';
const criar = <K extends keyof SVGElementTagNameMap>(nome: K, classe: string) => {
  const no = document.createElementNS(SVG, nome);
  no.setAttribute('class', classe);
  return no;
};

interface Passo {
  trecho: Trecho;
  /** Distância percorrida quando o olho termina este trecho. */
  fim: number;
}

/** O caminho do olho do robô por cima do currículo, na ordem em que ele leu. */
export class Caminho {
  readonly folhas: SVGSVGElement[];
  private linhas: {
    linha: SVGPathElement;
    olho: SVGCircleElement;
    passos: Passo[];
    pontos: [number, number][];
    total: number;
  }[] = [];
  private quadro = 0;

  constructor(paginas: Pagina[]) {
    this.folhas = paginas.map(({ largura, altura }) => {
      const folha = criar('svg', 'caminho');
      folha.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
      folha.setAttribute('aria-hidden', 'true');
      return folha;
    });
  }

  tracar(trechos: Trecho[]) {
    cancelAnimationFrame(this.quadro);
    this.linhas = this.folhas.map((folha, pagina) => {
      const pontos: [number, number][] = [];
      const passos: Passo[] = [];
      let total = 0;
      const andar = (x: number, y: number) => {
        const antes = pontos.at(-1);
        if (antes) total += Math.hypot(x - antes[0], y - antes[1]);
        pontos.push([x, y]);
      };
      for (const trecho of trechos.filter((t) => t.pagina === pagina)) {
        const base = trecho.y + trecho.altura + 2;
        andar(trecho.x, base);
        andar(trecho.x + trecho.largura, base);
        passos.push({ trecho, fim: total });
      }
      const linha = criar('path', 'rastro');
      linha.setAttribute('d', pontos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''));
      linha.style.strokeDasharray = `${total} ${total}`;
      const olho = criar('circle', 'olho');
      olho.setAttribute('r', '5');
      folha.replaceChildren(criar('g', 'marcas'), linha, olho);
      return { linha, olho, passos, pontos, total };
    });
  }

  /** Anda pelo caminho inteiro e avisa a cada trecho lido. Sem animação, mostra o fim direto. */
  andar(duracao: number, aoLer: (trecho: Trecho) => void): Promise<void> {
    cancelAnimationFrame(this.quadro);
    const tudo = this.linhas.reduce((soma, l) => soma + l.total, 0);
    const avisados = this.linhas.map(() => 0);

    const mostrar = (distancia: number) => {
      let resto = distancia;
      this.linhas.forEach((l, i) => {
        const aqui = Math.max(0, Math.min(l.total, resto));
        resto -= l.total;
        l.linha.style.strokeDashoffset = String(l.total - aqui);
        const [x, y] = ponto(l.pontos, aqui);
        l.olho.setAttribute('cx', String(x));
        l.olho.setAttribute('cy', String(y));
        l.olho.style.opacity = aqui > 0 && aqui < l.total ? '1' : '0';
        while (avisados[i]! < l.passos.length && l.passos[avisados[i]!]!.fim <= aqui + 0.01) {
          aoLer(l.passos[avisados[i]!]!.trecho);
          avisados[i]!++;
        }
      });
    };

    if (duracao <= 0 || tudo === 0) {
      mostrar(tudo);
      return Promise.resolve();
    }
    return new Promise((pronto) => {
      const inicio = performance.now();
      const passo = (agora: number) => {
        const parte = Math.min(1, (agora - inicio) / duracao);
        mostrar(tudo * parte);
        if (parte < 1) this.quadro = requestAnimationFrame(passo);
        else pronto();
      };
      this.quadro = requestAnimationFrame(passo);
    });
  }

  marcar(trechos: Trecho[]) {
    this.folhas.forEach((folha, pagina) => {
      const grupo = folha.querySelector('.marcas');
      grupo?.replaceChildren(
        ...trechos
          .filter((t) => t.pagina === pagina)
          .map((t) => {
            const caixa = criar('rect', 'marca-texto');
            caixa.setAttribute('x', String(t.x - 4));
            caixa.setAttribute('y', String(t.y - 3));
            caixa.setAttribute('width', String(t.largura + 8));
            caixa.setAttribute('height', String(t.altura + 7));
            caixa.setAttribute('rx', '2');
            return caixa;
          }),
      );
      folha.classList.toggle('com-marca', trechos.length > 0);
    });
  }

  parar() {
    cancelAnimationFrame(this.quadro);
  }
}

function ponto(pontos: [number, number][], distancia: number): [number, number] {
  let resto = distancia;
  for (let i = 1; i < pontos.length; i++) {
    const [ax, ay] = pontos[i - 1]!;
    const [bx, by] = pontos[i]!;
    const lado = Math.hypot(bx - ax, by - ay);
    if (resto <= lado) {
      const parte = lado ? resto / lado : 0;
      return [ax + (bx - ax) * parte, ay + (by - ay) * parte];
    }
    resto -= lado;
  }
  return pontos.at(-1) ?? [0, 0];
}
