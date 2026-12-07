"use client";

import React, { useEffect, useState } from "react";
import { Lockup, ProcessingAnimation } from "@/components/ui";
import { GiftCardPreview } from "@/components/GiftCard";

type Gift = { code: string; buyerName: string; recipientName: string | null; message: string | null; days: number; redeemed: boolean };

// Volta do pagamento do cartão presente (e destino do link do e-mail, só com
// o pid). Quem confirma é o servidor, consultando a InfinitePay.
export default function PresenteRetornoPage() {
  const [estado, setEstado] = useState<"checking" | "waiting" | "paid" | "error">("checking");
  const [gift, setGift] = useState<Gift | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const body = {
      pid: q.get("pid"),
      order_nsu: q.get("order_nsu"),
      transaction_nsu: q.get("transaction_nsu"),
      slug: q.get("slug"),
      receipt_url: q.get("receipt_url"),
    };
    if (!body.pid) {
      setEstado("error");
      return;
    }
    let tentativas = 0;
    let parar = false;
    const tentar = async () => {
      tentativas++;
      try {
        const res = await fetch("/api/gift/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (data.paid && data.gift) {
          setGift(data.gift);
          setEstado("paid");
          return;
        }
        if (res.status === 400 || res.status === 404) {
          setEstado("error");
          return;
        }
      } catch {}
      if (parar) return;
      if (tentativas < 6) {
        setEstado("waiting");
        setTimeout(tentar, 4000);
      } else setEstado("error");
    };
    tentar();
    return () => {
      parar = true;
    };
  }, []);

  async function copiar() {
    if (!gift) return;
    try {
      await navigator.clipboard.writeText(gift.code);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {}
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)", color: "var(--ink-on-dark)", fontFamily: "'Work Sans', sans-serif" }}>
      <div style={{ maxWidth: 520, margin: "0 auto", padding: "28px 18px 56px" }}>
        <a href="/gift" style={{ textDecoration: "none" }} aria-label="+Unblocking">
          <Lockup size={22} />
        </a>

        {(estado === "checking" || estado === "waiting") && (
          <div style={{ background: "var(--card)", color: "var(--ink)", borderRadius: 16, padding: 24, marginTop: 28 }}>
            <ProcessingAnimation
              title={estado === "checking" ? "Confirmando seu pagamento…" : "Estamos confirmando com a InfinitePay…"}
              messages={["Isso leva só alguns segundos.", "Pix costuma ser instantâneo.", "Quase lá…"]}
            />
          </div>
        )}

        {estado === "error" && (
          <div style={{ background: "var(--card)", color: "var(--ink)", borderRadius: 16, padding: 24, marginTop: 28, textAlign: "center" }}>
            <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: 20, margin: "0 0 8px" }}>Ainda não conseguimos confirmar</h1>
            <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.5, margin: "0 0 16px" }}>
              Se o pagamento foi feito, o código chega no seu e-mail assim que a InfinitePay confirmar. Você também pode tentar de novo
              em alguns minutos.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{ minHeight: 46, padding: "0 22px", borderRadius: 12, border: "none", background: "var(--teal)", color: "var(--ink)", fontFamily: "'Poppins', sans-serif", fontWeight: 600, cursor: "pointer" }}
            >
              Tentar de novo
            </button>
          </div>
        )}

        {estado === "paid" && gift && (
          <>
            <p style={{ fontFamily: "'Caveat', cursive", fontWeight: 700, fontSize: 32, color: "var(--mustard-bright)", margin: "28px 0 0" }}>
              Presente pronto!
            </p>
            <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 26, margin: "0 0 8px" }}>
              {gift.recipientName ? `O cartão de ${gift.recipientName}` : "Seu cartão presente"}
            </h1>
            <p style={{ fontSize: 15, lineHeight: 1.5, color: "var(--muted-on-dark)", margin: "0 0 18px" }}>
              Mandamos o código também para o seu e-mail. Envie o cartão para quem vai ganhar.
            </p>

            <div
              style={{
                background: "var(--card)",
                color: "var(--ink)",
                borderRadius: 14,
                padding: "14px 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".06em", color: "var(--muted)" }}>CÓDIGO</div>
                <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 24, letterSpacing: ".02em", userSelect: "all" }}>{gift.code}</div>
              </div>
              <button
                onClick={copiar}
                style={{ flexShrink: 0, minHeight: 42, padding: "0 16px", borderRadius: 10, border: "1px solid var(--line)", background: "#fff", color: "var(--ink)", fontWeight: 600, cursor: "pointer" }}
              >
                {copiado ? "Copiado!" : "Copiar"}
              </button>
            </div>

            {gift.redeemed && (
              <p style={{ fontSize: 14, color: "var(--mustard-bright)", margin: "0 0 14px" }}>Este código já foi resgatado.</p>
            )}

            <GiftCardPreview dados={gift} />

            <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 17, margin: "28px 0 10px" }}>Como resgatar</h2>
            <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: 15, lineHeight: 1.5, color: "var(--muted-on-dark)" }}>
              <li>
                Entrar em <strong style={{ color: "var(--ink-on-dark)" }}>maisunblocking.com.br/gift/resgatar</strong>
              </li>
              <li>Criar a conta (ou entrar, se já tiver uma)</li>
              <li>Digitar o código: são {gift.days} dias de acesso a partir do resgate, somados ao que a pessoa já tiver</li>
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
