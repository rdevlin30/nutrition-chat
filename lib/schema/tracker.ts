import type { Condition, Field, Section, TrackerItem } from './types';
import { FEMALE_VISIBLE } from './questions';

// ---------------------------------------------------------------------------
// Rastreador inflamatório e de desequilíbrio (0..10 por item)
// One card per body system. Items that repeat earlier questions carry a
// `dedupOf` so a prior "no" prefills 0 (and is not asked again) while a prior
// "yes" only asks the intensity. Scored emotional items carry `prefillFrom`.
// ---------------------------------------------------------------------------

const notIncludes = (field: string, value: string): Condition => ({
  not: { field, includes: value },
});
// Toggle-sourced dedup: only an explicit "no" (false) locks the tracker item
// to 0. An unanswered toggle leaves the item askable.
const answeredNo = (field: string): Condition => ({ field, eq: false });

const system = (id: string, label: string, items: TrackerItem[]): Field => ({
  id,
  type: 'tracker',
  label,
  trackerItems: items,
});

const SYSTEMS: Field[] = [
  system('tCabeca', 'Cabeça', [
    { id: 'dorCabeca', label: 'Dor de cabeça', dedupOf: { source: 'sintomasGerais', absentWhen: notIncludes('sintomasGerais', 'dorCabeca') } },
    { id: 'enxaqueca', label: 'Enxaqueca' },
    { id: 'vertigem', label: 'Vertigem / tontura' },
    { id: 'dificuldadeDormir', label: 'Dificuldade para dormir', dedupOf: { source: 'insonia', absentWhen: answeredNo('insonia') } },
  ]),
  system('tMente', 'Mente', [
    { id: 'neblina', label: 'Neblina mental' },
    { id: 'memoriaRuim', label: 'Memória ruim', dedupOf: { source: 'sintomasGerais', absentWhen: notIncludes('sintomasGerais', 'memoriaRuim') } },
    { id: 'coordenacao', label: 'Problemas de coordenação' },
    { id: 'decisoes', label: 'Dificuldade para tomar decisões' },
    { id: 'atencao', label: 'Déficit de atenção / aprendizado' },
  ]),
  system('tOlhos', 'Olhos', [
    { id: 'palpebras', label: 'Pálpebras inchadas' },
    { id: 'olheiras', label: 'Olheiras' },
    { id: 'saltados', label: 'Olhos saltados' },
    { id: 'visao', label: 'Problemas de visão' },
    { id: 'lacrimejar', label: 'Olhos lacrimejantes / coceira' },
  ]),
  system('tNariz', 'Nariz', [
    { id: 'congestao', label: 'Congestão nasal' },
    { id: 'muco', label: 'Excesso de muco' },
    { id: 'corrimentoNasal', label: 'Corrimento nasal' },
    { id: 'sinus', label: 'Problema nos seios da face' },
    { id: 'espirros', label: 'Espirros frequentes' },
  ]),
  system('tOuvidos', 'Ouvidos', [
    { id: 'coceiraOuvido', label: 'Coceira no ouvido' },
    { id: 'dorOuvido', label: 'Dor de ouvido' },
    { id: 'corrimentoOuvido', label: 'Corrimento no ouvido' },
    { id: 'zumbido', label: 'Zumbido' },
  ]),
  system('tBoca', 'Boca e garganta', [
    { id: 'tosse', label: 'Tosse crônica' },
    { id: 'pigarro', label: 'Pigarro frequente' },
    { id: 'dorGarganta', label: 'Dor de garganta' },
    { id: 'labios', label: 'Lábios inchados' },
    { id: 'feridas', label: 'Feridas na boca' },
  ]),
  system('tCoracao', 'Coração', [
    { id: 'irregular', label: 'Batimento irregular' },
    { id: 'rapido', label: 'Batimento acelerado' },
    { id: 'dorPeito', label: 'Dor no peito' },
  ]),
  system('tPulmoes', 'Pulmões', [
    { id: 'congestaoPeito', label: 'Congestão no peito' },
    { id: 'asma', label: 'Asma / bronquite' },
    { id: 'folego', label: 'Falta de fôlego' },
    { id: 'respirar', label: 'Dificuldade para respirar' },
  ]),
  system('tPele', 'Pele', [
    { id: 'acne', label: 'Acne' },
    { id: 'urticaria', label: 'Urticária / pele seca' },
    { id: 'quedaCabelo', label: 'Queda de cabelo', dedupOf: { source: 'sintomasGerais', absentWhen: notIncludes('sintomasGerais', 'quedaCabelo') } },
    { id: 'calor', label: 'Ataques de calor' },
    { id: 'sudorese', label: 'Sudorese excessiva' },
  ]),
  system('tPeso', 'Peso', [
    { id: 'naoPerde', label: 'Incapacidade de perder peso' },
    { id: 'desejo', label: 'Desejo forte por certos alimentos' },
    { id: 'excesso', label: 'Excesso de peso' },
    { id: 'insuficiente', label: 'Peso insuficiente' },
    { id: 'compulsiva', label: 'Ingestão compulsiva' },
    { id: 'retencao', label: 'Retenção de líquidos' },
  ]),
  system('tDigestao', 'Digestão', [
    { id: 'nauseas', label: 'Náuseas / vômitos' },
    { id: 'diarreia', label: 'Diarreia', dedupOf: { source: 'sintomasDigestivos', absentWhen: notIncludes('sintomasDigestivos', 'diarreia') } },
    { id: 'constipacao', label: 'Constipação', dedupOf: { source: 'sintomasDigestivos', absentWhen: notIncludes('sintomasDigestivos', 'prisaoVentre') } },
    { id: 'inchaco', label: 'Inchaço abdominal', dedupOf: { source: 'sintomasDigestivos', absentWhen: notIncludes('sintomasDigestivos', 'barrigaInchada') } },
    { id: 'arrotos', label: 'Arrotos / flatulência', dedupOf: { source: 'sintomasDigestivos', absentWhen: notIncludes('sintomasDigestivos', 'gases') } },
    { id: 'azia', label: 'Azia / indigestão' },
    { id: 'caibraEstomago', label: 'Dor / cãibra no estômago', dedupOf: { source: 'sintomasDigestivos', absentWhen: notIncludes('sintomasDigestivos', 'dorEstomago') } },
  ]),
  system('tEmocoes', 'Emoções', [
    { id: 'ansiedade', label: 'Ansiedade', prefillFrom: 'estadoEmocional.ansiedade' },
    { id: 'depressao', label: 'Depressão', prefillFrom: 'estadoEmocional.depressao' },
    { id: 'humor', label: 'Mudanças de humor', prefillFrom: 'estadoEmocional.humor' },
    { id: 'nervosismo', label: 'Nervosismo' },
    { id: 'irritabilidade', label: 'Irritabilidade', prefillFrom: 'estadoEmocional.irritabilidade' },
  ]),
  system('tEnergia', 'Energia e atividade', [
    { id: 'fadiga', label: 'Fadiga', dedupOf: { source: 'sintomasGerais', absentWhen: notIncludes('sintomasGerais', 'cansaco') } },
    { id: 'letargia', label: 'Letargia' },
    { id: 'hiperatividade', label: 'Hiperatividade' },
    { id: 'inquietude', label: 'Inquietude' },
  ]),
  system('tArticulacoes', 'Articulações e músculos', [
    { id: 'dorArticulacoes', label: 'Dor nas articulações', dedupOf: { source: 'sintomasGerais', absentWhen: notIncludes('sintomasGerais', 'dorArticulacoes') } },
    { id: 'artrite', label: 'Artrite' },
    { id: 'enrijecidos', label: 'Músculos enrijecidos' },
    { id: 'doresMusculares', label: 'Dores musculares' },
    { id: 'fraqueza', label: 'Fraqueza / cansaço muscular' },
  ]),
  system('tOutros', 'Outros', [
    { id: 'infeccoes', label: 'Doenças / infecções frequentes' },
    { id: 'miccao', label: 'Micção frequente / urgente' },
    { id: 'genital', label: 'Prurido ou corrimento genital', visibleIf: FEMALE_VISIBLE },
    { id: 'pruridoAnal', label: 'Prurido anal' },
    { id: 'candidiase', label: 'Candidíase de repetição', visibleIf: FEMALE_VISIBLE },
    { id: 'pilula', label: 'Uso de pílula', visibleIf: FEMALE_VISIBLE, dedupOf: { source: 'usaPilula', absentWhen: answeredNo('usaPilula') } },
  ]),
];

export const trackerSection: Section = {
  id: 'rastreador',
  title: 'Rastreador de sintomas',
  intro: 'Último bloco! Em cada parte do corpo, diga de 0 a 10 o quanto algo te incomoda. Se nada te incomoda ali, toque em "Nada disso".',
  estMinutes: 5,
  fields: SYSTEMS,
};

export { SYSTEMS };
