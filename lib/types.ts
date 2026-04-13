export type Sexo = "masculino" | "feminino";
export type Objetivo = "emagrecer" | "manter" | "ganhar_massa" | "saude_geral";
export type NivelAtividade =
  | "sedentario"
  | "leve"
  | "moderado"
  | "intenso";
export type Orcamento = "economico" | "medio" | "premium";

export type PerfilEntrada = {
  sexo: Sexo;
  idade: number;
  alturaCm: number;
  pesoKg: number;
  atividade: NivelAtividade;
  objetivo: Objetivo;
  orcamento: Orcamento;
  vegetariano: boolean;
  maxTempoCozinhaMin: number;
};

export type MacrosDia = {
  calorias: number;
  proteinaG: number;
  carboidratoG: number;
  gorduraG: number;
};

export type ResultadoMetabolismo = {
  tdee: number;
  caloriasAlvo: number;
  macros: MacrosDia;
  observacoes: string[];
};

export type Ingrediente = {
  nome: string;
  quantidade: number;
  unidade: string;
};

export type Refeicao = {
  id: string;
  nome: string;
  tipo: "cafe" | "almoco" | "jantar";
  calorias: number;
  proteinaG: number;
  carboidratoG: number;
  gorduraG: number;
  orcamento: Orcamento;
  vegetariano: boolean;
  tempoMin: number;
  ingredientes: Ingrediente[];
};

export type DiaCardapio = {
  dia: string;
  refeicoes: Refeicao[];
  totais: MacrosDia;
};
