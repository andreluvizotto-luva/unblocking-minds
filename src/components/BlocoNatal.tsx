"use client";

// Bloco "Especial de Natal" da tela inicial: dá acesso direto a cada prática
// natalina. As aulas usam o assunto do tema de Natal (ver tema-sazonal.ts) com
// o formato de cada atividade; os games abrem já na edição de Natal.

import React from "react";
import { Pinheiro } from "./TemaSazonal";

export type FormatoNatal = "listening_speaking" | "writing_grammar" | "reading" | "full";

const ATIVIDADES: { formato: FormatoNatal; icone: string; cor: string; titulo: string; texto: string; habilidades: string }[] = [
  {
    formato: "listening_speaking",
    icone: "🎙️",
    cor: "#ef5b5b",
    titulo: "Desejos de Natal",
    texto: "Ouça uma ligação de Natal, faça os seus desejos à mesa e gere um cartão para enviar.",
    habilidades: "Listening + Speaking",
  },
  {
    formato: "writing_grammar",
    icone: "✉️",
    cor: "#d9b24e",
    titulo: "Carta ao Papai Noel",
    texto: "Peça três coisas que não se compram e pratique I wish, I hope, will e going to.",
    habilidades: "Writing + Grammar",
  },
  {
    formato: "reading",
    icone: "🌍",
    cor: "#2f8a4f",
    titulo: "Natal pelo mundo",
    texto: "Do KFC no Japão ao Natal no verão da Austrália: curiosidades reais.",
    habilidades: "Reading",
  },
  {
    formato: "full",
    icone: "⭐",
    cor: "#7fb4e0",
    titulo: "Aula completa de Natal",
    texto: "Todas as atividades de Natal em uma aula só, com cartão no final.",
    habilidades: "5 habilidades",
  },
];

const GAMES: { id: string; icone: string; titulo: string }[] = [
  { id: "quiz", icone: "❓", titulo: "Quiz de Natal" },
  { id: "guess", icone: "🔍", titulo: "Personagens de Natal" },
  { id: "words", icone: "🔤", titulo: "Palavra de Natal" },
];

export function BlocoNatal({
  onAula,
  onGame,
  ocupado,
}: {
  onAula: (formato: FormatoNatal) => void;
  onGame: (id: string) => void;
  // Há uma aula em andamento: os botões de aula só escolhem, sem começar.
  ocupado?: boolean;
}) {
  return (
    <section
      className="fade-in-up"
      aria-labelledby="bloco-natal-titulo"
      style={{
        marginBottom: 16,
        borderRadius: 20,
        padding: "18px 16px 16px",
        background: "linear-gradient(160deg, rgba(239,91,91,.28), rgba(243,207,107,.14) 60%, rgba(47,138,79,.22))",
        border: "1px solid rgba(243,207,107,.45)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <Pinheiro size={34} />
        <div style={{ minWidth: 0 }}>
          <h2 id="bloco-natal-titulo" style={{ margin: 0, fontFamily: "'Poppins', sans-serif", fontSize: 19, fontWeight: 600, letterSpacing: "-0.01em" }}>
            Especial de Natal
          </h2>
          <div style={{ fontFamily: "'Caveat', cursive", fontSize: 19, color: "var(--mustard-bright)", lineHeight: 1.1 }}>
            Práticas natalinas até 26 de dezembro
          </div>
        </div>
      </div>
      {ocupado && (
        <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--muted-on-dark)" }}>
          Termine ou descarte a aula em andamento para começar uma prática de Natal.
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10, marginTop: 12 }}>
        {ATIVIDADES.map((a) => (
          <button
            key={a.formato}
            onClick={() => onAula(a.formato)}
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-start",
              textAlign: "left",
              padding: 14,
              borderRadius: 16,
              border: "none",
              background: "var(--card, #fffaf3)",
              color: "var(--ink)",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <span
              aria-hidden="true"
              style={{ width: 40, height: 40, borderRadius: 999, background: a.cor, display: "grid", placeItems: "center", fontSize: 19, flexShrink: 0 }}
            >
              {a.icone}
            </span>
            <span style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
              <span style={{ fontFamily: "'Poppins', sans-serif", fontSize: 15, fontWeight: 600 }}>{a.titulo}</span>
              <span style={{ fontSize: 12.5, lineHeight: 1.4, color: "var(--muted)" }}>{a.texto}</span>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: "#b3262d", marginTop: 2 }}>
                {a.habilidades} · {ocupado ? "Escolher" : "Começar"} →
              </span>
            </span>
          </button>
        ))}
      </div>

      <div style={{ marginTop: 14, fontSize: 11.5, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted-on-dark)" }}>
        Games · edição de Natal
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => onGame(g.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,250,243,.35)",
              background: "rgba(255,250,243,.1)",
              color: "var(--ink-on-dark)",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <span aria-hidden="true">{g.icone}</span>
            {g.titulo}
          </button>
        ))}
      </div>
    </section>
  );
}
