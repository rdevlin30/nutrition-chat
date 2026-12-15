import type { Condition, Field, Option, Section } from './types';

// ---------------------------------------------------------------------------
// Reusable option sets & conditions
// ---------------------------------------------------------------------------

const yesNo = { yes: true, no: false } as const;

const FREQ: Option[] = [
  { value: 'nunca', label: 'Nunca' },
  { value: 'raramente', label: 'Raramente' },
  { value: 'semanal', label: 'Algumas vezes por semana' },
  { value: 'diario', label: 'Todo dia' },
];

const HORARIO: Option[] = [
  { value: 'manha', label: 'Manhã' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'noite', label: 'Noite' },
];

/** Menstruation / pill / genital items: shown for female, optional with "prefiro não dizer". */
export const FEMALE_VISIBLE: Condition = {
  any: [
    { field: 'sexo', eq: 'feminino' },
    { field: 'sexo', eq: 'prefiro_nao_dizer' },
  ],
};

const includes = (field: string, value: string): Condition => ({ field, includes: value });
const truthy = (field: string): Condition => ({ field, truthy: true });

// ---------------------------------------------------------------------------
// Section 1 — Dados pessoais
// ---------------------------------------------------------------------------

const pessoais: Section = {
  id: 'pessoais',
  title: 'Sobre você',
  intro: 'Vamos começar com o básico. Leva pouco mais de um minuto.',
  estMinutes: 2,
  fields: [
    { id: 'nome', type: 'text', label: 'Como você se chama?', conversationalPrompt: 'Pra começar, como você se chama?', required: true, mic: true },
    { id: 'dataNascimento', type: 'date', label: 'Data de nascimento', conversationalPrompt: 'Qual é a sua data de nascimento?', required: true },
    { id: 'idade', type: 'number', label: 'Idade', unit: 'anos', derived: true },
    { id: 'telefone', type: 'tel', label: 'Telefone (WhatsApp)', required: true, placeholder: '(11) 90000-0000' },
    { id: 'email', type: 'email', label: 'E-mail', required: true, placeholder: 'voce@email.com' },
    { id: 'cep', type: 'cep', label: 'CEP', help: 'Preenche bairro, município e UF automaticamente.', placeholder: '00000-000' },
    { id: 'endereco', type: 'text', label: 'Endereço', mic: true },
    { id: 'bairro', type: 'text', label: 'Bairro' },
    { id: 'municipio', type: 'autocomplete', source: 'municipio', label: 'Município', placeholder: 'Comece a digitar…' },
    { id: 'uf', type: 'autocomplete', source: 'uf', label: 'UF (estado)', placeholder: 'Comece a digitar…' },
    {
      id: 'sexo',
      type: 'chips-single',
      label: 'Sexo',
      help: 'Usamos isso só para mostrar as perguntas certas pra você.',
      conversationalPrompt: 'Pra eu te mostrar só as perguntas que fazem sentido: com qual sexo você se identifica?',
      options: [
        { value: 'feminino', label: 'Feminino' },
        { value: 'masculino', label: 'Masculino' },
        { value: 'prefiro_nao_dizer', label: 'Prefiro não dizer' },
      ],
    },
    {
      id: 'estadoCivil',
      type: 'chips-single',
      label: 'Estado civil',
      options: [
        { value: 'solteiro', label: 'Solteiro(a)' },
        { value: 'casado', label: 'Casado(a)' },
        { value: 'uniao', label: 'União estável' },
        { value: 'divorciado', label: 'Divorciado(a)' },
        { value: 'viuvo', label: 'Viúvo(a)' },
      ],
    },
    { id: 'profissao', type: 'text', label: 'Profissão', mic: true },
    { id: 'altura', type: 'stepper', label: 'Altura', unit: 'cm', min: 100, max: 230, step: 1 },
    { id: 'pesoUsual', type: 'decimal', label: 'Peso usual', unit: 'kg', help: 'O peso em que você costuma ficar.' },
    { id: 'pesoAtual', type: 'decimal', label: 'Peso atual', unit: 'kg' },
    {
      id: 'signo',
      type: 'select',
      label: 'Signo',
      help: 'Opcional, só por curiosidade 🙂',
      options: ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'].map((s) => ({ value: s.toLowerCase(), label: s })),
    },
    {
      id: 'comoConhece',
      type: 'chips-single',
      label: 'De onde você conhece a doutora?',
      allowOther: true,
      options: [
        { value: 'instagram', label: 'Instagram' },
        { value: 'indicacao', label: 'Indicação' },
        { value: 'google', label: 'Google' },
      ],
    },
    { id: 'cpf', type: 'cpf', label: 'CPF', help: 'Opcional. Usado apenas para o seu prontuário.', sensitive: true, placeholder: '000.000.000-00' },
    { id: 'rg', type: 'text', label: 'RG', help: 'Opcional.', sensitive: true },
  ],
};

// ---------------------------------------------------------------------------
// Section 2 — Anamnese clínica
// ---------------------------------------------------------------------------

const clinica: Section = {
  id: 'clinica',
  title: 'Saúde',
  intro: 'Agora algumas perguntas sobre sua saúde. Pode pular o que não souber.',
  estMinutes: 3,
  fields: [
    {
      id: 'motivo',
      type: 'textarea',
      label: 'O que te trouxe até aqui? Já foi em outra nutricionista? Se sim, o que não funcionou?',
      conversationalPrompt: 'Me conta, com suas palavras: o que te trouxe até a nutricionista? Se já foi em outra antes, o que não funcionou?',
      mic: true,
    },
    { id: 'diabetica', type: 'toggle', label: 'Você tem diabetes?' },
    { id: 'usaInsulina', type: 'toggle', label: 'Usa insulina?', visibleIf: truthy('diabetica') },
    {
      id: 'historicoFamiliar',
      type: 'chips-multi',
      label: 'Na sua família, há casos de:',
      help: 'Marque os que se aplicam.',
      options: [
        { value: 'diabetes', label: 'Diabetes' },
        { value: 'obesidade', label: 'Obesidade' },
      ],
    },
    { id: 'hipertensao', type: 'toggle', label: 'Você tem pressão alta (hipertensão)?' },
    { id: 'tomaRemedioPressao', type: 'toggle', label: 'Toma remédio para a pressão?', visibleIf: truthy('hipertensao') },
    { id: 'remedioPressaoQual', type: 'text', label: 'Qual remédio?', mic: true, visibleIf: truthy('tomaRemedioPressao') },
    {
      id: 'outrasPatologias',
      type: 'chips-multi',
      label: 'Tem alguma dessas condições?',
      allowOther: true,
      options: [
        { value: 'dislipidemia', label: 'Colesterol/triglicerídeos altos' },
        { value: 'renais', label: 'Problemas renais' },
        { value: 'hepaticos', label: 'Problemas no fígado' },
        { value: 'respiratorios', label: 'Problemas respiratórios' },
        { value: 'tireoide', label: 'Tireoide' },
        { value: 'cardiopatias', label: 'Coração' },
      ],
    },
    { id: 'pesoBem', type: 'decimal', label: 'Com qual peso você se sente bem?', unit: 'kg' },
  ],
};

// ---------------------------------------------------------------------------
// Section 3 — Hábitos gerais & sintomas
// ---------------------------------------------------------------------------

const habitos: Section = {
  id: 'habitos',
  title: 'Dia a dia e bem-estar',
  intro: 'Como anda a sua rotina e como você tem se sentido.',
  estMinutes: 4,
  fields: [
    { id: 'atividadeFisica', type: 'toggle', label: 'Você pratica atividade física?' },
    { id: 'atividadeTipo', type: 'text', label: 'Qual atividade?', mic: true, visibleIf: truthy('atividadeFisica') },
    { id: 'atividadeFrequencia', type: 'text', label: 'Com que frequência?', placeholder: 'ex: 4x por semana', visibleIf: truthy('atividadeFisica') },
    { id: 'atividadeHorario', type: 'chips-single', label: 'Em que horário costuma treinar?', options: HORARIO, visibleIf: truthy('atividadeFisica') },

    { id: 'fumante', type: 'toggle', label: 'Você fuma?' },

    { id: 'bebidaAlcoolica', type: 'toggle', label: 'Bebe bebida alcoólica?' },
    { id: 'bebidaFrequencia', type: 'chips-single', label: 'Com que frequência?', options: FREQ, visibleIf: truthy('bebidaAlcoolica') },
    { id: 'bebidaTipo', type: 'text', label: 'Que tipo de bebida?', mic: true, visibleIf: truthy('bebidaAlcoolica') },

    { id: 'usaMedicamentos', type: 'toggle', label: 'Usa algum medicamento?' },
    { id: 'medicamentosQuais', type: 'textarea', label: 'Quais medicamentos?', mic: true, visibleIf: truthy('usaMedicamentos') },

    {
      id: 'sintomasDigestivos',
      type: 'chips-multi',
      label: 'Quais destes você sente com frequência?',
      help: 'Toque nos que se aplicam. O que não marcar, entendemos que não te incomoda.',
      options: [
        { value: 'dorEstomago', label: 'Dor no estômago' },
        { value: 'gases', label: 'Gases / flatulência' },
        { value: 'barrigaInchada', label: 'Barriga inchada' },
        { value: 'saciedadeCheia', label: 'Sensação de estar muito cheia após comer' },
        { value: 'prisaoVentre', label: 'Prisão de ventre' },
        { value: 'diarreia', label: 'Diarreia' },
      ],
    },
    { id: 'barrigaInchadaHora', type: 'text', label: 'A barriga incha mais em que hora do dia?', visibleIf: includes('sintomasDigestivos', 'barrigaInchada') },
    { id: 'evacuacaoFrequencia', type: 'stepper', label: 'Quantas vezes por semana você evacua?', unit: 'x/sem', min: 0, max: 35, step: 1 },
    { id: 'fezesNormais', type: 'toggle', label: 'Suas fezes costumam ser normais?' },

    { id: 'insonia', type: 'toggle', label: 'Você tem insônia?' },
    { id: 'horasSono', type: 'stepper', label: 'Quantas horas você dorme por dia?', unit: 'h', min: 0, max: 16, step: 1 },

    {
      id: 'estadoEmocional',
      type: 'tracker',
      label: 'Como você tem se sentido ultimamente?',
      help: 'De 0 (nada) a 10 (muito). Toque em "Prefiro não responder" em qualquer item que não quiser responder.',
      sensitive: true,
      trackerItems: [
        { id: 'ansiedade', label: 'Ansiedade' },
        { id: 'depressao', label: 'Tristeza / desânimo' },
        { id: 'estresse', label: 'Estresse' },
        { id: 'irritabilidade', label: 'Irritabilidade' },
        { id: 'humor', label: 'Mudanças de humor' },
        { id: 'autoestima', label: 'Baixa autoestima' },
      ],
    },

    {
      id: 'sintomasGerais',
      type: 'chips-multi',
      label: 'E destes, o que você costuma sentir?',
      help: 'Toque nos que se aplicam.',
      options: [
        { value: 'semEnergia', label: 'Falta de energia' },
        { value: 'cansaco', label: 'Cansaço ao longo do dia' },
        { value: 'dorCabeca', label: 'Dor de cabeça frequente' },
        { value: 'dorArticulacoes', label: 'Dor nas articulações' },
        { value: 'unhaFraca', label: 'Unhas fracas' },
        { value: 'quedaCabelo', label: 'Queda de cabelo' },
        { value: 'memoriaRuim', label: 'Memória ruim' },
        { value: 'edema', label: 'Inchaço / retenção' },
      ],
    },

    // Menstruation block — female (or "prefiro não dizer"), always optional
    { id: 'menstruacaoIrregular', type: 'toggle', label: 'Sua menstruação é irregular?', visibleIf: FEMALE_VISIBLE },
    { id: 'colicas', type: 'toggle', label: 'Costuma ter cólicas?', visibleIf: FEMALE_VISIBLE },
    { id: 'usaPilula', type: 'toggle', label: 'Usa pílula anticoncepcional?', visibleIf: FEMALE_VISIBLE },
    { id: 'pilulaQual', type: 'text', label: 'Qual pílula?', mic: true, visibleIf: { all: [FEMALE_VISIBLE, truthy('usaPilula')] } },
  ],
};

// ---------------------------------------------------------------------------
// Section 4 — Hábitos alimentares
// ---------------------------------------------------------------------------

const alimentares: Section = {
  id: 'alimentares',
  title: 'Alimentação',
  intro: 'Sem julgamentos aqui — queremos só entender como é a sua rotina.',
  estMinutes: 4,
  fields: [
    { id: 'refeicoesPorDia', type: 'stepper', label: 'Quantas refeições você faz por dia?', min: 0, max: 12, step: 1 },
    { id: 'horariosMaisFome', type: 'text', label: 'Em quais horários você sente mais fome?', mic: true },
    { id: 'usaSuplementos', type: 'toggle', label: 'Usa algum suplemento?' },
    { id: 'suplementosQuais', type: 'textarea', label: 'Quais suplementos?', mic: true, visibleIf: truthy('usaSuplementos') },
    {
      id: 'docesSalgado',
      type: 'chips-single',
      label: 'Você puxa mais pra doce ou salgado?',
      options: [
        { value: 'doce', label: 'Doce' },
        { value: 'salgado', label: 'Salgado' },
        { value: 'ambos', label: 'Os dois' },
      ],
    },
    { id: 'alergiaAlimentar', type: 'toggle', label: 'Tem alergia a algum alimento?' },
    { id: 'alergiaQuais', type: 'text', label: 'Quais alimentos?', mic: true, visibleIf: truthy('alergiaAlimentar') },
    { id: 'aversoes', type: 'text', label: 'Tem algum alimento que você não gosta de jeito nenhum?', mic: true },
    { id: 'alimentosGosta', type: 'textarea', label: 'E os que você mais gosta?', mic: true },
    { id: 'comeSalada', type: 'toggle', label: 'Você come salada?' },
    { id: 'comeFrutas', type: 'toggle', label: 'Come frutas?' },
    { id: 'cafePorDia', type: 'stepper', label: 'Quantos cafés por dia?', unit: 'x', min: 0, max: 15, step: 1 },
    { id: 'refrigeranteFrequencia', type: 'chips-single', label: 'Com que frequência bebe refrigerante?', options: FREQ },
    { id: 'usaAdocante', type: 'toggle', label: 'Usa adoçante?' },
    { id: 'adocanteQual', type: 'text', label: 'Qual adoçante?', visibleIf: truthy('usaAdocante') },
    { id: 'sucosFrequencia', type: 'chips-single', label: 'E sucos, com que frequência?', options: FREQ },
    {
      id: 'refeicoesEmCasa',
      type: 'chips-single',
      label: 'Quanto das suas refeições é feito em casa?',
      options: [
        { value: 'todas', label: 'Quase todas' },
        { value: 'maioria', label: 'A maioria' },
        { value: 'metade', label: 'Mais ou menos metade' },
        { value: 'poucas', label: 'Poucas' },
      ],
    },
    { id: 'comeFora', type: 'chips-single', label: 'Come fora de casa com que frequência?', options: FREQ },
    { id: 'organicos', type: 'toggle', label: 'Costuma comprar orgânicos?' },
    { id: 'frituras', type: 'stepper', label: 'Quantas vezes por semana come frituras?', unit: 'x/sem', min: 0, max: 21, step: 1 },
    { id: 'restricaoAlimentar', type: 'toggle', label: 'Segue alguma restrição alimentar?' },
    { id: 'restricaoQual', type: 'text', label: 'Qual restrição?', help: 'ex: vegetariana, sem glúten, sem lactose…', mic: true, visibleIf: truthy('restricaoAlimentar') },
    {
      id: 'resumoDiaAlimentar',
      type: 'textarea',
      label: 'Como é um dia típico seu de alimentação?',
      conversationalPrompt: 'Me conta um dia típico: o que você come no café da manhã, almoço, lanches, jantar…',
      help: 'Do café da manhã ao jantar. Pode falar livremente.',
      mic: true,
    },
  ],
};

// ---------------------------------------------------------------------------
// Section 5 — História pregressa (not scored)
// ---------------------------------------------------------------------------

const pregressa: Section = {
  id: 'pregressa',
  title: 'Um pouco do seu histórico',
  intro: 'Três perguntinhas rápidas antes do último bloco.',
  estMinutes: 1,
  fields: [
    {
      id: 'nascimento',
      type: 'chips-single',
      label: 'Como foi o seu nascimento?',
      options: [
        { value: 'cesarea', label: 'Cesárea' },
        { value: 'normal', label: 'Parto normal' },
        { value: 'naoSei', label: 'Não sei' },
      ],
    },
    { id: 'amamentacao', type: 'text', label: 'Você foi amamentado(a)? Até quando?', mic: true },
    {
      id: 'tipoSanguineo',
      type: 'select',
      label: 'Tipo sanguíneo',
      options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Não sei'].map((v) => ({ value: v, label: v })),
    },
  ],
};

export const SECTIONS_BASE = [pessoais, clinica, habitos, alimentares, pregressa];
export { yesNo };
