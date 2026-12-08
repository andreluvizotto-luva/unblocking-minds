import React from "react";

// Moldura das páginas públicas de texto (privacidade, termos, exclusão de
// conta, aviso do app). Server component, sem estado: as lojas abrem esses
// endereços sem login, então nada aqui pode depender de sessão.
export function PaginaInformativa({ titulo, atualizadoEm, children }: { titulo: string; atualizadoEm?: string; children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)", padding: "32px 16px 48px" }}>
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          background: "var(--card)",
          border: "1px solid var(--line)",
          borderRadius: 4,
          padding: "28px 24px",
          fontSize: 15,
          lineHeight: 1.65,
          color: "var(--ink)",
        }}
      >
        <a href="/" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, color: "var(--ink)", textDecoration: "none" }}>
          +Unblocking
        </a>
        <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 26, margin: "14px 0 4px" }}>{titulo}</h1>
        {atualizadoEm && <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>Atualizado em {atualizadoEm}</p>}
        {children}
      </main>
    </div>
  );
}

export const CONTATO_WHATSAPP = "https://wa.me/c/5515974065619";
