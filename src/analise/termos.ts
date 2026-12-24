import { semAcento } from './frases';

/** Cada linha: o nome que aparece na tela e, depois das barras, outros jeitos de escrever a mesma coisa. */
const FERRAMENTAS = `
Excel | planilhas eletrônicas
Word
PowerPoint | power point
Pacote Office | microsoft office | ms office | office 365 | microsoft 365
Google Planilhas | google sheets
Google Workspace | g suite
Power BI | powerbi
Tableau | Looker | Looker Studio | Metabase | Qlik
SAP | sap r/3 | sap hana | s/4hana
TOTVS | Protheus | Datasul
Oracle | Senior Sistemas | Omie | Bling | Conta Azul | Sankhya | Tiny
Salesforce | HubSpot | Pipedrive | RD Station | CRM
Zendesk | Freshdesk | Movidesk | GLPI | ServiceNow
Jira | Trello | Asana | Notion | Slack | Microsoft Teams | MS Project
Photoshop | Illustrator | InDesign | CorelDRAW | Canva | Figma | Premiere | After Effects
AutoCAD | SolidWorks | Revit | SketchUp | Inventor
Google Ads | Meta Ads | Google Analytics | Google Tag Manager | SEO | Mailchimp
WordPress | Shopify | VTEX
WMS | TMS | ERP | PDV
JavaScript | js
TypeScript
React | reactjs | react.js
React Native
Next.js | nextjs
Node.js | nodejs | node
Angular | Vue | HTML | CSS | Tailwind | Sass
Java
Spring Boot | spring
Python | Django | FastAPI | Flask | pandas
PHP | Laravel | Ruby on Rails | Go | Rust | Kotlin | Swift | Flutter | Delphi
C# | csharp
.NET | dotnet | asp.net
C++
SQL | T-SQL | PL/SQL
PostgreSQL | postgres
MySQL | SQL Server | MongoDB | Redis | Firebase | Supabase
AWS | amazon web services
Azure
Google Cloud | gcp
Docker | Kubernetes | Terraform | Linux | Git | GitHub | GitLab | Jenkins
CI/CD | integração contínua
API REST | apis rest | rest api | restful
GraphQL | RabbitMQ | Kafka | Power Automate | Zapier | n8n | VBA
Machine Learning | aprendizado de máquina
Inteligência artificial | ia generativa | llm | llms
`;

const IDIOMAS = `
Inglês | english
Espanhol | spanish
Francês | french
Libras
`;

const ESTUDOS = `
Ensino médio | segundo grau
Ensino superior | graduação | superior completo | faculdade | universidade | centro universitário | bacharelado | licenciatura | tecnólogo
Curso técnico | técnico em
Pós-graduação | pós graduação | pós-graduado | pós-graduada
MBA
Mestrado | Doutorado
`;

const REGISTROS = `
CNH | carteira de habilitação | habilitação categoria
NR-10 | nr10
NR-11 | nr11
NR-12 | nr12
NR-33 | nr33
NR-35 | nr35
COREN | CREA | CRC | CRM médico | CRO | CREF | OAB | CRECI
BLS | ACLS
`;

/** Conhecimentos que a pessoa mostra contando o que fez no trabalho. */
const SABERES = `
Empilhadeira
Primeiros socorros
Atendimento ao cliente | atendimento a clientes | atender clientes | atendi clientes | atendimento ao público | atendimento de clientes
Vendas
Pós-venda | pós-vendas
Prospecção
Negociação
Fluxo de caixa
Contas a pagar | contas a pagar e receber
Contas a receber
Conciliação bancária
Emissão de notas fiscais | nota fiscal | notas fiscais | nf-e | nfe
Folha de pagamento
Departamento pessoal
Recrutamento e seleção | recrutamento
Legislação trabalhista
eSocial
Faturamento
Orçamento | orçamentos
Controle de estoque | estoque
Inventário | inventários
Logística
Roteirização
Gestão de equipe | gestão de equipes | gestão de pessoas | liderança de equipe | liderar equipe
Gestão de projetos
Indicadores | kpis | kpi
Melhoria contínua | kaizen
Lean | lean manufacturing | Six Sigma | 5S | ISO 9001 | Scrum | Kanban | PMP | ITIL | OKR
Métodos ágeis | metodologias ágeis | metodologia ágil
Testes automatizados | testes unitários | tdd
Microsserviços | microservices
Análise de dados
Redes sociais | mídias sociais | social media
Marketing digital
Produção de conteúdo | criação de conteúdo
Copywriting
LGPD
ANVISA
Curativos | curativo
Prontuário eletrônico
Educação infantil
Educação especial
BNCC
`;

/** Lugares de trabalho: "trabalhei em", e não "trabalhei com". */
const SETORES = `
UTI | unidade de terapia intensiva
Pronto-socorro | pronto socorro
Pronto atendimento
Centro cirúrgico
Ambulatório
Maternidade
Home care
Call center
Telemarketing
Almoxarifado
Chão de fábrica
`;

/** A parte do currículo em que o termo cabe. */
export type Lugar = 'habilidades' | 'formacao' | 'idiomas' | 'experiencia' | 'setor';

export interface Termo {
  nome: string;
  /** Do jeito que se procura: sem acento, minúsculo. */
  formas: string[];
  ferramenta: boolean;
  lugar: Lugar;
}

/** Nas linhas com nomes diferentes lado a lado, cada um vira um termo. Apelido em minúscula é só outra forma do primeiro. */
function ler(lista: string, lugar: Lugar, ferramenta = false): Termo[] {
  return lista
    .trim()
    .split('\n')
    .flatMap((linha) => {
      const termos: Termo[] = [];
      for (const nome of linha.split('|').map((n) => n.trim())) {
        const apelido = termos.length > 0 && !/\p{Lu}/u.test(nome);
        if (apelido) termos.at(-1)!.formas.push(semAcento(nome));
        else termos.push({ nome, formas: [semAcento(nome)], ferramenta, lugar });
      }
      return termos;
    });
}

export const TERMOS: Termo[] = [
  ...ler(FERRAMENTAS, 'habilidades', true),
  ...ler(REGISTROS, 'habilidades'),
  ...ler(IDIOMAS, 'idiomas'),
  ...ler(ESTUDOS, 'formacao'),
  ...ler(SABERES, 'experiencia'),
  ...ler(SETORES, 'setor'),
];

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** Palavra inteira: "Go" não pode sair de "gosto", nem "SAP" de "sapato". Os nomes curtos pedem a mesma maiúscula. */
export function aparece(termo: Termo, texto: string, semAcentos = semAcento(texto)): boolean {
  if (/^(Go|Word|Rust|Swift|Oracle|Senior|Tiny|Notion|Slack|Lean|Inventor|Revit|Omie|Bling|Git|CRO|CRC|Asana|Vue|Flask|Sass)$/.test(termo.nome))
    return new RegExp(`(?<![\\p{L}\\d])${escapar(termo.nome)}(?![\\p{L}\\d])`, 'u').test(texto); // prettier-ignore
  return termo.formas.some((f) => new RegExp(`(?<![\\p{L}\\d]|[a-z]\\.)${escapar(f)}(?![\\p{L}\\d+#])`, 'u').test(semAcentos));
}

/** As ferramentas citadas, na ordem em que aparecem. */
export function ferramentasNo(texto: string): string[] {
  const limpo = semAcento(texto);
  const onde = (t: Termo) => Math.min(...t.formas.map((f) => limpo.indexOf(f)).filter((i) => i >= 0));
  return TERMOS.filter((t) => t.ferramenta && aparece(t, texto, limpo))
    .sort((a, b) => onde(a) - onde(b))
    .map((t) => t.nome);
}
