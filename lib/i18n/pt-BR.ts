// Brazilian Portuguese UI chrome. Question labels live in the schema; this is
// everything else (buttons, status, section chrome). Other locales (en, nl)
// can mirror this shape later.

export const ptBR = {
  appName: 'Anamnese nutricional',
  tagline: 'Leva uns minutinhos. Pode responder do seu jeito.',
  mode: {
    survey: 'Formulário',
    conversation: 'Conversa',
    switchToSurvey: 'Ver como formulário',
    switchToConversation: 'Responder conversando',
  },
  header: {
    readAloud: 'Ler em voz alta',
    readAloudOn: 'Leitura em voz alta ligada',
    readAloudOff: 'Leitura em voz alta desligada',
    continueLater: 'Continuar depois',
  },
  progress: {
    remaining: (min: number) => (min <= 0 ? 'Quase lá!' : `~${min} min restantes`),
    section: (i: number, total: number) => `Parte ${i} de ${total}`,
  },
  nav: {
    back: 'Voltar',
    next: 'Avançar',
    skip: 'Pular',
    review: 'Revisar respostas',
    finish: 'Concluir',
    edit: 'Editar',
  },
  field: {
    optional: 'Opcional',
    required: 'Obrigatório',
    yes: 'Sim',
    no: 'Não',
    preferNotToSay: 'Prefiro não responder',
    other: 'Outra',
    otherPlaceholder: 'Qual?',
    typeHere: 'Escreva aqui…',
    dictate: 'Ditar',
    listening: 'Ouvindo…',
    skipped: 'Pulado',
    cleared: 'Limpo',
  },
  mic: {
    start: 'Ditar',
    stop: 'Parar',
    listening: 'Ouvindo…',
    transcribing: 'Transcrevendo…',
    tapToStop: 'Toque para parar',
    retry: 'Tentar de novo',
    typeInstead: 'Prefiro digitar',
    errors: {
      permission: 'Não consegui acessar o microfone. Você pode liberar o acesso ou simplesmente digitar.',
      'no-speech': 'Não ouvi nada. Pode tentar de novo?',
      network: 'Sem conexão para transcrever agora. Seu áudio foi guardado — toque em tentar de novo.',
      capture: 'Não encontrei um microfone. Pode digitar sua resposta.',
      unsupported: 'Seu navegador não suporta voz aqui. Pode digitar normalmente.',
      unknown: 'Algo deu errado com o microfone. Pode digitar sua resposta.',
    },
  },
  tracker: {
    nothingHere: 'Nada disso',
    total: 'Total',
    locked: 'Você já disse que isso não te incomoda.',
    scaleHint: '0 = nada · 10 = muito',
  },
  celebrate: [
    'Boa! Essa parte foi rápida. 🎉',
    'Mandou bem, seguimos. 💪',
    'Quase lá — obrigado pela paciência. 🙌',
    'Prontinho mais uma etapa. ✨',
  ],
  review: {
    title: 'Revisão',
    allDone: 'Tudo respondido! Pode concluir.',
    someSkipped: 'Você pulou ou deixou em branco alguns itens. Quer completar?',
    goTo: 'Responder',
    submit: 'Enviar para a nutricionista',
  },
  cep: {
    searching: 'Buscando endereço…',
    notFound: 'CEP não encontrado. Você pode preencher manualmente.',
  },
  intro: {
    title: 'Antes de começar',
    body: 'Essas respostas ajudam a nutricionista a preparar sua primeira consulta. Você pode responder digitando, tocando ou por voz — e trocar de jeito quando quiser, sem perder nada.',
    start: 'Começar',
  },
} as const;

export type Dict = typeof ptBR;
