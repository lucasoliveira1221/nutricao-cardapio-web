import { CATALOGO, orcamentoPermite } from "./catalog";
import { macrosDeRefeicoes } from "./nutrition";
import type { DiaCardapio, MacrosDia, PerfilEntrada, Refeicao } from "./types";

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"] as const;

function filtrarPool(perfil: PerfilEntrada): Record<"cafe" | "almoco" | "jantar", Refeicao[]> {
  const pool = CATALOGO.filter((m) => {
    if (!orcamentoPermite(perfil.orcamento, m.orcamento)) return false;
    if (perfil.vegetariano && !m.vegetariano) return false;
    if (m.tempoMin > perfil.maxTempoCozinhaMin) return false;
    return true;
  });
  return {
    cafe: pool.filter((m) => m.tipo === "cafe"),
    almoco: pool.filter((m) => m.tipo === "almoco"),
    jantar: pool.filter((m) => m.tipo === "jantar"),
  };
}

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length];
}

function scoreDia(macrosAlvo: MacrosDia, totais: MacrosDia): number {
  const ec = Math.abs(totais.calorias - macrosAlvo.calorias) / Math.max(macrosAlvo.calorias, 1);
  const ep = Math.abs(totais.proteinaG - macrosAlvo.proteinaG) / Math.max(macrosAlvo.proteinaG, 1);
  const ek = Math.abs(totais.carboidratoG - macrosAlvo.carboidratoG) / Math.max(macrosAlvo.carboidratoG, 1);
  const ef = Math.abs(totais.gorduraG - macrosAlvo.gorduraG) / Math.max(macrosAlvo.gorduraG, 1);
  return ec + 1.2 * ep + 0.35 * ek + 0.35 * ef;
}

/** Monta 7 dias com café/almoço/jantar tentando aproximar os macros diários. */
export function gerarCardapioSemanal(
  perfil: PerfilEntrada,
  macrosAlvo: MacrosDia,
): DiaCardapio[] {
  const pools = filtrarPool(perfil);
  const faltando: string[] = [];
  (["cafe", "almoco", "jantar"] as const).forEach((k) => {
    if (pools[k].length === 0) faltando.push(k);
  });
  if (faltando.length) {
    throw new Error(
      `Sem refeições compatíveis para: ${faltando.join(", ")}. Afrouxe orçamento, tempo de cozinha ou restrições.`,
    );
  }

  return DIAS.map((nomeDia, idx) => {
    let melhor: Refeicao[] | null = null;
    let melhorScore = Number.POSITIVE_INFINITY;

    for (let tentativa = 0; tentativa < 120; tentativa++) {
      const cafe = pick(pools.cafe, idx + tentativa * 2);
      const almoco = pick(pools.almoco, idx * 3 + tentativa);
      const jantar = pick(pools.jantar, idx * 5 + tentativa * 4);
      const trio = [cafe, almoco, jantar];
      const totais = macrosDeRefeicoes(trio);
      const s = scoreDia(macrosAlvo, totais);
      if (s < melhorScore) {
        melhorScore = s;
        melhor = trio;
      }
    }

    const refeicoes = melhor ?? [pick(pools.cafe, idx), pick(pools.almoco, idx), pick(pools.jantar, idx)];
    return {
      dia: nomeDia,
      refeicoes,
      totais: macrosDeRefeicoes(refeicoes),
    };
  });
}

export type ItemCompra = { nome: string; quantidade: number; unidade: string };

/** Agrega ingredientes por nome+unidade (normalização simples). */
export function listaDeCompras(dias: DiaCardapio[]): ItemCompra[] {
  const mapa = new Map<string, ItemCompra>();
  for (const d of dias) {
    for (const r of d.refeicoes) {
      for (const ing of r.ingredientes) {
        const chave = `${ing.nome.toLowerCase()}|${ing.unidade}`;
        const prev = mapa.get(chave);
        if (prev) prev.quantidade += ing.quantidade;
        else mapa.set(chave, { nome: ing.nome, quantidade: ing.quantidade, unidade: ing.unidade });
      }
    }
  }
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
