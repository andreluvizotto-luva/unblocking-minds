"use client";

import React, { useEffect, useState } from "react";
import { Lockup, PhysicalButton } from "@/components/ui";
import { GiftRedeem } from "@/components/GiftRedeem";

// Página pública de venda do cartão presente. Quem compra não precisa de
// conta: o código chega no e-mail e na página de volta do pagamento.
const INCLUSO = [
  { t: "Aulas sob medida", d: "Leitura, escuta, gramática, escrita e conversa, no nível e no assunto que a pessoa escolher." },
  { t: "Treino de fala", d: "Grava a voz, recebe a correção e repete, sem vergonha de errar." },
  { t: "Jogos de palavras", d: "Quiz, adivinhação e formação de palavras para praticar em poucos minutos por dia." },
];

const PASSOS = [
  { n: "1", t: "Você compra", d: "Pix ou cartão, pela InfinitePay." },
  { n: "2", t: "Recebe o código", d: "Por e-mail, com um cartão pronto para enviar." },
  { n: "3", t: "Quem ganha resgata", d: "Aqui mesmo, no botão Resgatar presente, e ganha 120 dias de acesso." },
];

export default function PresentePage() {
  const [form, setForm] = useState({ buyerName: "", buyerEmail: "", recipientName: "", message: "", site: "" });
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  // A mesma página serve para comprar e para resgatar: o botão do topo troca
  // o formulário da direita pela caixa de resgate.
  const [aba, setAba] = useState<"comprar" | "resgatar">("comprar");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("resgatar") || q.has("codigo") || window.location.hash === "#resgatar") setAba("resgatar");
  }, []);
  function abrirResgate() {
    setAba("resgatar");
    setTimeout(() => document.getElementById("caixa-gift")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function comprar(e?: React.FormEvent) {
    e?.preventDefault();
    setErro("");
    if (form.buyerName.trim().length < 2) return setErro("Escreva o seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.buyerEmail.trim())) return setErro("Confira o seu e-mail: é para ele que enviamos o código.");
    setEnviando(true);
    try {
      const res = await fetch("/api/gift/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setErro(data.error || "Não foi possível abrir o pagamento agora. Tente de novo.");
    } catch {
      setErro("Sem conexão. Confira a internet e tente de novo.");
    }
    setEnviando(false);
  }

  const campo: React.CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    borderRadius: 10,
    border: "1px solid var(--line)",
    fontFamily: "'Work Sans', sans-serif",
    fontSize: 16,
    color: "var(--ink)",
    background: "#fff",
  };
  const rotulo: React.CSSProperties = { display: "block", fontSize: 13, fontWeight: 600, color: "var(--ink)", marginBottom: 6 };

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)", color: "var(--ink-on-dark)", fontFamily: "'Work Sans', sans-serif" }}>
      <div style={{ maxWidth: 980, margin: "0 auto", padding: "28px 18px 56px" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <a href="/" style={{ textDecoration: "none" }} aria-label="+Unblocking">
            <Lockup size={22} />
          </a>
          <button
            type="button"
            onClick={abrirResgate}
            style={{
              minHeight: 42,
              padding: "0 18px",
              borderRadius: 999,
              border: "2px solid var(--mustard-bright)",
              background: aba === "resgatar" ? "var(--mustard-bright)" : "transparent",
              color: aba === "resgatar" ? "var(--ink)" : "var(--mustard-bright)",
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Resgatar presente
          </button>
        </header>

        <div className="presente-grade">
          <section>
            <p style={{ fontFamily: "'Caveat', cursive", fontWeight: 700, fontSize: 34, color: "var(--mustard-bright)", margin: "34px 0 4px" }}>
              Cartão presente
            </p>
            <h1 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "clamp(30px, 5vw, 44px)", lineHeight: 1.1, margin: 0, textWrap: "balance" }}>
              Dê liberdade de presente
            </h1>
            <p style={{ fontSize: 18, lineHeight: 1.5, color: "var(--muted-on-dark)", margin: "14px 0 22px", maxWidth: 480 }}>
              Para quem quer tirar a ferrugem e voltar a falar inglês sem depender de professor, no próprio ritmo.
            </p>

            <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 800, fontSize: 40, color: "var(--teal)" }}>R$ 201</span>
              <span style={{ fontSize: 16 }}>
                <strong>4 meses</strong> de acesso: 3 meses + 1 mês de bônus
              </span>
            </div>
            <p style={{ fontSize: 14, color: "var(--muted-on-dark)", margin: "6px 0 28px" }}>Pagamento único, sem renovação automática.</p>
            <button
              type="button"
              className="gift-so-celular"
              onClick={() => {
                setAba("comprar");
                setTimeout(() => document.getElementById("caixa-gift")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
              }}
              style={{ width: "100%", minHeight: 52, marginBottom: 28, borderRadius: 14, border: "none", background: "var(--teal)", color: "var(--ink)", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, cursor: "pointer" }}
            >
              Comprar agora
            </button>

            <div style={{ display: "grid", gap: 16 }}>
              {INCLUSO.map((i) => (
                <div key={i.t} style={{ borderLeft: "3px solid var(--teal)", paddingLeft: 14 }}>
                  <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16 }}>{i.t}</div>
                  <div style={{ fontSize: 15, lineHeight: 1.5, color: "var(--muted-on-dark)" }}>{i.d}</div>
                </div>
              ))}
            </div>

            <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 18, margin: "34px 0 14px" }}>Como funciona</h2>
            <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
              {PASSOS.map((p) => (
                <li key={p.n} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span
                    style={{
                      flexShrink: 0,
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      background: "var(--mustard-bright)",
                      color: "var(--ink)",
                      fontFamily: "'Poppins', sans-serif",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {p.n}
                  </span>
                  <span style={{ fontSize: 15, lineHeight: 1.5 }}>
                    <strong>{p.t}.</strong> <span style={{ color: "var(--muted-on-dark)" }}>{p.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {aba === "resgatar" ? (
            <div id="caixa-gift" className="gift-lateral">
              <GiftRedeem style={{ boxShadow: "0 10px 30px rgba(8,12,40,.35)" }} />
              <p style={{ fontSize: 14, color: "var(--muted-on-dark)", textAlign: "center", margin: "14px 0 0" }}>
                Quer dar de presente?{" "}
                <button type="button" onClick={() => setAba("comprar")} style={{ background: "none", border: "none", padding: 0, color: "var(--mustard-bright)", textDecoration: "underline", font: "inherit", cursor: "pointer" }}>
                  Comprar um cartão
                </button>
              </p>
            </div>
          ) : (
          <form
            id="caixa-gift"
            className="gift-lateral"
            onSubmit={comprar}
            style={{ background: "var(--card)", color: "var(--ink)", borderRadius: 16, padding: "24px 22px", boxShadow: "0 10px 30px rgba(8,12,40,.35)", alignSelf: "start" }}
          >
            <h2 style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 20, margin: "0 0 4px" }}>Comprar o cartão</h2>
            <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 18px" }}>Não precisa ter conta no +Unblocking.</p>

            <div style={{ display: "grid", gap: 14 }}>
              <div>
                <label style={rotulo} htmlFor="p-nome">Seu nome</label>
                <input id="p-nome" style={campo} value={form.buyerName} onChange={set("buyerName")} maxLength={80} autoComplete="name" />
              </div>
              <div>
                <label style={rotulo} htmlFor="p-email">Seu e-mail</label>
                <input id="p-email" type="email" style={campo} value={form.buyerEmail} onChange={set("buyerEmail")} maxLength={120} autoComplete="email" />
                <span style={{ fontSize: 12, color: "var(--muted)" }}>O código chega aqui.</span>
              </div>
              <div>
                <label style={rotulo} htmlFor="p-para">Nome de quem vai ganhar <span style={{ fontWeight: 400, color: "var(--muted)" }}>(opcional)</span></label>
                <input id="p-para" style={campo} value={form.recipientName} onChange={set("recipientName")} maxLength={40} />
              </div>
              <div>
                <label style={rotulo} htmlFor="p-msg">Mensagem no cartão <span style={{ fontWeight: 400, color: "var(--muted)" }}>(opcional)</span></label>
                <textarea id="p-msg" style={{ ...campo, minHeight: 84, resize: "vertical" }} value={form.message} onChange={set("message")} maxLength={200} />
                <span style={{ fontSize: 12, color: "var(--muted)" }}>{form.message.length}/200</span>
              </div>
              {/* Campo-isca: invisível para pessoas, robôs de formulário preenchem. */}
              <input
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={form.site}
                onChange={set("site")}
                style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }}
              />
            </div>

            {erro && (
              <p role="alert" style={{ color: "var(--wine)", fontSize: 14, margin: "14px 0 0" }}>
                {erro}
              </p>
            )}

            <PhysicalButton disabled={enviando} background="var(--teal)" color="var(--ink)" shadowColor="var(--mustard)" style={{ marginTop: 18 }}>
              {enviando ? "Abrindo o pagamento…" : "Comprar por R$ 201"}
            </PhysicalButton>
            <p style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", margin: "12px 0 0" }}>
              Pix ou cartão. Já ganhou um código?{" "}
              <button type="button" onClick={abrirResgate} style={{ background: "none", border: "none", padding: 0, color: "var(--mustard-dark)", textDecoration: "underline", font: "inherit", cursor: "pointer" }}>
                Resgatar presente
              </button>
            </p>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
