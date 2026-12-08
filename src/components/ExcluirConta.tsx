"use client";

import React, { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Button } from "@/components/ui";

// "Excluir minha conta", exigido pela App Store e pela Google Play para todo
// app que permite criar conta. A exclusão em si acontece no servidor
// (/api/profile/delete-account); aqui é só a confirmação digitada.
export function ExcluirConta({ isAdmin }: { isAdmin: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  if (isAdmin) return null;

  async function excluir() {
    setOcupado(true);
    setErro("");
    try {
      const res = await fetch("/api/profile/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmacao: texto.trim().toUpperCase() }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErro(d.error || "Não foi possível excluir a conta agora.");
        setOcupado(false);
        return;
      }
      // O usuário já não existe; signOut só limpa os cookies locais.
      await supabaseBrowser().auth.signOut().catch(() => {});
      window.location.href = "/login?conta=excluida";
    } catch {
      setErro("Sem conexão. Tente de novo em instantes.");
      setOcupado(false);
    }
  }

  return (
    <div style={{ marginTop: 14 }}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        style={{ background: "none", border: "none", padding: 0, fontSize: 13, color: "var(--coral)", cursor: "pointer", textDecoration: "underline" }}
      >
        {aberto ? "Cancelar exclusão" : "Excluir minha conta"}
      </button>
      {aberto && (
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <p style={{ fontSize: 13, lineHeight: 1.5, margin: 0 }}>
            Isso apaga para sempre sua conta, suas aulas, relatórios, conquistas, foto e histórico de pagamentos. Não dá
            para desfazer. Se você tem assinatura ou mensalidade em andamento, o tempo restante também é perdido.
          </p>
          <label style={{ fontSize: 13 }}>
            Para confirmar, digite <strong>EXCLUIR</strong>:
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              style={{ display: "block", width: "100%", marginTop: 6, border: "1px solid var(--line)", borderRadius: 3, padding: "9px 12px", fontSize: 14.5, background: "#fbf8f1" }}
            />
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Button onClick={excluir} disabled={ocupado || texto.trim().toUpperCase() !== "EXCLUIR"} style={{ padding: "9px 18px" }}>
              {ocupado ? "Excluindo…" : "Excluir conta"}
            </Button>
            {erro && <span style={{ fontSize: 12.5, color: "var(--coral)", fontWeight: 600 }}>{erro}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
