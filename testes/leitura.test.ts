import { describe, expect, it } from 'vitest';
import { juntarPedacos, linhaPorLinha } from '../src/leitura/juntar';
import { acharNome, acharProblemas, contatosLidos, saltosParaCima } from '../src/leitura/problemas';
import type { Leitura, Trecho } from '../src/leitura/tipos';

const t = (texto: string, x: number, y: number, altura = 10, pagina = 0): Trecho => ({
  texto,
  x,
  y,
  altura,
  pagina,
  largura: texto.length * altura * 0.5,
});
const folha = (trechos: Trecho[], links: string[] = []): Leitura => ({
  paginas: [{ largura: 595, altura: 842 }],
  trechos,
  links,
});
const ids = (leitura: Leitura, invisiveis: Trecho[] = []) => acharProblemas(leitura, invisiveis).map((p) => p.id);

const certo = [
  t('Marina Duarte', 40, 40, 24),
  t('marina@exemplo.com.br', 40, 80),
  t('(11) 90000-1234', 40, 95),
  t('Experiência', 40, 130, 13),
  t('Coordenadora de logística na Transportes Serra Azul', 40, 150),
  t('Formação', 40, 200, 13),
  t('Tecnologia em Logística', 40, 220),
];

describe('juntar pedaços', () => {
  it('cola letras vizinhas e respeita o espaço', () => {
    const pedacos = [t('Exp', 40, 50), t('eriência', 55, 50), t(' ', 95, 50), t('total', 100, 50)];
    expect(juntarPedacos(pedacos).map((p) => p.texto)).toEqual(['Experiência total']);
  });

  it('título com letra espaçada chega soletrado', () => {
    const letras = [...'FORMAÇÃO'].map((letra, i) => t(letra, 40 + i * 12, 50));
    expect(juntarPedacos(letras)[0]?.texto).toBe('F O R M A Ç Ã O');
  });

  it('não junta colunas diferentes', () => {
    expect(juntarPedacos([t('Excel', 40, 50), t('Analista', 300, 50)])).toHaveLength(2);
  });

  it('linha por linha atravessa as colunas', () => {
    const trechos = [t('Excel', 40, 50), t('Power BI', 40, 70), t('Analista', 300, 50)];
    expect(linhaPorLinha(trechos).map((p) => p.texto)).toEqual(['Excel', 'Analista', 'Power BI']);
  });
});

describe('problemas', () => {
  it('currículo simples passa limpo', () => {
    expect(ids(folha(certo))).toEqual([]);
  });

  it('PDF sem letra é foto, e só isso é avisado', () => {
    expect(ids(folha([]))).toEqual(['foto']);
  });

  it('contato que virou desenho some', () => {
    const semContato = certo.filter((c) => !/@|\(11\)/.test(c.texto));
    expect(ids(folha(semContato))).toEqual(['email', 'telefone']);
  });

  it('e-mail que só existe como link é explicado', () => {
    const semEmail = certo.filter((c) => !c.texto.includes('@'));
    expect(acharProblemas(folha(semEmail, ['mailto:marina@exemplo.com.br']))[0]?.detalhe).toContain('link');
  });

  it.each(['11 90000-1234', '(11)90000-1234', '+55 11 90000 1234', '11900001234', '(21) 2345-6789'])(
    'reconhece o telefone %s',
    (numero) => {
      expect(contatosLidos([t(numero, 0, 0)]).telefone).toBe(numero);
    },
  );

  it('ano e CEP não são telefone', () => {
    expect(contatosLidos([t('2019 a 2022', 0, 0), t('07000-000', 0, 20)]).telefone).toBeUndefined();
  });

  it('título soletrado não é contado de novo como seção que falta', () => {
    const soletrado = certo.map((c) => (c.texto === 'Formação' ? { ...c, texto: 'F O R M A Ç Ã O' } : c));
    expect(ids(folha(soletrado))).toEqual(['soletrado']);
  });

  it('nome guardado no fim do arquivo é avisado', () => {
    const [nome, ...resto] = certo;
    const leitura = folha([...resto, nome!]);
    expect(acharNome(leitura.trechos)?.texto).toBe('Marina Duarte');
    expect(ids(leitura)).toContain('nome');
  });

  it('duas colunas em ordem não são embaralhadas, blocos trocados são', () => {
    const esquerda = [100, 300, 500, 700].map((y) => t('Habilidade qualquer', 40, y));
    const direita = [100, 300, 500, 700].map((y) => t('Cargo na empresa', 300, y));
    expect(saltosParaCima(folha([...esquerda, ...direita]))).toBe(1);
    const trocado = [direita[3], esquerda[0], direita[2], esquerda[1], direita[1], esquerda[3], direita[0]] as Trecho[];
    expect(ids(folha([...certo, ...trocado]))).toContain('ordem');
  });

  it('data à direita do cargo não é coluna', () => {
    const cargos = [250, 280, 310, 340, 370, 400].flatMap((y) => [t('Analista de logística', 40, y), t('2019 a 2022', 480, y)]);
    expect(ids(folha([...certo, ...cargos]))).toEqual([]);
  });

  it('ícone de fonte é apontado', () => {
    expect(ids(folha([...certo, t('\uE0B0 Guarulhos', 40, 240)]))).toEqual(['icones']);
  });

  it('texto escondido é apontado', () => {
    const fantasma = t('python java liderança sap', 40, 800, 1);
    expect(ids(folha([...certo, fantasma]), [fantasma])).toEqual(['escondido']);
  });
});
