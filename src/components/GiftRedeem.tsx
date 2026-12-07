"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { PhysicalButton } from "@/components/ui";

const CHAVE = "codigoPresente";

// Caixa de resgate do cartão presente, usada em /gift e em /gift/resgatar.
// Quem ainda não entrou guarda o código no aparelho, faz login (ou cria a
// conta) e volta para /gift/resgatar com ele preenchido.
export function GiftRedeem({ style }: { style?: React.CSSProperties }) {
  const router = useRouter();
  const [codigo, setCodigo] = useState("");
  const [logado, setLogado] = useState<boolean | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [ate, setAte] = useState<string | null>(null);

  useEffect(() => {
    const daUrl = new URLSearchParams(window.location.search).get("codigo");
    let guardado = "";
    try {
      guardado = localStorage.getItem(CHAVE) || "";
      // Sai do aparelho assim que chega aqui: senão a página inicial
      // continuaria mandando a pessoa de volta, mesmo com um código errado.
      localStorage.removeItem(CHAVE);
    } catch {}
    setCodigo((daUrl || guardado).toUpperCase());
    supabaseBrowser()
      .auth.getUser()
      .then(({ data }) => setLogado(!!data.user));
  }, []);

  function guardar() {
    try {
      localStorage.setItem(CHAVE, codigo.trim());
    } catch {}
  }

  async function resgatar(e?: React.FormEvent) {
    e?.preventDefault();
    setErro("");
    if (!codigo.trim()) return setErro("Digite o código do cartão.");
    if (!logado) {
      guardar();
      router.push("/login?next=/gift/resgatar");
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch("/api/gift/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codigo }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        guardar();
        router.push("/login?next=/gift/resgatar");
        return;
      }
      if (data.ok) {
        try {
          localStorage.removeItem(CHAVE);
        } catch {}
        // O app guarda o motivo do bloqueio na sessão; com o acesso renovado
        // ele não vale mais.
        try {
          sessionStorage.removeItem("blockReason");
        } catch {}
        setAte(data.accessUntil);
      } else setErro(data.error || "Não foi possível resgatar agora.");
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
    }
    setEnviando(false);
  }

  return (
    <div style={{ background: "var(--card)", color: "var(--ink)", borderRadius: 16, padding: "26px 22px", ...style }}>
      {ate ? (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontFamily: "'Caveat', cursive", fontWeight: 700, fontSize: 32, color: "var(--mustard-dark)", margin: 0 }}>Presente resgatado!</p>
          <p style={{ fontSize: 16, lineHeight: 1.5, margin: "8px 0 20px" }}>
            Seu acesso vai até <strong>{new Date(ate).toLocaleDateString("pt-BR")}</strong>.
          </p>
          <PhysicalButton onClick={() => router.push("/")} background="var(--teal)" color="var(--ink)" shadowColor="var(--mustard)">
            Começar a praticar
          </PhysicalButton>
        </div>
      ) : (
        <form onSubmit={resgatar}>
          <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 22, margin: "0 0 6px" }}>Resgatar presente</h2>
          <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.5, margin: "0 0 18px" }}>
            Digite o código que você recebeu. São 4 meses de acesso, somados ao que você já tiver.
          </p>
          <label htmlFor="r-codigo" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
            Código
          </label>
          <input
            id="r-codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="UNB-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 10,
              border: "1px solid var(--line)",
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 600,
              fontSize: 22,
              letterSpacing: ".06em",
              textAlign: "center",
              color: "var(--ink)",
              background: "#fff",
            }}
          />
          {erro && (
            <p role="alert" style={{ color: "var(--wine)", fontSize: 14, margin: "12px 0 0" }}>
              {erro}
            </p>
          )}
          <PhysicalButton disabled={enviando || logado === null} background="var(--teal)" color="var(--ink)" shadowColor="var(--mustard)" style={{ marginTop: 18 }}>
            {enviando ? "Resgatando…" : logado === false ? "Entrar e resgatar" : "Resgatar"}
          </PhysicalButton>
          {logado === false && (
            <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", margin: "12px 0 0" }}>
              Ainda não tem conta? Na próxima tela é só tocar em criar conta. O código fica guardado neste aparelho.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
