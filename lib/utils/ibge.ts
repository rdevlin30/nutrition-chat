// Brazilian states (UF) and municipality lookup via IBGE, for autocomplete on
// the address fields.

export interface UF {
  sigla: string;
  nome: string;
}

export const UFS: UF[] = [
  { sigla: 'AC', nome: 'Acre' },
  { sigla: 'AL', nome: 'Alagoas' },
  { sigla: 'AP', nome: 'Amapá' },
  { sigla: 'AM', nome: 'Amazonas' },
  { sigla: 'BA', nome: 'Bahia' },
  { sigla: 'CE', nome: 'Ceará' },
  { sigla: 'DF', nome: 'Distrito Federal' },
  { sigla: 'ES', nome: 'Espírito Santo' },
  { sigla: 'GO', nome: 'Goiás' },
  { sigla: 'MA', nome: 'Maranhão' },
  { sigla: 'MT', nome: 'Mato Grosso' },
  { sigla: 'MS', nome: 'Mato Grosso do Sul' },
  { sigla: 'MG', nome: 'Minas Gerais' },
  { sigla: 'PA', nome: 'Pará' },
  { sigla: 'PB', nome: 'Paraíba' },
  { sigla: 'PR', nome: 'Paraná' },
  { sigla: 'PE', nome: 'Pernambuco' },
  { sigla: 'PI', nome: 'Piauí' },
  { sigla: 'RJ', nome: 'Rio de Janeiro' },
  { sigla: 'RN', nome: 'Rio Grande do Norte' },
  { sigla: 'RS', nome: 'Rio Grande do Sul' },
  { sigla: 'RO', nome: 'Rondônia' },
  { sigla: 'RR', nome: 'Roraima' },
  { sigla: 'SC', nome: 'Santa Catarina' },
  { sigla: 'SP', nome: 'São Paulo' },
  { sigla: 'SE', nome: 'Sergipe' },
  { sigla: 'TO', nome: 'Tocantins' },
];

function strip(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function searchUF(query: string): UF[] {
  const q = strip(query.trim());
  if (!q) return UFS;
  return UFS.filter((u) => strip(u.nome).includes(q) || strip(u.sigla).includes(q));
}

// Municipalities are fetched once per UF and cached, then filtered locally.
const municipioCache = new Map<string, string[]>();

export async function getMunicipios(uf: string): Promise<string[]> {
  const key = uf.toUpperCase();
  const cached = municipioCache.get(key);
  if (cached) return cached;
  try {
    const res = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${key}/municipios`,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { nome: string }[];
    const names = data.map((m) => m.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    municipioCache.set(key, names);
    return names;
  } catch {
    return [];
  }
}

export function filterMunicipios(all: string[], query: string, limit = 8): string[] {
  const q = strip(query.trim());
  if (!q) return all.slice(0, limit);
  const starts: string[] = [];
  const contains: string[] = [];
  for (const name of all) {
    const n = strip(name);
    if (n.startsWith(q)) starts.push(name);
    else if (n.includes(q)) contains.push(name);
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit);
}
