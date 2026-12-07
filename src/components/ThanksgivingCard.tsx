"use client";

// Cartões das aulas especiais. Depois de avaliar a fala, o aluno monta um
// cartão com a frase dele em inglês, já corrigida, e pode baixar ou enviar:
// - Thanksgiving ("Going around the table"): texto sobre a arte em /public.
// - Natal ("Christmas wishes"): arte inteira desenhada aqui, no canvas.

import React, { useState } from "react";
import { Card, Button } from "./ui";

const MAX_TEXTO = 220;

const COR = { tinta: "#4a2312" };

// Tira da versão corrigida a parte da gratidão: a frase com "thankful" ou
// "grateful" e a seguinte (que costuma trazer o porquê). Sem ela, as duas
// primeiras frases.
export function fraseDeGratidao(corrigida: string, chave: RegExp = /thankful|grateful/i): string {
  const frases = (corrigida || "").replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g)?.map((f) => f.trim()).filter(Boolean) || [];
  if (!frases.length) return "";
  let i = frases.findIndex((f) => chave.test(f));
  if (i < 0) i = 0;
  let texto = frases[i];
  if (frases[i + 1] && (texto + " " + frases[i + 1]).length <= MAX_TEXTO) texto += " " + frases[i + 1];
  return texto.length > MAX_TEXTO ? texto.slice(0, MAX_TEXTO - 1).trimEnd() + "…" : texto;
}

function carregarImagem(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function garantirFontes() {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.all([
      document.fonts.load("700 64px Caveat"),
      document.fonts.load("600 48px Poppins"),
    ]);
  } catch {
    // segue com a fonte de reserva do canvas
  }
}


function quebrarLinhas(ctx: CanvasRenderingContext2D, texto: string, largura: number): string[] {
  const linhas: string[] = [];
  let linha = "";
  for (const palavra of texto.split(" ")) {
    const teste = linha ? `${linha} ${palavra}` : palavra;
    if (ctx.measureText(teste).width > largura && linha) {
      linhas.push(linha);
      linha = palavra;
    } else linha = teste;
  }
  if (linha) linhas.push(linha);
  return linhas;
}


// Arte do cartão (1086x1448): papel creme com folhas, abóbora e o logo. O
// texto entra na área em branco do meio, entre o título e o coração.
const TEMPLATE = "/thanksgiving-card-template.jpg";
const AREA_PADRAO = { x: 130, y: 440, w: 826, h: 640 };
const AREA = AREA_PADRAO;

export type Variante = "thanksgiving" | "natal";

type Mensagem = { texto: string; para?: string; de?: string };

export async function desenharCartaoGratidao(p: Mensagem): Promise<string> {
  await garantirFontes();
  const arte = await carregarImagem(TEMPLATE);
  const canvas = document.createElement("canvas");
  canvas.width = arte.naturalWidth;
  canvas.height = arte.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(arte, 0, 0);
  escreverMensagem(ctx, p, { tinta: COR.tinta, assinatura: "#b4541a", padrao: "I'm thankful for…" });
  return canvas.toDataURL("image/jpeg", 0.92);
}

// Cartão de Natal, do mesmo tamanho do de Thanksgiving: fundo verde-pinheiro,
// moldura dourada, bolas penduradas, título manuscrito, papel creme para a
// mensagem e uma fileira de pinheiros com o logo no rodapé.
// Template "Christmas Wishes" (1086x1448): a mensagem entra dentro da moldura
// vermelha, entre a faixa do título e o logo.
const TEMPLATE_NATAL = "/christmas-card-template.jpg";
const AREA_NATAL = { x: 120, y: 420, w: 846, h: 760 };

export async function desenharCartaoNatal(p: Mensagem): Promise<string> {
  await garantirFontes();
  try {
    const arte = await carregarImagem(TEMPLATE_NATAL);
    const canvas = document.createElement("canvas");
    canvas.width = arte.naturalWidth;
    canvas.height = arte.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(arte, 0, 0);
    escreverMensagem(ctx, p, { tinta: "#1f4d2c", assinatura: "#b3262d", padrao: "I wish you…" }, AREA_NATAL);
    return canvas.toDataURL("image/jpeg", 0.92);
  } catch {
    // sem o template, cai na arte desenhada abaixo
  }
  const W = 1086;
  const H = 1448;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const fundo = ctx.createLinearGradient(0, 0, 0, H);
  fundo.addColorStop(0, "#1c4a37");
  fundo.addColorStop(1, "#0e2a1f");
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, W, H);

  // neve: pontinhos fixos (sem aleatório, para o cartão sair sempre igual)
  ctx.fillStyle = "rgba(255,250,243,.55)";
  for (let i = 0; i < 70; i++) {
    const x = (i * 157) % W;
    const y = (i * 263) % H;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // moldura dupla dourada
  ctx.strokeStyle = "#d9b24e";
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  // bolas penduradas no topo
  const bolas: [number, number, string, number][] = [
    [170, 60, "#c8323a", 40],
    [310, 52, "#d9b24e", 28],
    [780, 52, "#d9b24e", 30],
    [920, 64, "#c8323a", 42],
  ];
  for (const [x, fio, cor, r] of bolas) {
    ctx.strokeStyle = "rgba(255,250,243,.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 52);
    ctx.lineTo(x, fio);
    ctx.stroke();
    ctx.fillStyle = "#d9b24e";
    ctx.fillRect(x - r * 0.28, fio - 4, r * 0.56, r * 0.4);
    const cy = fio + r * 1.25;
    const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, r * 0.1, x, cy, r);
    g.addColorStop(0, "rgba(255,255,255,.7)");
    g.addColorStop(0.25, cor);
    g.addColorStop(1, cor);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // título
  ctx.textAlign = "center";
  ctx.fillStyle = "#f3cf6b";
  ctx.font = "700 150px Caveat, cursive";
  ctx.fillText("Merry Christmas", W / 2, 340);
  ctx.fillStyle = "#fffaf3";
  ctx.font = "700 58px Caveat, cursive";
  ctx.fillText("& Happy New Year", W / 2, 398);

  // papel creme da mensagem
  ctx.fillStyle = "#fffaf3";
  ctx.beginPath();
  ctx.roundRect(AREA.x - 24, AREA.y - 10, AREA.w + 48, AREA.h + 30, 28);
  ctx.fill();
  ctx.strokeStyle = "#d9b24e";
  ctx.lineWidth = 3;
  ctx.stroke();

  // pinheiros no rodapé
  const pinheiro = (x: number, base: number, h: number, cor: string) => {
    const w = h * 0.62;
    ctx.fillStyle = cor;
    for (let k = 0; k < 3; k++) {
      const topo = base - h + k * h * 0.27;
      const larg = w * (0.55 + k * 0.22);
      ctx.beginPath();
      ctx.moveTo(x, topo);
      ctx.lineTo(x + larg / 2, topo + h * 0.42);
      ctx.lineTo(x - larg / 2, topo + h * 0.42);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,250,243,.7)";
    ctx.beginPath();
    ctx.moveTo(x, base - h);
    ctx.lineTo(x + h * 0.07, base - h + h * 0.1);
    ctx.lineTo(x - h * 0.07, base - h + h * 0.1);
    ctx.closePath();
    ctx.fill();
  };
  [[110, 150], [230, 120], [860, 125], [980, 155], [170, 95], [920, 100]].forEach(([x, h], i) =>
    pinheiro(x, H - 60, h, i % 2 ? "#2f8a4f" : "#1f6b3e")
  );

  try {
    const logo = await carregarImagem("/unblocking-minds-logo-light.png");
    const lh = 70;
    const lw = (logo.naturalWidth / logo.naturalHeight) * lh;
    ctx.drawImage(logo, (W - lw) / 2, H - 150, lw, lh);
  } catch {
    // sem o logo o cartão continua válido
  }

  escreverMensagem(ctx, p, { tinta: "#0f241a", assinatura: "#c8323a", padrao: "I wish you…" });
  return canvas.toDataURL("image/jpeg", 0.92);
}

// Para, frase e assinatura dentro de AREA, com a fonte da frase encolhendo
// até caber.
function escreverMensagem(
  ctx: CanvasRenderingContext2D,
  p: Mensagem,
  cor: { tinta: string; assinatura: string; padrao: string },
  AREA: { x: number; y: number; w: number; h: number } = AREA_PADRAO
) {
  ctx.textAlign = "center";
  const cx = AREA.x + AREA.w / 2;

  const para = (p.para || "").trim();
  const de = (p.de || "").trim();
  let topo = AREA.y;
  let base = AREA.y + AREA.h;

  if (para) {
    ctx.fillStyle = cor.tinta;
    ctx.font = "700 64px Caveat, cursive";
    ctx.fillText(`Dear ${para},`, cx, topo + 60);
    topo += 100;
  }
  if (de) {
    ctx.fillStyle = cor.assinatura;
    ctx.font = "700 60px Caveat, cursive";
    ctx.fillText(`With love, ${de}`, cx, base - 10);
    base -= 90;
  }

  // Frase do aluno: a fonte encolhe até caber no espaço que sobrou.
  const texto = (p.texto || "").trim() || cor.padrao;
  const altDisp = base - topo - 40;
  let tam = 56;
  let linhas: string[] = [];
  for (; tam >= 30; tam -= 2) {
    ctx.font = `600 ${tam}px Poppins, sans-serif`;
    linhas = quebrarLinhas(ctx, texto, AREA.w - 60);
    if (linhas.length * tam * 1.4 <= altDisp) break;
  }
  const alt = tam * 1.4;
  const meio = (topo + base) / 2;
  const y0 = meio - ((linhas.length - 1) * alt) / 2 + tam * 0.35;
  ctx.fillStyle = cor.tinta;
  linhas.forEach((l, i) => ctx.fillText(l, cx, y0 + i * alt));
}

const campo: React.CSSProperties = {
  width: "100%",
  padding: 10,
  borderRadius: 3,
  border: "1px solid var(--line)",
  fontSize: 14,
  fontFamily: "inherit",
  boxSizing: "border-box",
};

const TEXTOS: Record<Variante, { titulo: string; intro: string; arquivo: string; compartilhar: string; alt: string }> = {
  thanksgiving: {
    titulo: "🍂 Seu cartão de gratidão",
    intro: "Na sua vez à mesa, você disse pelo que é grato. Transforme isso em um cartão e envie para quem você quiser.",
    arquivo: "thanksgiving",
    compartilhar: "Happy Thanksgiving! 🍂",
    alt: "Cartão de gratidão de Thanksgiving",
  },
  natal: {
    titulo: "🎄 Seu cartão de Natal",
    intro: "Na sua vez à mesa, você fez os seus desejos. Transforme isso em um cartão de Natal e envie para quem você quiser.",
    arquivo: "natal",
    compartilhar: "Merry Christmas! 🎄",
    alt: "Cartão de Natal",
  },
};

export function ThanksgivingCardMaker({ textoInicial, variante = "thanksgiving" }: { textoInicial: string; variante?: Variante }) {
  const t = TEXTOS[variante];
  const [texto, setTexto] = useState(textoInicial);
  const [para, setPara] = useState("");
  const [de, setDe] = useState("");
  const [gerando, setGerando] = useState(false);
  const [imagem, setImagem] = useState<string | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [podeCompartilhar, setPodeCompartilhar] = useState(false);
  const [erro, setErro] = useState("");

  async function gerar() {
    setGerando(true);
    setErro("");
    try {
      const url = await (variante === "natal" ? desenharCartaoNatal : desenharCartaoGratidao)({ texto, para, de });
      setImagem(url);
      // No iPhone o atributo download não funciona: o menu nativo de
      // compartilhar é o que permite salvar em Fotos ou mandar no WhatsApp.
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `${t.arquivo}-${Date.now()}.jpg`, { type: "image/jpeg" });
      setArquivo(file);
      setPodeCompartilhar(!!navigator.share && !!navigator.canShare && navigator.canShare({ files: [file] }));
    } catch {
      setErro("Não foi possível gerar o cartão. Tente de novo.");
    } finally {
      setGerando(false);
    }
  }

  async function compartilhar() {
    if (!arquivo) return;
    try {
      await navigator.share({ files: [arquivo], title: t.compartilhar, text: t.compartilhar });
    } catch {
      // cancelado pelo aluno
    }
  }

  return (
    <Card style={{ marginTop: 14 }}>
      <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 16 }}>{t.titulo}</div>
      <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "6px 0 12px", lineHeight: 1.5 }}>{t.intro}</p>
      <label style={{ fontSize: 12.5, fontWeight: 600 }}>Sua frase (em inglês)</label>
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value.slice(0, MAX_TEXTO))}
        rows={3}
        style={{ ...campo, resize: "vertical", marginTop: 4 }}
      />
      <div style={{ fontSize: 11.5, color: "var(--muted)", textAlign: "right" }}>
        {texto.length}/{MAX_TEXTO}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 140px" }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>Para (opcional)</label>
          <input value={para} onChange={(e) => setPara(e.target.value.slice(0, 30))} placeholder="Mom" style={{ ...campo, marginTop: 4 }} />
        </div>
        <div style={{ flex: "1 1 140px" }}>
          <label style={{ fontSize: 12.5, fontWeight: 600 }}>De (opcional)</label>
          <input value={de} onChange={(e) => setDe(e.target.value.slice(0, 30))} placeholder="Seu nome" style={{ ...campo, marginTop: 4 }} />
        </div>
      </div>
      <Button onClick={gerar} disabled={gerando || !texto.trim()} style={{ width: "100%", padding: "12px 0", marginTop: 12 }}>
        {gerando ? "Gerando cartão…" : imagem ? "Atualizar cartão" : "Gerar meu cartão"}
      </Button>
      {erro && <div style={{ color: "var(--wine)", fontSize: 12.5, marginTop: 8 }}>{erro}</div>}

      {imagem && (
        <div style={{ textAlign: "center", marginTop: 12 }}>
          <img
            src={imagem}
            alt={t.alt}
            style={{ width: "100%", maxWidth: 340, borderRadius: 8, margin: "0 auto 10px", display: "block" }}
          />
          {podeCompartilhar ? (
            <Button onClick={compartilhar} style={{ width: "100%", padding: "12px 0" }}>
              📤 Enviar / Salvar cartão
            </Button>
          ) : (
            <>
              <a
                href={imagem}
                download={`${t.arquivo}-${Date.now()}.jpg`}
                style={{
                  display: "block",
                  padding: "12px 0",
                  borderRadius: 3,
                  background: "var(--teal)",
                  color: "var(--ink)",
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: "none",
                }}
              >
                ⬇️ Baixar cartão
              </a>
              <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8 }}>
                No iPhone: se não baixar, toque e segure a imagem e escolha &quot;Salvar imagem&quot;.
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
