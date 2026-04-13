"use client";

import { useMemo, useState } from "react";
import { CATALOGO, orcamentoPermite } from "@/lib/catalog";
import { calcularPlanoNutricional } from "@/lib/nutrition";
import { gerarCardapioSemanal, listaDeCompras } from "@/lib/planner";
import type {
  DiaCardapio,
  NivelAtividade,
  Objetivo,
  Orcamento,
  PerfilEntrada,
  Refeicao,
} from "@/lib/types";

const defaultPerfil: PerfilEntrada = {
  sexo: "feminino",
  idade: 26,
  alturaCm: 165,
  pesoKg: 68,
  atividade: "sedentario",
  objetivo: "emagrecer",
  orcamento: "economico",
  vegetariano: false,
  maxTempoCozinhaMin: 45,
};

function vegetarianoPorTexto(texto: string): boolean {
  return /vegetar|vegan/i.test(texto);
}

function filtrarAlternativas(perfil: PerfilEntrada, tipo: Refeicao["tipo"], atualId: string): Refeicao[] {
  return CATALOGO.filter(
    (m) =>
      m.tipo === tipo &&
      m.id !== atualId &&
      orcamentoPermite(perfil.orcamento, m.orcamento) &&
      (!perfil.vegetariano || m.vegetariano) &&
      m.tempoMin <= perfil.maxTempoCozinhaMin,
  );
}

const ATIVIDADE_LABEL: Record<NivelAtividade, string> = {
  sedentario: "😴 Sedentário",
  leve: "🚶 Leve",
  moderado: "🏃 Moderado",
  intenso: "🔥 Intenso",
};

export default function NutriApp() {
  const [nome, setNome] = useState("");
  const [restricoes, setRestricoes] = useState("");
  const [perfil, setPerfil] = useState<PerfilEntrada>(defaultPerfil);
  const [dias, setDias] = useState<DiaCardapio[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const perfilEfetivo = useMemo(
    () => ({ ...perfil, vegetariano: vegetarianoPorTexto(restricoes) }),
    [perfil, restricoes],
  );

  const plano = useMemo(() => calcularPlanoNutricional(perfilEfetivo), [perfilEfetivo]);
  const compras = useMemo(() => (dias ? listaDeCompras(dias) : []), [dias]);

  function gerar() {
    setErro(null);
    try {
      setDias(gerarCardapioSemanal(perfilEfetivo, plano.macros));
    } catch (e) {
      setDias(null);
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o cardápio.");
    }
  }

  function trocarRefeicao(diaIdx: number, refIdx: number) {
    if (!dias) return;
    const dia = dias[diaIdx];
    const atual = dia.refeicoes[refIdx];
    const alts = filtrarAlternativas(perfilEfetivo, atual.tipo, atual.id);
    if (!alts.length) return;
    const nova = alts[Math.floor(Math.random() * alts.length)];
    const novasRefeicoes = dia.refeicoes.map((r, i) => (i === refIdx ? nova : r));
    const novoDia: DiaCardapio = {
      ...dia,
      refeicoes: novasRefeicoes,
      totais: novasRefeicoes.reduce(
        (acc, r) => ({
          calorias: acc.calorias + r.calorias,
          proteinaG: acc.proteinaG + r.proteinaG,
          carboidratoG: acc.carboidratoG + r.carboidratoG,
          gorduraG: acc.gorduraG + r.gorduraG,
        }),
        { calorias: 0, proteinaG: 0, carboidratoG: 0, gorduraG: 0 },
      ),
    };
    setDias(dias.map((d, i) => (i === diaIdx ? novoDia : d)));
  }

  const objetivoOpts: { id: Objetivo; label: string }[] = [
    { id: "emagrecer", label: "🔥 Emagrecer" },
    { id: "ganhar_massa", label: "💪 Ganhar massa" },
    { id: "manter", label: "⚖️ Manutenção" },
    { id: "saude_geral", label: "🌱 Saúde geral" },
  ];

  const orcamentoOpts: { id: Orcamento; label: string }[] = [
    { id: "economico", label: "💰 Econômico" },
    { id: "medio", label: "💳 Moderado" },
    { id: "premium", label: "💎 Sem limite" },
  ];

  return (
    <>
      <div className="nutri-shell">
        <header className="nutri-brand">
          <div className="nutri-brandIcon" aria-hidden>
            🥗
          </div>
          <div className="nutri-brandText">
            <strong>NutriIA</strong>
            <span className="nutri-brandTag">Plano alimentar inteligente</span>
          </div>
        </header>

        <div className="nutri-hero">
          <h1>Seu plano personalizado</h1>
          <p>Preencha seus dados e o app monta macros + cardápio da semana + lista de compras.</p>
        </div>

        <section className="nutri-card">
          <div className="nutri-field">
            <label className="nutri-label" htmlFor="nome">
              Nome
            </label>
            <input
              id="nome"
              className="nutri-input"
              placeholder="Como posso te chamar?"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="nutri-field">
            <span className="nutri-label">Sexo</span>
            <div className="nutri-toggleRow">
              <button
                type="button"
                className={`nutri-chip ${perfil.sexo === "feminino" ? "nutri-chipActive" : ""}`}
                onClick={() => setPerfil({ ...perfil, sexo: "feminino" })}
              >
                👩 Feminino
              </button>
              <button
                type="button"
                className={`nutri-chip ${perfil.sexo === "masculino" ? "nutri-chipActive" : ""}`}
                onClick={() => setPerfil({ ...perfil, sexo: "masculino" })}
              >
                👨 Masculino
              </button>
            </div>
          </div>

          <div className="nutri-field">
            <div className="nutri-row3">
              <div>
                <label className="nutri-label" htmlFor="idade">
                  Idade
                </label>
                <input
                  id="idade"
                  className="nutri-input"
                  type="number"
                  min={14}
                  max={90}
                  placeholder="anos"
                  value={perfil.idade || ""}
                  onChange={(e) => setPerfil({ ...perfil, idade: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="nutri-label" htmlFor="peso">
                  Peso
                </label>
                <input
                  id="peso"
                  className="nutri-input"
                  type="number"
                  min={35}
                  max={220}
                  step="0.1"
                  placeholder="kg"
                  value={perfil.pesoKg || ""}
                  onChange={(e) => setPerfil({ ...perfil, pesoKg: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="nutri-label" htmlFor="altura">
                  Altura
                </label>
                <input
                  id="altura"
                  className="nutri-input"
                  type="number"
                  min={120}
                  max={220}
                  placeholder="cm"
                  value={perfil.alturaCm || ""}
                  onChange={(e) => setPerfil({ ...perfil, alturaCm: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>

          <div className="nutri-field">
            <span className="nutri-label">Objetivo</span>
            <div className="nutri-grid2">
              {objetivoOpts.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`nutri-chip nutri-chipSm ${perfil.objetivo === o.id ? "nutri-chipActive" : ""}`}
                  onClick={() => setPerfil({ ...perfil, objetivo: o.id })}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="nutri-field">
            <label className="nutri-label" htmlFor="atividade">
              Nível de atividade
            </label>
            <select
              id="atividade"
              className="nutri-select"
              value={perfil.atividade}
              onChange={(e) => setPerfil({ ...perfil, atividade: e.target.value as NivelAtividade })}
            >
              {(Object.keys(ATIVIDADE_LABEL) as NivelAtividade[]).map((k) => (
                <option key={k} value={k}>
                  {ATIVIDADE_LABEL[k]}
                </option>
              ))}
            </select>
          </div>

          <div className="nutri-field">
            <span className="nutri-label">Orçamento</span>
            <div className="nutri-gridOrc">
              {orcamentoOpts.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`nutri-chip nutri-chipSm ${perfil.orcamento === o.id ? "nutri-chipActive" : ""}`}
                  onClick={() => setPerfil({ ...perfil, orcamento: o.id })}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="nutri-field">
            <label className="nutri-label" htmlFor="restricoes">
              Restrições alimentares
            </label>
            <textarea
              id="restricoes"
              className="nutri-textarea"
              placeholder="Ex: lactose, glúten, vegetariano..."
              value={restricoes}
              onChange={(e) => setRestricoes(e.target.value)}
            />
            {perfilEfetivo.vegetariano ? (
              <p className="nutri-mutedBlock" style={{ marginTop: 8 }}>
                Detectamos preferência <strong>vegetariana/vegana</strong> no texto — o cardápio filtra carnes/peixes.
              </p>
            ) : null}
          </div>

          <div className="nutri-field">
            <label className="nutri-label" htmlFor="tempo">
              Tempo máx. na cozinha (min)
            </label>
            <input
              id="tempo"
              className="nutri-input"
              type="number"
              min={10}
              max={120}
              value={perfil.maxTempoCozinhaMin}
              onChange={(e) => setPerfil({ ...perfil, maxTempoCozinhaMin: Number(e.target.value) })}
            />
          </div>

          <button className="nutri-cta" type="button" onClick={gerar}>
            🍲 Gerar meu cardápio da semana
          </button>

          {erro ? <div className="nutri-warn">{erro}</div> : null}
        </section>
      </div>

      <div className="nutri-shell-wide">
        <section className="nutri-card">
          <h2 className="nutri-resultsTitle">
            {nome.trim() ? `Olá, ${nome.trim()} — ` : null}Resultados
          </h2>

          <div className="nutri-pills">
            <div className="nutri-pill">
              TDEE: <strong>{plano.tdee} kcal</strong>
            </div>
            <div className="nutri-pill">
              Alvo/dia: <strong>{plano.caloriasAlvo} kcal</strong>
            </div>
          </div>

          <div className="nutri-kpiRow">
            <div className="nutri-kpi">
              <div className="v">{plano.macros.proteinaG} g</div>
              <div className="k">Proteína</div>
            </div>
            <div className="nutri-kpi">
              <div className="v">{plano.macros.carboidratoG} g</div>
              <div className="k">Carboidrato</div>
            </div>
            <div className="nutri-kpi">
              <div className="v">{plano.macros.gorduraG} g</div>
              <div className="k">Gordura</div>
            </div>
            <div className="nutri-kpi">
              <div className="v">{plano.macros.calorias}</div>
              <div className="k">kcal alvo</div>
            </div>
          </div>

          {plano.observacoes.length ? (
            <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
              {plano.observacoes.map((o) => (
                <div key={o} className="nutri-warn">
                  {o}
                </div>
              ))}
            </div>
          ) : null}

          {!dias ? (
            <p className="nutri-mutedBlock">
              Toque no botão verde acima para gerar o plano de 7 dias e a lista de compras agregada.
            </p>
          ) : (
            <>
              <h3 className="nutri-sectionTitle" style={{ marginTop: 22 }}>
                Cardápio (7 dias)
              </h3>
              <p className="nutri-mutedBlock" style={{ marginTop: -6 }}>
                Cada dia aproxima o alvo. Use “Trocar” para variar uma refeição.
              </p>

              <div style={{ marginTop: 14 }}>
                {dias.map((d, diaIdx) => (
                  <div key={d.dia} className="nutri-day">
                    <h3>
                      {d.dia}{" "}
                      <span className="nutri-mealMeta">
                        · {d.totais.calorias} kcal · P{d.totais.proteinaG} C{d.totais.carboidratoG} G{d.totais.gorduraG}
                      </span>
                    </h3>

                    {d.refeicoes.map((r, refIdx) => (
                      <div key={`${d.dia}-${r.id}-${refIdx}`} className="nutri-meal">
                        <div className="nutri-mealHead">
                          <div>
                            <div className="nutri-mealName">
                              {r.tipo === "cafe" ? "Café" : r.tipo === "almoco" ? "Almoço" : "Jantar"}: {r.nome}
                            </div>
                            <div className="nutri-mealMeta">
                              {r.calorias} kcal · {r.tempoMin} min · {r.orcamento}
                              {r.vegetariano ? " · vegetariano" : ""}
                            </div>
                          </div>
                          <button className="nutri-btnGhost" type="button" onClick={() => trocarRefeicao(diaIdx, refIdx)}>
                            Trocar
                          </button>
                        </div>
                        <ul className="nutri-ing">
                          {r.ingredientes.map((ing) => (
                            <li key={`${r.id}-${ing.nome}`}>
                              {ing.nome}: {ing.quantidade} {ing.unidade}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <h3 className="nutri-sectionTitle" style={{ marginTop: 8 }}>
                Lista de compras
              </h3>
              <ul className="nutri-list">
                {compras.map((c) => (
                  <li key={`${c.nome}-${c.unidade}`}>
                    <strong>{c.nome}</strong>: {Math.round(c.quantidade * 10) / 10} {c.unidade}
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="nutri-footer">
            Protótipo educacional: não substitui nutricionista ou médico. Alergias e doenças exigem validação humana.
          </p>
        </section>
      </div>
    </>
  );
}
