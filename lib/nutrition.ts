import type {
  MacrosDia,
  NivelAtividade,
  Objetivo,
  PerfilEntrada,
  ResultadoMetabolismo,
  Sexo,
} from "./types";

/** Fator de atividade (valores clássicos para TDEE). */
function fatorAtividade(n: NivelAtividade): number {
  switch (n) {
    case "sedentario":
      return 1.2;
    case "leve":
      return 1.375;
    case "moderado":
      return 1.55;
    case "intenso":
      return 1.725;
  }
}

/** Mifflin–St Jeor (kcal/dia). */
export function calcularTMB(pesoKg: number, alturaCm: number, idade: number, sexo: Sexo): number {
  const base = 10 * pesoKg + 6.25 * alturaCm - 5 * idade;
  return sexo === "masculino" ? base + 5 : base - 161;
}

function ajusteCalorico(objetivo: Objetivo): number {
  switch (objetivo) {
    case "emagrecer":
      return -400;
    case "manter":
    case "saude_geral":
      return 0;
    case "ganhar_massa":
      return 350;
  }
}

function proteinaPorKg(objetivo: Objetivo): number {
  switch (objetivo) {
    case "emagrecer":
      return 2.0;
    case "manter":
      return 1.6;
    case "saude_geral":
      return 1.7;
    case "ganhar_massa":
      return 2.0;
  }
}

/** Gordura mínima (g/kg) para evitar planos irreais em déficit agressivo. */
const GORDURA_MIN_G_KG = 0.7;

export function calcularPlanoNutricional(perfil: PerfilEntrada): ResultadoMetabolismo {
  const observacoes: string[] = [];
  const tmb = calcularTMB(perfil.pesoKg, perfil.alturaCm, perfil.idade, perfil.sexo);
  const tdee = Math.round(tmb * fatorAtividade(perfil.atividade));
  let caloriasAlvo = Math.round(tdee + ajusteCalorico(perfil.objetivo));

  const minSeguranca = perfil.sexo === "feminino" ? 1200 : 1500;
  if (caloriasAlvo < minSeguranca) {
    observacoes.push(
      `O alvo (${caloriasAlvo} kcal) ficou abaixo de um limite comum de segurança (${minSeguranca} kcal). Ajustamos para esse mínimo para a demo — em uso real isso exigiria acompanhamento profissional.`,
    );
    caloriasAlvo = minSeguranca;
  }

  const proteinaG = Math.round(perfil.pesoKg * proteinaPorKg(perfil.objetivo));
  let gorduraG = Math.max(
    Math.round(perfil.pesoKg * GORDURA_MIN_G_KG),
    Math.round((caloriasAlvo * 0.28) / 9),
  );
  let carboidratoG = Math.round((caloriasAlvo - proteinaG * 4 - gorduraG * 9) / 4);
  if (carboidratoG < 40) {
    observacoes.push(
      "Carboidrato ficou baixo com essas premissas; reduzimos um pouco a gordura alvo para equilibrar (ainda assim, revise com cautela).",
    );
    gorduraG = Math.max(Math.round(perfil.pesoKg * GORDURA_MIN_G_KG), gorduraG - 15);
    carboidratoG = Math.round((caloriasAlvo - proteinaG * 4 - gorduraG * 9) / 4);
  }

  const macros: MacrosDia = {
    calorias: caloriasAlvo,
    proteinaG,
    carboidratoG: Math.max(carboidratoG, 40),
    gorduraG,
  };

  observacoes.push(
    "Estimativas educacionais: não substituem avaliação clínica ou nutricional individualizada.",
  );

  return { tdee, caloriasAlvo, macros, observacoes };
}

export function macrosDeRefeicoes(refeicoes: { calorias: number; proteinaG: number; carboidratoG: number; gorduraG: number }[]): MacrosDia {
  return refeicoes.reduce<MacrosDia>(
    (acc, r) => ({
      calorias: acc.calorias + r.calorias,
      proteinaG: acc.proteinaG + r.proteinaG,
      carboidratoG: acc.carboidratoG + r.carboidratoG,
      gorduraG: acc.gorduraG + r.gorduraG,
    }),
    { calorias: 0, proteinaG: 0, carboidratoG: 0, gorduraG: 0 },
  );
}
