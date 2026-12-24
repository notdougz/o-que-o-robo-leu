# O que o robô leu

Solte o PDF do seu currículo. O robô mostra o que o sistema da vaga consegue ler e o que mudar, uma coisa por vez, com a frase pronta.

**[curriculo.techdoug.com](https://curriculo.techdoug.com)**, grátis e sem cadastro. O arquivo não sai do seu aparelho.

![À esquerda, uma frase fraca do currículo e a mesma frase reescrita, com um espaço para o número. À direita, o currículo com a frase marcada](docs/tela.png)

## A dor

Você manda dezenas de currículos e ninguém responde. Muitas empresas usam um sistema que tira o texto do PDF antes de uma pessoa abrir, e um currículo lindo pode chegar lá sem telefone, com os cargos fora de ordem e com o título "E X P E R I Ê N C I A" lido letra por letra. Quem mandou nunca fica sabendo.

E quando chega inteiro, muito currículo diz "responsável por" e "pessoa proativa", igual a todos os outros.

## Como usar

1. Solte o PDF. O robô lê e põe as mudanças em ordem, da mais importante para a menos importante.
2. Em cada mudança, veja como está, como pode ficar e onde isso está no currículo. O que só você sabe, como o número de pedidos por dia, vira um espaço para preencher.
3. Copie a frase e cole no seu arquivo.
4. Se tiver uma vaga em vista, cole o texto dela. O site mostra o que a vaga pede e o seu currículo não diz. Marque só o que for verdade e copie as linhas prontas.

## O que ele muda nas frases

| No currículo                          | O conselho                                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| "Recebimento de mercadorias"          | "Recebi mercadorias, cerca de [quantos] itens por dia."                                              |
| "Responsável pelo estoque"            | Um verbo no lugar de "responsável"                                                                   |
| "Participação em reuniões"            | Qual foi a sua parte                                                                                 |
| "Pessoa proativa e dinâmica"          | Uma situação que mostre isso                                                                         |
| Objetivo que serve para qualquer vaga | O cargo, a experiência e o melhor resultado                                                          |
| CPF, estado civil, idade              | Tirar                                                                                                |
| Trabalho antigo em cima, data sem mês | A ordem e a data que a [Gupy](https://www.gupy.io/blog-do-emprego/boas-praticas-curriculo-gupy) pede |
| Palavra sem acento                    | A palavra certa                                                                                      |

São regras escritas à mão, sem inteligência artificial. Por isso é grátis, funciona sem internet e nunca inventa um número por você.

## O que se perde na leitura

| Aviso                               | Por que acontece                                            |
| ----------------------------------- | ----------------------------------------------------------- |
| Seu currículo é uma foto            | PDF de scanner, de print ou achatado: não tem letra nenhuma |
| E-mail ou telefone sumiu            | O texto virou desenho ou só existe como link                |
| O nome não é a primeira coisa lida  | O editor guarda os blocos na ordem em que foram criados     |
| A ordem está embaralhada            | O mesmo motivo, no resto da página                          |
| Título lido letra por letra         | Espaçamento entre letras                                    |
| Ícone virou lixo, fonte vira código | Letra sem a tabela que diz qual caractere ela é             |
| Texto escondido                     | Letra da cor do fundo ou minúscula                          |
| Colunas misturadas                  | Alguns sistemas leem a página de um lado ao outro           |

Não tem nota. Nenhum site sabe a nota que a empresa dá, então aqui ela não é inventada.

## O que ele não faz

A comparação com a vaga é de palavras. Ela não prevê se você passa, e ignora horário, salário e benefício. Os conselhos de texto são para currículo em português. Em outra língua, o site confere só a leitura.

Também não imita um sistema específico. Cada um tem o seu leitor, e alguns são melhores do que outros. O site usa as duas formas mais simples de tirar texto de um PDF: na ordem do arquivo e linha por linha.

## Como a privacidade é garantida

- Não existe servidor. O site é um conjunto de arquivos prontos e quem lê o PDF é o navegador.
- A política de segurança da página (`connect-src 'self'`) faz o navegador recusar qualquer envio para outro endereço.
- [Um teste](testes/pagina.e2e.ts) desliga a internet, abre um currículo e confere que ele é lido do mesmo jeito, sem nenhum pedido de rede.

## Rodar no seu computador

```bash
npm install
npm run dev
```

`npm test` roda os testes do leitor e dos conselhos, e `npm run e2e` abre a página de verdade. O currículo de exemplo é de uma pessoa inventada e nasce de `npm run exemplo`.

## Por dentro

- [`src/leitura/pdf.ts`](src/leitura/pdf.ts) abre o arquivo com o [PDF.js](https://mozilla.github.io/pdf.js/) e guarda onde cada letra está.
- [`src/leitura/juntar.ts`](src/leitura/juntar.ts) junta os pedaços sem mudar a ordem do arquivo.
- [`src/leitura/problemas.ts`](src/leitura/problemas.ts) procura o que se perdeu. São funções puras, fáceis de testar e de melhorar.
- [`src/analise/`](src/analise) reescreve as frases, compara com a vaga e decide o que vem primeiro. Verbo novo, ferramenta nova ou clichê novo é uma linha em uma lista.
- [`src/ui/caminho.ts`](src/ui/caminho.ts) desenha o caminho do olho do robô.

Achou um currículo que ele lê errado? [Abra uma issue](https://github.com/notdougz/o-que-o-robo-leu/issues) contando o que apareceu, sem mandar o currículo.

Licença MIT.
