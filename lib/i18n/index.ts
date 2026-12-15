import { ptBR } from './pt-BR';

export type Locale = 'pt-BR' | 'en' | 'nl';

// Only pt-BR is populated for v1. en/nl can be added by mirroring ptBR's shape.
const dictionaries = {
  'pt-BR': ptBR,
} as const;

export const DEFAULT_LOCALE: Locale = 'pt-BR';

export function getDict(locale: Locale = DEFAULT_LOCALE) {
  return dictionaries[locale as 'pt-BR'] ?? ptBR;
}

export { ptBR };
export type { Dict } from './pt-BR';
