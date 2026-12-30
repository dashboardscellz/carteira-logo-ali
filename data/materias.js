/* Nome que aparece na tela inicial (o aluno pode trocar em Minha conta). */
window.ALUNO = 'Manassés';

/* Matérias da 1ª fase e quantas questões cada uma costuma ter (padrão das provas recentes). */
window.MATERIAS = [
  { id: 'etica', nome: 'Ética Profissional', qtd: 8, dica: 'A matéria que mais vale. Poucas leis, muita repetição: comece por aqui.' },
  { id: 'const', nome: 'Direito Constitucional', qtd: 6, dica: 'Direitos fundamentais, divisão de poderes e controle de constitucionalidade.' },
  { id: 'adm', nome: 'Direito Administrativo', qtd: 5, dica: 'Licitações, servidores, atos e responsabilidade do Estado.' },
  { id: 'civil', nome: 'Direito Civil', qtd: 6, dica: 'Contratos, família, sucessões e coisas.' },
  { id: 'pcivil', nome: 'Processo Civil', qtd: 6, dica: 'Recursos, tutelas, resposta do réu e execução.' },
  { id: 'penal', nome: 'Direito Penal', qtd: 6, dica: 'Teoria do crime e crimes mais comuns.' },
  { id: 'ppenal', nome: 'Processo Penal', qtd: 6, dica: 'Prisões, competência, provas e recursos.' },
  { id: 'trab', nome: 'Direito do Trabalho', qtd: 5, dica: 'Contrato, jornada, férias e demissão.' },
  { id: 'ptrab', nome: 'Processo do Trabalho', qtd: 5, dica: 'Audiência, recursos e execução trabalhista.' },
  { id: 'trib', nome: 'Direito Tributário', qtd: 5, dica: 'Limites ao poder de cobrar, crédito tributário e impostos.' },
  { id: 'emp', nome: 'Direito Empresarial', qtd: 4, dica: 'Sociedades, títulos de crédito e recuperação judicial.' },
  { id: 'dh', nome: 'Direitos Humanos', qtd: 2, dica: 'Sistema interamericano e proteção de grupos vulneráveis.' },
  { id: 'filo', nome: 'Filosofia do Direito', qtd: 2, dica: 'Interpretação de textos de grandes autores.' },
  { id: 'inter', nome: 'Direito Internacional', qtd: 2, dica: 'Qual lei se aplica, qual juiz decide, e situação do estrangeiro.' },
  { id: 'eca', nome: 'Criança e Adolescente (ECA)', qtd: 2, dica: 'Família, adoção e ato infracional.' },
  { id: 'cdc', nome: 'Direito do Consumidor', qtd: 2, dica: 'Responsabilidade do fornecedor, prazos e práticas abusivas.' },
  { id: 'amb', nome: 'Direito Ambiental', qtd: 2, dica: 'Licenciamento, responsabilidade e áreas protegidas.' },
  { id: 'eleit', nome: 'Direito Eleitoral', qtd: 2, dica: 'Quem pode ser candidato, partidos e propaganda.' },
  { id: 'fin', nome: 'Direito Financeiro', qtd: 2, dica: 'Orçamento e responsabilidade fiscal.' },
  { id: 'prev', nome: 'Direito Previdenciário', qtd: 2, dica: 'Quem é segurado e quais são os benefícios.' }
];
/* Datas do calendário oficial da OAB (examedeordem.oab.org.br), sujeitas a mudança. */
window.PROVAS_FUTURAS = [
  { n: 48, data: '2027-01-10' }, { n: 49, data: '2027-05-09' }, { n: 50, data: '2027-09-12' }
];

/* Contagem feita nas alternativas das provas oficiais, sem as questões anuladas: [o que a alternativa tem, % de vezes em que era a certa]. */
window.ESTUDO_FGV = {
  n: 789, de: 38, ate: 47, longa: 25,
  linhas: [
    ['"sempre", "nunca", "jamais" ou "em qualquer caso"', 3],
    ['"apenas", "somente", "só" ou "exclusivamente"', 13],
    ['começo com "Não"', 19],
    ['"desde que", "mediante" ou "salvo se"', 23],
    ['"independentemente"', 30]
  ]
};
