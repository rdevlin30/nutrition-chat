// ViaCEP lookup — fills bairro, município and UF from a Brazilian CEP.
// Values returned are editable by the client afterwards.

export interface CepResult {
  logradouro?: string;
  bairro?: string;
  localidade?: string; // município
  uf?: string;
}

export async function lookupCep(cep: string): Promise<CepResult | null> {
  const digits = cep.replace(/\D/g, '');
  if (digits.length !== 8) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    if (!res.ok) return null;
    const data = (await res.json()) as CepResult & { erro?: boolean };
    if (data.erro) return null;
    return {
      logradouro: data.logradouro,
      bairro: data.bairro,
      localidade: data.localidade,
      uf: data.uf,
    };
  } catch {
    return null;
  }
}
