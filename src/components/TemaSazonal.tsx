"use client";

import React, { useEffect, useState } from "react";
import { temaDoDia, type TemaSazonal as Tema } from "@/lib/tema-sazonal";

// Começa em null (igual ao HTML do servidor) e só decide depois de montar,
// para não dar divergência de hidratação.
export function useTemaSazonal(): Tema {
  const [tema, setTema] = useState<Tema>(null);
  useEffect(() => {
    const forcado = new URLSearchParams(window.location.search).get("tema");
    setTema(temaDoDia(new Date(), forcado));
  }, []);
  return tema;
}

// Teia de aranha: raios e arcos partindo do canto superior esquerdo.
function caminhoDaTeia(): string {
  const angulos = [0, 22.5, 45, 67.5, 90].map((a) => (a * Math.PI) / 180);
  const f = (n: number) => n.toFixed(1);
  let d = "";
  for (const a of angulos) d += `M0 0L${f(Math.cos(a) * 124)} ${f(Math.sin(a) * 124)}`;
  for (const r of [34, 68, 104]) {
    const p = angulos.map((a) => [Math.cos(a) * r, Math.sin(a) * r]);
    d += `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 1; i < p.length; i++) {
      const mx = ((p[i - 1][0] + p[i][0]) / 2) * 0.86;
      const my = ((p[i - 1][1] + p[i][1]) / 2) * 0.86;
      d += `Q${f(mx)} ${f(my)} ${f(p[i][0])} ${f(p[i][1])}`;
    }
  }
  return d;
}
const TEIA = caminhoDaTeia();

const MORCEGO =
  "M32 6C30 6 29 8 28 9 25 8 20 3 10 2 13 6 14 10 13 14 9 13 5 14 1 17 6 17 9 19 11 23 14 20 18 20 21 23 24 21 26 22 28 26L32 20 36 26C38 22 40 21 43 23 46 20 50 20 53 23 55 19 58 17 63 17 59 14 55 13 51 14 50 10 51 6 54 2 44 3 39 8 36 9 35 8 34 6 32 6Z";

export function Abobora({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={Math.round(size * 0.875)} viewBox="0 0 64 56" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M30 9Q32 1 40 1Q39 6 35 9Z" fill="#5f8f2f" />
      <ellipse cx="19" cy="33" rx="16" ry="20" fill="#ff7a1a" stroke="#d85d00" strokeWidth="1.5" />
      <ellipse cx="45" cy="33" rx="16" ry="20" fill="#ff7a1a" stroke="#d85d00" strokeWidth="1.5" />
      <ellipse cx="32" cy="33" rx="14" ry="22" fill="#ff8f2e" stroke="#d85d00" strokeWidth="1.5" />
      <path d="M20 29L25 21 30 29Z M34 29L39 21 44 29Z" fill="#2a1640" />
      <path d="M19 38L25 46 29 42 32 47 35 42 39 46 45 38Q32 51 19 38Z" fill="#2a1640" />
    </svg>
  );
}

// Enfeite só na faixa do topo, por cima do conteúdo e sem capturar toque.
// Fica restrito ao cabeçalho para não distrair durante a aula.
function DecoracaoHalloween() {
  return (
    <div className="hw-deco" aria-hidden="true">
      <div className="hw-glow" />
      <svg className="hw-web" viewBox="0 0 130 130">
        <path d={TEIA} fill="none" stroke="rgba(246,239,230,.4)" strokeWidth="1" />
      </svg>
      {[0, 1, 2].map((i) => (
        <svg key={i} className={`hw-bat hw-bat-${i}`} viewBox="0 0 64 28">
          <path d={MORCEGO} />
        </svg>
      ))}
    </div>
  );
}

// Folha de plátano, usada no tema de Thanksgiving: cinco lobos largos e
// triangulares, recortes rasos, base reta, alguns dentes na borda e cabinho.
const FOLHA =
  "M32 47C35 47 39 48 43 48L47 46 52 45 55 42 61 39 56 36 54 32 57 27 56 21 58 13 51 15 47 19 44 20 42 25 41 18 39 11 32 2 25 11 23 18 22 25 20 20 17 19 13 15 6 13 8 21 7 27 10 32 8 36 3 39 9 42 12 45 17 46 21 48C25 48 29 47 32 47Z";
const NERVURAS = "M32 47V8M32 40L54 17M32 40L57 39M32 40L10 17M32 40L7 39";
const CABINHO = "M32 47Q33 55 30 62";

export function Folha({ size = 36, color = "#d29a3c" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={CABINHO} fill="none" stroke="#7a4f1e" strokeWidth="2" strokeLinecap="round" />
      <path d={FOLHA} fill={color} stroke="#8a5a1c" strokeWidth="1.5" strokeLinejoin="round" />
      <path d={NERVURAS} fill="none" stroke="#8a5a1c" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

// Pinheiro de Natal com estrela e bolinhas, para o tema natalino.
export function Pinheiro({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="28" y="52" width="8" height="9" rx="1.5" fill="#7a4a24" />
      <path d="M32 9L48 31H40L52 47H12L24 31H16Z" fill="#2f8a4f" stroke="#1d5c34" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M32 9L48 31H40L52 47H32Z" fill="#267543" />
      <circle cx="26" cy="27" r="2.6" fill="#ef5b5b" />
      <circle cx="37" cy="37" r="2.6" fill="#f3cf6b" />
      <circle cx="22" cy="42" r="2.6" fill="#f3cf6b" />
      <circle cx="43" cy="43" r="2.6" fill="#ef5b5b" />
      <path d="M32 2L34.1 6.6 39 7.1 35.3 10.4 36.4 15.2 32 12.7 27.6 15.2 28.7 10.4 25 7.1 29.9 6.6Z" fill="#f3cf6b" stroke="#c99a2e" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

// Ícone do tema ao lado do logotipo e no atalho de assunto.
export function IconeTema({ tema, size = 36 }: { tema: Tema; size?: number }) {
  if (tema === "halloween") return <Abobora size={size} />;
  if (tema === "thanksgiving") return <Folha size={size} />;
  if (tema === "natal") return <Pinheiro size={size} />;
  return null;
}

// Folhas de outono caindo devagar, só na faixa do topo.
function DecoracaoThanksgiving() {
  // Tons do plátano no outono: do amarelo-ocre ao marrom-dourado.
  const cores = ["#d9a441", "#c4862e", "#e3b955", "#b06f2a", "#cf9a3a"];
  return (
    <div className="hw-deco" aria-hidden="true">
      <div className="tg-glow" />
      {cores.map((c, i) => (
        <svg key={i} className={"tg-leaf tg-leaf-" + i} viewBox="0 0 64 64">
          <path d={CABINHO} fill="none" stroke="#7a4f1e" strokeWidth="2" strokeLinecap="round" />
          <path d={FOLHA} fill={c} />
          <path d={NERVURAS} fill="none" stroke="#7a4f1e" strokeWidth="1.4" opacity="0.55" />
        </svg>
      ))}
    </div>
  );
}

// Neve caindo devagar e um varal de luzinhas, só na faixa do topo.
function DecoracaoNatal() {
  const luzes = ["#ef5b5b", "#f3cf6b", "#7fd19b", "#f3a6a6", "#9fd3ff"];
  return (
    <div className="hw-deco" aria-hidden="true">
      <div className="xm-glow" />
      {/* Varal: cada trecho do fio faz uma curva e a lâmpada pende do ponto
          mais baixo. As cores alternam e o brilho corre em sequência. */}
      <div className="xm-varal">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="xm-trecho">
            <span
              className="xm-luz"
              style={{ "--cor": luzes[i % luzes.length], animationDelay: `${-(i % 4) * 0.6}s` } as React.CSSProperties}
            />
          </div>
        ))}
      </div>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={"xm-neve xm-neve-" + i} />
      ))}
    </div>
  );
}

// Pinheiro em três camadas para a floresta do fundo (viewBox 0 0 40 60).
const PINHEIRO_FUNDO = "M20 0L30 16H25L34 30H27L38 46H2L13 30H6L15 16H10Z";

// Floresta do rodapé como um ladrilho de 400x120 que se repete na largura:
// assim os pinheiros mantêm o tamanho em qualquer tela.
const FLORESTA = (() => {
  const longe = [0, 28, 58, 90, 118, 150, 182, 212, 244, 274, 306, 338, 368]
    .map((x, i) => `<path d="${PINHEIRO_FUNDO}" fill="#1f4d39" transform="translate(${x} ${50 + (i % 3) * 8}) scale(${0.9 + (i % 2) * 0.25})"/>`)
    .join("");
  const perto = [10, 52, 104, 160, 208, 262, 318, 360]
    .map(
      (x, i) =>
        `<g transform="translate(${x} ${36 + (i % 2) * 14}) scale(${1.35 + (i % 3) * 0.2})"><path d="${PINHEIRO_FUNDO}" fill="#0f3022"/><path d="M20 0L30 16H25L34 30H27L38 46H20Z" fill="#0b2619"/><path d="M20 0L24.4 7Q20 9 15.6 7Z" fill="rgba(255,250,243,.55)"/></g>`
    )
    .join("");
  const neve = `<path d="M0 108Q60 98 120 106T240 104T400 104V120H0Z" fill="rgba(255,250,243,.16)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="400" height="120">${longe}${perto}${neve}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();

// Bola de Natal pendurada por uma fita, com brilho e tampinha dourada.
function Bola({ cor, size }: { cor: string; size: number }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 40 50" aria-hidden="true">
      <rect x="15" y="2" width="10" height="7" rx="1.5" fill="#d9b24e" />
      <circle cx="20" cy="29" r="18" fill={cor} />
      <path d="M4 25Q20 33 36 25" fill="none" stroke="rgba(255,250,243,.55)" strokeWidth="1.6" />
      <path d="M3.5 32Q20 40 36.5 32" fill="none" stroke="rgba(255,250,243,.35)" strokeWidth="1.2" />
      <ellipse cx="13" cy="21" rx="4" ry="6" fill="rgba(255,255,255,.35)" transform="rotate(30 13 21)" />
    </svg>
  );
}

// Floco de neve de seis braços.
function Floco({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-10 -10 20 20" aria-hidden="true">
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a})`} stroke="#fffaf3" strokeWidth="1.1" strokeLinecap="round">
          <line x1="0" y1="-9" x2="0" y2="9" />
          <path d="M-2.5 -6.5L0 -4.5 2.5 -6.5M-2.5 6.5L0 4.5 2.5 6.5" fill="none" />
        </g>
      ))}
    </svg>
  );
}

// Fundo natalino: camada fixa atrás de todo o conteúdo, sem captura de toque.
// Floresta de pinheiros na base, bolas penduradas nas laterais (onde os
// cartões não cobrem) e flocos cintilando. Tudo em opacidade baixa.
function FundoNatal() {
  const bolas = [
    // "borda": a única que aparece no celular, encostada e meio cortada pela tela.
    { lado: "left", pos: "-9px", fio: 300, cor: "#c8323a", size: 24, d: 0, borda: true },
    { lado: "right", pos: "-9px", fio: 420, cor: "#d9b24e", size: 22, d: -1.6, borda: true },
    { lado: "left", pos: "4%", fio: 90, cor: "#d9b24e", size: 30, d: -0.8 },
    { lado: "left", pos: "11%", fio: 170, cor: "#2f8a4f", size: 22, d: -2.4 },
    { lado: "right", pos: "5%", fio: 130, cor: "#c8323a", size: 28, d: -1.2 },
    { lado: "right", pos: "12%", fio: 220, cor: "#7fb4e0", size: 20, d: -3 },
  ];
  const flocos = [
    [8, 34, 14], [88, 28, 12], [22, 52, 9], [76, 46, 16], [50, 38, 8], [6, 70, 12], [93, 62, 10], [64, 72, 9], [35, 64, 11], [82, 82, 8],
  ];
  return (
    <div className="xm-fundo" aria-hidden="true">
      {flocos.map(([x, y, s], i) => (
        <span key={i} className="xm-floco" style={{ left: x + "%", top: y + "%", animationDelay: `${-i * 0.9}s` }}>
          <Floco size={s} />
        </span>
      ))}
      {bolas.map((b, i) => (
        <span key={i} className={"xm-bola" + (b.borda ? "" : " xm-bola-larga")} style={{ [b.lado]: b.pos, animationDelay: `${b.d}s` } as React.CSSProperties}>
          <span className="xm-bola-fio" style={{ height: b.fio }} />
          <Bola cor={b.cor} size={b.size} />
        </span>
      ))}
      <div className="xm-floresta" style={{ backgroundImage: FLORESTA }} />
    </div>
  );
}

// Montado uma vez no layout: marca o <html> com data-tema (os tokens de cor
// mudam em globals.css) e desenha o enfeite.
export default function TemaSazonal() {
  const tema = useTemaSazonal();
  useEffect(() => {
    const el = document.documentElement;
    if (tema) el.dataset.tema = tema;
    else delete el.dataset.tema;
    return () => {
      delete el.dataset.tema;
    };
  }, [tema]);
  if (tema === "halloween") return <DecoracaoHalloween />;
  if (tema === "thanksgiving") return <DecoracaoThanksgiving />;
  if (tema === "natal")
    return (
      <>
        <FundoNatal />
        <DecoracaoNatal />
      </>
    );
  return null;
}
