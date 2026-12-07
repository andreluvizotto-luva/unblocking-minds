"use client";

import React, { useEffect, useRef, useState } from "react";

// Cartão presente desenhado no navegador (1080×1350, formato de post), para
// baixar ou compartilhar. Fica na cara da marca: navy, dourado e a fagulha.
export type DadosCartao = { code: string; recipientName: string | null; buyerName: string; message: string | null };

const W = 1080;
const H = 1350;

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of texto.split(/\s+/)) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (ctx.measureText(tentativa).width > largura && atual) {
      linhas.push(atual);
      atual = palavra;
    } else atual = tentativa;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function carregar(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

// Desenha num canvas à parte e só copia no fim: o React pode chamar duas
// vezes seguidas, e dois desenhos no mesmo canvas se misturam nas pausas
// (fontes, imagem da fagulha).
export async function desenharCartaoPresente(canvas: HTMLCanvasElement, d: DadosCartao) {
  const rascunho = document.createElement("canvas");
  rascunho.width = W;
  rascunho.height = H;
  const ctx = rascunho.getContext("2d")!;
  await document.fonts?.ready;

  // Fundo navy com um brilho dourado no alto.
  ctx.fillStyle = "#283758";
  ctx.fillRect(0, 0, W, H);
  const brilho = ctx.createRadialGradient(W / 2, 120, 40, W / 2, 120, 760);
  brilho.addColorStop(0, "rgba(246,160,23,0.28)");
  brilho.addColorStop(1, "rgba(246,160,23,0)");
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, W, H);

  // Moldura fina dourada.
  ctx.strokeStyle = "rgba(243,227,84,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Fita de presente atravessando o cartão.
  ctx.fillStyle = "rgba(246,160,23,0.9)";
  ctx.fillRect(48, 250, W - 96, 46);
  ctx.fillStyle = "#283758";
  ctx.fillRect(48, 250 + 20, W - 96, 6);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Título em letra cursiva.
  ctx.fillStyle = "#f3e354";
  ctx.font = "700 120px Caveat, cursive";
  ctx.fillText("Cartão presente", 110, 200);

  // Lockup +Unblocking com a fagulha.
  ctx.fillStyle = "#f7f5ef";
  ctx.font = "600 64px Poppins, sans-serif";
  const marca = "+Unblocking";
  ctx.fillText(marca, 110, 420);
  const spark = await carregar("/spark.png");
  if (spark) ctx.drawImage(spark, 110 + ctx.measureText(marca).width + 12, 366, 66, 66);

  ctx.fillStyle = "#f6a017";
  ctx.font = "700 76px Poppins, sans-serif";
  ctx.fillText("4 meses", 110, 540);
  ctx.fillStyle = "#f7f5ef";
  ctx.font = "500 44px Poppins, sans-serif";
  ctx.fillText("de prática de inglês", 110, 600);
  ctx.fillStyle = "#b6bad8";
  ctx.font = "400 34px 'Work Sans', sans-serif";
  ctx.fillText("3 meses + 1 mês de bônus, no seu ritmo", 110, 656);

  // Para / mensagem / de.
  let y = 770;
  if (d.recipientName) {
    ctx.fillStyle = "#f3e354";
    ctx.font = "700 64px Caveat, cursive";
    ctx.fillText(`Para ${d.recipientName}`, 110, y);
    y += 70;
  }
  if (d.message) {
    ctx.fillStyle = "#f7f5ef";
    ctx.font = "500 36px 'Work Sans', sans-serif";
    for (const linha of quebrar(ctx, d.message, W - 240).slice(0, 4)) {
      ctx.fillText(linha, 110, y);
      y += 50;
    }
  }
  ctx.fillStyle = "#f3e354";
  ctx.font = "700 56px Caveat, cursive";
  ctx.fillText(`Com carinho, ${d.buyerName.split(" ")[0]}`, 110, Math.max(y + 16, 860));

  // Caixa do código.
  const bx = 110;
  const by = 1000;
  const bw = W - 220;
  const bh = 170;
  ctx.fillStyle = "#f7f5ef";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 24);
  ctx.fill();
  ctx.fillStyle = "#6b6660";
  ctx.font = "600 28px Poppins, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SEU CÓDIGO", W / 2, by + 52);
  ctx.fillStyle = "#10143a";
  ctx.font = "700 72px Poppins, sans-serif";
  ctx.fillText(d.code, W / 2, by + 132);

  ctx.fillStyle = "#b6bad8";
  ctx.font = "500 32px 'Work Sans', sans-serif";
  ctx.fillText("Resgate em maisunblocking.com.br/gift/resgatar", W / 2, 1240);

  canvas.width = W;
  canvas.height = H;
  canvas.getContext("2d")!.drawImage(rascunho, 0, 0);
}

export function GiftCardPreview({ dados }: { dados: DadosCartao }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [pronto, setPronto] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!ref.current) return;
    setPronto(false);
    desenharCartaoPresente(ref.current, dados).then(() => setPronto(true));
  }, [dados.code, dados.recipientName, dados.message, dados.buyerName]);

  function blob() {
    return new Promise<Blob | null>((res) => ref.current!.toBlob(res, "image/png"));
  }

  async function baixar() {
    const b = await blob();
    if (!b) return;
    const url = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cartao-presente-unblocking.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function compartilhar() {
    const b = await blob();
    if (!b) return;
    const file = new File([b], "cartao-presente-unblocking.png", { type: "image/png" });
    const texto = `Um presente para você: 4 meses de +Unblocking! Resgate o código ${dados.code} em maisunblocking.com.br/gift/resgatar`;
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: texto });
        return;
      }
    } catch {
      return; // a pessoa cancelou
    }
    baixar();
    setAviso("Seu aparelho não compartilha imagens direto daqui: baixamos o cartão para você enviar.");
  }

  const botao: React.CSSProperties = {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    border: "none",
    fontFamily: "'Poppins', sans-serif",
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
  };

  return (
    <div>
      <canvas
        ref={ref}
        aria-label={`Cartão presente com o código ${dados.code}`}
        style={{ width: "100%", height: "auto", aspectRatio: `${W} / ${H}`, borderRadius: 14, display: "block", background: "#283758" }}
      />
      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button onClick={compartilhar} disabled={!pronto} style={{ ...botao, background: "var(--teal)", color: "var(--ink)" }}>
          Compartilhar
        </button>
        <button onClick={baixar} disabled={!pronto} style={{ ...botao, background: "transparent", color: "var(--ink-on-dark)", border: "1px solid var(--line-on-dark)" }}>
          Baixar imagem
        </button>
      </div>
      {aviso && <p style={{ fontSize: 13, color: "var(--muted-on-dark)", margin: "8px 0 0" }}>{aviso}</p>}
    </div>
  );
}
