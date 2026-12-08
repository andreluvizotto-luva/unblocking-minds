"use client";

import React, { useEffect, useState } from "react";
import { Card, SectionHeading, PhysicalButton } from "@/components/ui";
import { CompraApple, IDS_APPLE, registrarNoServidor, type ProdutoApple } from "@/lib/compra-apple";

// Planos no app do iPhone, cobrados pela Apple (diretriz 3.1.1). Preço e
// nome vêm do App Store Connect, já na moeda da conta Apple do aluno; os dias
// de cada plano quem decide é o servidor (src/lib/apple-iap.ts). Aqui não se
// fala de Pix, cartão ou site: a Apple recusa app que aponta outro meio de
// pagamento fora dos programas de link externo.
export function AssinaturaApple({ userId, renovar, onLiberado }: { userId: string; renovar: boolean; onLiberado: () => void }) {
  const [produtos, setProdutos] = useState<ProdutoApple[] | null>(null);
  const [escolhido, setEscolhido] = useState(IDS_APPLE[2]);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  useEffect(() => {
    CompraApple.produtos({ ids: IDS_APPLE })
      .then((r) => setProdutos(IDS_APPLE.map((id) => r.produtos.find((p) => p.id === id)).filter(Boolean) as ProdutoApple[]))
      .catch(() => {
        setProdutos([]);
        setMsg({ ok: false, texto: "Não foi possível carregar os planos agora." });
      });

    // Compras que ficaram sem confirmar (app fechado no meio, aprovação do
    // responsável chegando depois): manda ao servidor de novo.
    const processar = async (t: { jws: string; transacaoId: string }) => {
      try {
        await registrarNoServidor(t);
        onLiberado();
      } catch {}
    };
    CompraApple.pendentes()
      .then((r) => r.transacoes.forEach(processar))
      .catch(() => {});
    const ouvinte = CompraApple.addListener("transacao", processar);
    return () => {
      ouvinte.then((h) => h.remove()).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function comprar() {
    setOcupado(true);
    setMsg(null);
    try {
      const r = await CompraApple.comprar({ id: escolhido, conta: userId });
      if (r.status === "comprado") {
        await registrarNoServidor(r);
        setMsg({ ok: true, texto: "Pronto! Seu acesso foi liberado." });
        onLiberado();
      } else if (r.status === "pendente") {
        setMsg({ ok: true, texto: "Compra aguardando aprovação. Assim que for aprovada, o acesso é liberado." });
      }
    } catch (e: any) {
      setMsg({ ok: false, texto: e?.message || "Não foi possível concluir a compra agora." });
    }
    setOcupado(false);
  }

  async function restaurar() {
    setOcupado(true);
    setMsg(null);
    try {
      const r = await CompraApple.restaurar();
      let liberou = 0;
      for (const t of r.transacoes) {
        try {
          await registrarNoServidor(t);
          liberou++;
        } catch {}
      }
      setMsg({ ok: true, texto: liberou > 0 ? "Compras restauradas." : "Nenhuma compra encontrada nesta conta Apple." });
      if (liberou > 0) onLiberado();
    } catch {
      setMsg({ ok: false, texto: "Não foi possível restaurar agora." });
    }
    setOcupado(false);
  }

  const atual = produtos?.find((p) => p.id === escolhido);

  return (
    <Card>
      <SectionHeading>Escolha seu plano</SectionHeading>
      <p style={{ margin: "4px 0 14px", fontSize: 13, color: "var(--muted)" }}>Pague uma vez, sem renovação automática.</p>
      {produtos === null && <div style={{ fontSize: 13.5, color: "var(--muted)" }}>Carregando planos…</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {produtos?.map((p) => {
          const sel = p.id === escolhido;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setEscolhido(p.id)}
              aria-pressed={sel}
              style={{
                textAlign: "left",
                fontFamily: "inherit",
                cursor: "pointer",
                color: "var(--ink)",
                borderRadius: 16,
                padding: 14,
                border: `${sel ? 2 : 1.5}px solid ${sel ? "var(--mustard)" : "var(--line)"}`,
                background: sel ? "#fff8e8" : "#fbf8f1",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 15.5 }}>{p.titulo}</span>
                <span style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 18 }}>{p.preco}</span>
              </div>
              {p.descricao && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>{p.descricao}</div>}
            </button>
          );
        })}
      </div>
      <ul style={{ margin: "16px 0", paddingLeft: 18, fontSize: 13.5, lineHeight: 1.7, color: "var(--ink)" }}>
        <li>Aulas diárias de leitura, gramática, escuta, fala e escrita</li>
        <li>Correção com feedback no seu nível</li>
        <li>Games e sugestões de conteúdo em inglês</li>
      </ul>
      <PhysicalButton onClick={comprar} disabled={ocupado || !atual} background="var(--teal)" color="var(--ink)" shadowColor="var(--mustard)">
        {ocupado ? "Aguarde…" : atual ? `${renovar ? "Renovar" : "Assinar"} por ${atual.preco}` : "Assinar"}
      </PhysicalButton>
      {msg && <div style={{ fontSize: 13, marginTop: 10, color: msg.ok ? "var(--sage)" : "var(--coral)", fontWeight: 600 }}>{msg.texto}</div>}
      <p style={{ margin: "12px 0 0", fontSize: 12, lineHeight: 1.5, color: "var(--muted)" }}>
        Cobrado na sua conta Apple. Os dias novos são somados ao que ainda falta.{" "}
        <a href="/termos" style={{ color: "var(--muted)" }}>Termos</a> · <a href="/privacidade" style={{ color: "var(--muted)" }}>Privacidade</a>
      </p>
      <button
        type="button"
        onClick={restaurar}
        disabled={ocupado}
        style={{ marginTop: 10, background: "none", border: "none", padding: 0, fontSize: 13, color: "var(--ink)", textDecoration: "underline", cursor: "pointer" }}
      >
        Restaurar compras
      </button>
    </Card>
  );
}
