import { describe, expect, it } from 'vitest';
import { analisar } from '../src/analise';
import { tirarCliches } from '../src/analise/cliches';
import { acharPeriodos } from '../src/analise/datas';
import { acharErros } from '../src/analise/ortografia';
import { emTexto, reescrever } from '../src/analise/reescrever';
import { acharPedidos, comparar, VAGA_DE_EXEMPLO } from '../src/analise/vaga';
import { noPresente } from '../src/analise/verbos';
import exemplo from '../src/exemplo.json';
import type { Leitura, Trecho } from '../src/leitura/tipos';

/** Uma página de uma coluna só. Linha que começa com # é título. */
function pagina(texto: string): Leitura {
  const trechos: Trecho[] = texto
    .trim()
    .split('\n')
    .map((linha, i) => {
      const titulo = linha.startsWith('# ');
      const altura = i === 0 ? 20 : titulo ? 13 : 10;
      const limpa = linha.replace('# ', '');
      return { texto: limpa, pagina: 0, x: 40, y: 40 + i * 20 + (titulo ? 6 : 0), largura: limpa.length * 5, altura };
    });
  return { paginas: [{ largura: 595, altura: 842 }], trechos, links: [] };
}

const fraco = pagina(`
Curriculum Vitae
Nome: João Batista da Silva
Rua das Acácias, 145, Jardim Brasil, São Paulo, CEP 02200-000
Casado, 34 anos, 2 filhos
CPF: 111.222.333-44
Tel: (11) 98888-7777
E-mail: gatinho_zl@exemplo.com.br
# Objetivo
Busco uma oportunidade em uma empresa onde eu possa crescer profissionalmente.
# Formação
Ensino médio completo, 2009
# Experiência
Mercado Dois Irmãos
2011 a 2014
Responsável pela reposição de mercadorias e limpeza do setor.
Transportadora Rota Leste
2019 até hoje
Recebimento e conferencia de mercadorias.
# Qualificações
Pessoa proativa e dinâmica.
Pacote Office
Inglês
`);

const bom = pagina(`
Renata Lopes Aguiar
Recife, PE, (81) 97777-1234, renata.aguiar@exemplo.com.br, linkedin.com/in/renataaguiar
# Experiência
Desenvolvedora pleno, Banco Coral
03/2023 a atual
Reduzi o tempo de resposta da API de pagamentos de 900 ms para 210 ms com cache em Redis.
Migrei 14 serviços de Java 8 para Java 21 sem parada.
Desenvolvedora júnior, Loja Maré
01/2020 a 02/2023
Criei o módulo de entregas usado por 230 lojas.
Escrevi a integração com três transportadoras.
Desenhei com o time de dados o painel que acompanha 40 mil entregas por dia.
Atendi 12 chamados por semana durante o plantão, com resposta em até 15 minutos.
# Formação
Ciência da Computação, Universidade do Capibaribe, 2016 a 2020
# Habilidades
Java, Spring Boot, PostgreSQL, Redis, Docker
# Idiomas
Inglês avançado
`);

const nova = (frase: string) => {
  const troca = reescrever(frase);
  return troca && emTexto(troca.partes);
};

describe('reescrever', () => {
  it.each([
    ['Recebimento e conferência de mercadorias', 'Recebi e conferi mercadorias, cerca de [quantos] itens por dia.'],
    ['Responsável pela reposição de mercadorias e limpeza do setor', 'Repus mercadorias, cerca de [quantos] itens por dia, e limpei o setor.'],
    ['Controle de 6 mil itens no SAP', 'Controlei 6 mil itens no SAP.'],
    ['Triagem de pacientes', 'Fiz triagem de pacientes, cerca de [quantos] por dia.'],
    ['Apoio à equipe médica em emergências', 'Ajudei a equipe médica em emergências, [fazendo o quê].'],
  ])('%s', (antes, depois) => {
    expect(nova(antes)).toBe(depois);
  }); // prettier-ignore

  it.each([
    ['Gestão da equipe de vendas e do planejamento comercial', 'Gerencio a equipe de vendas, com [quantas] pessoas, e o planejamento comercial.'],
    ['Treinamento de novos vendedores', 'Treino [quantos] novos vendedores.'],
    ['Redução de custos com frete', 'Reduzi custos com frete, de [quanto era] para [quanto ficou].'],
  ])('no trabalho atual, %s', (antes, depois) => {
    expect(emTexto(reescrever(antes, true)!.partes)).toBe(depois);
  }); // prettier-ignore

  it('conjuga no presente', () => {
    const verbos = 'conferir corrigir distribuir repor abastecer manusear fazer conduzir manter'.split(' ');
    expect(verbos.map(noPresente).join(' ')).toBe('confiro corrijo distribuo reponho abasteço manuseio faço conduzo mantenho');
  });

  it('frase comprida avisa o que ficou de fora', () => {
    const longa =
      'Responsável pelo treinamento de novos vendedores e pela abertura de novas praças na região Sul do país, incluindo a definição de metas e a política de preços';
    expect(reescrever(longa)?.sobra).toBe('a definição de metas e a política de preços');
  });

  it('não mexe no que já conta o que a pessoa fez', () => {
    expect(nova('Reduzi o atraso das entregas de 11% para 4%')).toBeUndefined();
    expect(nova('Treino os vendedores novos na primeira semana')).toBeUndefined();
    expect(nova('Cadastro clientes no sistema')).toBeUndefined();
    expect(nova('Criei o módulo de entregas usado por 230 lojas')).toBeUndefined();
  });

  it('não inventa número: o que não está escrito vira espaço para preencher', () => {
    expect(nova('Atendimento ao público')).toMatch(/\[/);
    expect(nova('Atendimento ao público')).not.toMatch(/\d/);
  });
});

describe('analisar', () => {
  const { mudancas } = analisar(fraco);
  const por = (id: string) => mudancas.find((m) => m.id === id);

  it('acha o que um currículo fraco tem para mudar', () => {
    const esperadas = ['documento', 'titulo', 'cronologia', 'fraca', 'escrita', 'objetivo', 'cliche', 'pessoais', 'idioma', 'emailSemNome', 'semMes']; // prettier-ignore
    expect(mudancas.map((m) => m.id)).toEqual(expect.arrayContaining(esperadas));
  });

  it('número de documento vem primeiro e e-mail de apelido vem no fim', () => {
    const ordem = mudancas.map((m) => m.id);
    expect(ordem[0]).toBe('documento');
    expect(ordem.indexOf('emailSemNome')).toBeGreaterThan(ordem.indexOf('fraca'));
  });

  it('mostra a frase da própria pessoa e onde ela está', () => {
    const fraca = por('fraca')!;
    expect(fraca.troca?.antes).toBe('Responsável pela reposição de mercadorias e limpeza do setor.');
    expect(fraca.trechos[0]?.texto).toBe(fraca.troca?.antes);
  });

  it('frase que é só clichê sai inteira', () => {
    const { antes, risca } = por('cliche')!.troca!;
    expect(antes).toBe('Pessoa proativa e dinâmica.');
    expect(risca).toBeUndefined();
  });

  it.each([
    [
      'Técnica de enfermagem dedicada e com facilidade de aprender.',
      ['dedicada', 'facilidade de aprender'],
      'Técnica de enfermagem.',
    ],
    [
      'Vendedora com experiência em calçados, proativa e dinâmica',
      ['proativa', 'dinâmica'],
      'Vendedora com experiência em calçados.',
    ],
    ['Sou uma pessoa dinâmica, comunicativa e organizada.', ['dinâmica', 'comunicativa', 'organizada'], ''],
    ['Técnica com facilidade de aprender e cuidar de pessoas.', ['facilidade de aprender'], undefined],
  ])('do clichê sai só a palavra, e a emenda não fica torta: %s', (frase, palavras, esperada) => {
    expect(tirarCliches(frase, palavras)).toBe(esperada);
  });

  it('não sugere um endereço de e-mail pronto, que pode ser de outra pessoa', () => {
    expect(por('emailSemNome')!.troca!.depois.filter((p) => typeof p === 'string')).toEqual(['@']);
  });

  it('currículo bom não recebe conselho', () => {
    const { mudancas: nenhuma, acertos } = analisar(bom);
    expect(nenhuma.map((m) => m.id)).toEqual([]);
    expect(acertos).toContain('Nome, e-mail e telefone chegam inteiros.');
  });

  it('o exemplo do site mistura leitura e conteúdo', () => {
    expect(analisar(exemplo).mudancas.map((m) => m.id)).toEqual(['email', 'telefone', 'nome', 'ordem', 'soletrado', 'fraca', 'semMes', 'linkedin']); // prettier-ignore
  });

  it('foto não ganha conselho de texto', () => {
    expect(analisar({ ...fraco, trechos: [] }).mudancas.map((m) => m.id)).toEqual(['foto']);
  });

  it('em outra língua só a leitura é conferida', () => {
    const ingles = pagina(`
Laura Mendes
laura.mendes@example.com, (11) 90000-1234
# Experience
Responsible for the reports and the dashboards of the sales team
Worked with the finance team in the planning of the year
# Education
Business Administration, University of the South
`);
    expect(analisar(ingles).mudancas).toEqual([]);
  });
});

describe('datas e escrita', () => {
  it('lê os jeitos comuns de escrever um período', () => {
    const lidas = ['03/2020 a 05/2023', 'Mar/2026 – Atual', 'janeiro de 2019 até hoje', '2011 a 2014'];
    for (const texto of lidas)
      expect(acharPeriodos([{ texto, pagina: 0, x: 0, y: 0, largura: 50, altura: 10 }]), texto).toHaveLength(1);
  });

  it('corrige palavra sem acento e deixa a certa em paz', () => {
    expect(acharErros('Experiencia em logística')).toHaveLength(1);
    expect(acharErros('Experiência em logística')).toHaveLength(0);
    expect(acharErros('Secretaria Municipal de Educação')).toHaveLength(0);
  });
});

describe('comparar com a vaga', () => {
  const nomes = (vaga: string) => acharPedidos(vaga).map((p) => p.nome);

  it('acha ferramenta, sigla e o que vem depois de "experiência com"', () => {
    expect(nomes('Requisitos: experiência com roteirização e gestão de frota. Domínio de Excel. Conhecimento em NR-20.')).toEqual(
      ['Roteirização', 'Gestão de frota', 'Excel', 'NR-20'],
    );
  });

  it('salário e benefício não são requisito', () => {
    expect(nomes('Requisitos:\nExcel\nBenefícios:\nCurso de inglês\nPlano de saúde\nPLR')).toEqual(['Excel']);
  });

  it('título de parte da vaga não é requisito, e o nome sai inteiro', () => {
    const vaga =
      'Requisitos: Curso técnico em enfermagem completo, COREN ativo e CNH B. Experiência mínima de 6 meses em pronto atendimento. Diferenciais: BLS.';
    expect(nomes(vaga)).toEqual(['Curso técnico em enfermagem', 'COREN', 'CNH B', 'Pronto atendimento', 'BLS']);
  });

  it('jeito de ser e tarefa solta não viram requisito', () => {
    const vaga =
      'Experiência com vendas e que goste de resolver problemas. Prática em trabalhar em squad. Conhecimento de escrever bem. Conhecimento em facilidade com números.';
    expect(nomes(vaga)).toEqual(['Vendas']);
  });

  it('cada pedido vai para o lugar certo do currículo', () => {
    const lugares = acharPedidos('Requisitos: MBA, UTI, Excel e conhecimento em BPO').map((p) => [p.nome, p.lugar]);
    expect(lugares).toEqual([['MBA', 'formacao'], ['UTI', 'setor'], ['Excel', 'habilidades'], ['BPO', 'experiencia']]); // prettier-ignore
  });

  it('nível menor do que a vaga pede não conta como "já tem"', () => {
    const { tem, abaixo } = comparar('Inglês intermediário\nExcel avançado', 'Inglês: básico\nExcel avançado');
    expect(tem.map((p) => p.nome)).toEqual(['Excel']);
    expect(abaixo).toEqual([{ nome: 'Inglês', pede: 'intermediário', diz: 'básico' }]);
  });

  it('palavras soltas pelo currículo não provam o pedido', () => {
    const vaga = 'Experiência com triagem neonatal';
    expect(comparar(vaga, 'Triagem de pacientes. Curso de cuidado neonatal.').tem).toEqual([]);
    expect(comparar(vaga, 'Fiz triagem neonatal por dois anos.').tem).toHaveLength(1);
  });

  it('Node.js não vira JavaScript', () => {
    expect(nomes('Requisitos: Node.js')).toEqual(['Node.js']);
  });

  it('separa o que o currículo diz do que ele não diz', () => {
    const texto = 'Coordenei a logística e o inventário. Excel, SAP e Power BI. Inglês intermediário. Faculdade Central.';
    const { tem, falta } = comparar(VAGA_DE_EXEMPLO, texto);
    expect(tem.map((p) => p.nome)).toEqual(
      expect.arrayContaining(['Logística', 'Inventário', 'Excel', 'SAP', 'Ensino superior']),
    );
    expect(falta.map((p) => p.nome)).toEqual(expect.arrayContaining(['Roteirização', 'WMS']));
    expect(falta.find((p) => p.nome === 'WMS')?.lugar).toBe('habilidades');
  });

  it('entende a mesma palavra escrita de outro jeito', () => {
    expect(comparar('Requisitos: experiência com roteirização', 'Roteirizei as entregas').falta).toEqual([]);
  });
});
