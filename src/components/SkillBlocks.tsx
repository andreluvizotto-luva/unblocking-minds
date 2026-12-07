"use client";

import React, { useState, useEffect } from "react";
import { Card, Button, SectionLabel, PhysicalButton, useCloudSpeech, useAudioRecorder, ProcessingAnimation, playAdvanceSound, playCheckSound } from "./ui";
import { BreathingRitual } from "./BreathingRitual";
import { ThanksgivingCardMaker, fraseDeGratidao } from "./ThanksgivingCard";
import { supabaseBrowser } from "@/lib/supabase-browser";

// Vozes da OpenAI TTS agrupadas por gênero — usadas para garantir que, nas
// aulas de Escuta comparativa (2 áudios), cada personagem soe com uma voz
// coerente com seu gênero, e que as duas vozes nunca sejam iguais entre si.
const MALE_VOICES = ["echo", "onyx", "fable"];
const FEMALE_VOICES = ["nova", "shimmer", "alloy"];
const ALL_VOICES = [...MALE_VOICES, ...FEMALE_VOICES];

function hashSeed(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
}

function poolForGender(gender?: string) {
  if (gender === "male") return MALE_VOICES;
  if (gender === "female") return FEMALE_VOICES;
  return ALL_VOICES;
}

function pickComparisonVoices(genderA: string | undefined, genderB: string | undefined, seed: string) {
  const poolA = poolForGender(genderA);
  const voiceA = poolA[hashSeed(seed + "-a") % poolA.length];
  const poolBRaw = poolForGender(genderB).filter((v) => v !== voiceA);
  const poolB = poolBRaw.length > 0 ? poolBRaw : ALL_VOICES.filter((v) => v !== voiceA);
  const voiceB = poolB[hashSeed(seed + "-b") % poolB.length];
  return { voiceA, voiceB };
}

export const SKILL_META: Record<string, { label: string; labelEn: string; icon: string }> = {
  reading: { label: "Leitura", labelEn: "Reading", icon: "📖" },
  grammar: { label: "Gramática", labelEn: "Grammar", icon: "🧩" },
  listening: { label: "Escuta", labelEn: "Listening", icon: "🎧" },
  speaking: { label: "Fala", labelEn: "Speaking", icon: "🎙️" },
  writing: { label: "Escrita", labelEn: "Writing", icon: "✍️" },
};

// Renderiza uma frase com lacuna: "before" + espaço em branco + "after".
// Usada nos desafios de preenchimento de lacunas de Gramática, Escuta e Fala.
function GapSentence({ before, after, filled }: { before: string; after: string; filled?: string }) {
  return (
    <span style={{ fontFamily: "'Poppins', sans-serif" }}>
      {before}
      {"  "}
      <span
        style={{
          display: "inline-block",
          minWidth: 64,
          borderBottom: "2px solid var(--teal)",
          textAlign: "center",
          fontWeight: 700,
          color: filled ? "var(--ink)" : "transparent",
          padding: "0 4px",
        }}
      >
        {filled || "____"}
      </span>
      {"  "}
      {after}
    </span>
  );
}

type Difficulty = { skill: string; area: string; note: string };

function NextButton({ onNext, isLast, disabled }: { onNext: () => void; isLast: boolean; disabled?: boolean }) {
  return (
    <Button
      onClick={() => {
        playAdvanceSound();
        onNext();
      }}
      disabled={disabled}
      style={{ width: "100%", marginTop: 16, padding: "12px 0" }}
    >
      {isLast ? "Ver relatório da aula" : "Próxima habilidade"}
    </Button>
  );
}

async function logDifficultyDirect(sessionId: string, skill: string, area: string, note: string) {
  const supabase = supabaseBrowser();
  await supabase.from("difficulties").insert({ session_id: sessionId, skill, area, note });
}

// Caixinha de correção pedagógica, mostrada abaixo de uma pergunta/item
// quando o aluno errou. "text" vem do campo "explanation" gerado junto com
// a aula (em Leitura e Gramática); aulas geradas antes desse campo existir
// não têm esse dado, então quem chama decide o fallback.
function ExplanationNote({ text }: { text: string }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        alignItems: "flex-start",
        fontSize: 12.5,
        color: "var(--muted)",
        marginTop: 8,
        padding: "8px 10px",
        borderRadius: 3,
        background: "#fbf6e8",
      }}
    >
      <span>💡</span>
      <span style={{ lineHeight: 1.5 }}>{text}</span>
    </div>
  );
}

// Botão fechado por padrão que revela o texto de Leitura de novo — usado em
// Fala e Escrita, onde o aluno costuma não lembrar mais do que tratava o
// tema a ponto de falar ou escrever sobre ele.
function ReadingRecapToggle({ reading }: { reading?: any }) {
  const [open, setOpen] = useState(false);
  const temTexto = reading?.isComparison ? reading?.textA?.text || reading?.textB?.text : reading?.text;
  if (!temTexto) return null;

  return (
    <div style={{ marginBottom: 14 }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          background: "none",
          border: "none",
          color: "var(--muted)",
          fontSize: 12.5,
          textDecoration: "underline",
          cursor: "pointer",
          padding: 0,
        }}
      >
        🔎 {open ? "Esconder o texto da leitura" : "Rever o texto da leitura"}
      </button>
      {open && (
        <div style={{ marginTop: 8 }}>
          {reading.isComparison ? (
            <>
              <Card style={{ marginBottom: 8 }}>
                <SectionLabel>{reading.textA?.label || "Texto A"}</SectionLabel>
                <p style={{ fontSize: 14, lineHeight: 1.6, fontFamily: "'Poppins', sans-serif", margin: 0 }}>
                  {reading.textA?.text}
                </p>
              </Card>
              <Card>
                <SectionLabel>{reading.textB?.label || "Texto B"}</SectionLabel>
                <p style={{ fontSize: 14, lineHeight: 1.6, fontFamily: "'Poppins', sans-serif", margin: 0 }}>
                  {reading.textB?.text}
                </p>
              </Card>
            </>
          ) : (
            <Card>
              <p style={{ fontSize: 14, lineHeight: 1.6, fontFamily: "'Poppins', sans-serif", margin: 0 }}>{reading.text}</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

// Estimativa simples de tempo de leitura (130 palavras/min é uma leitura
// pausada — condizente com quem está aprendendo o idioma, não lendo nativo).
function estimateReadMinutes(text: string) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 130));
}

// ---------- Reading ----------
export function ReadingBlock({
  sessionId,
  data,
  topicTitle,
  nextLabel,
  onDifficulty,
  onNext,
  isLast,
}: {
  sessionId: string;
  data: any;
  topicTitle?: string;
  nextLabel?: string;
  onDifficulty: (d: Difficulty) => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);

  const questions = data.questions || [];
  const answered = questions.length > 0 && questions.every((_: any, i: number) => answers[i] !== undefined);
  const readMinutes = estimateReadMinutes(data.isComparison ? `${data.textA?.text || ""} ${data.textB?.text || ""}` : data.text);

  async function check() {
    playCheckSound();
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (answers[i] !== q.answerIndex) {
        const note = `Errou: "${q.q}"`;
        onDifficulty({ skill: "Leitura", area: q.area || "compreensão", note });
        await logDifficultyDirect(sessionId, "Leitura", q.area || "compreensão", note);
      }
    }
    setChecked(true);
  }

  function handlePrimary() {
    if (!answered) return;
    if (!checked) {
      check();
    } else {
      playAdvanceSound();
      onNext();
    }
  }

  const primaryLabel = checked
    ? isLast
      ? "Ver relatório da aula →"
      : `Próxima habilidade${nextLabel ? `: ${nextLabel}` : ""} →`
    : answered
    ? "Conferir respostas"
    : "Escolha uma resposta em cada pergunta";
  const primaryBg = checked ? "#283758" : answered ? "var(--teal)" : "#e2ddd0";
  const primaryInk = checked ? "var(--ink-on-dark)" : answered ? "var(--ink)" : "#5d5849";
  const primaryShadow = checked ? "#10143a" : answered ? "var(--mustard)" : "#d3ccbc";
  const footHint = checked
    ? "Suas respostas ficam salvas no relatório do fim da aula."
    : "Sem pressa — você pode revisar antes de conferir.";

  return (
    <div>
      <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 20 }}>
        <span
          style={{
            fontFamily: "'Work Sans', sans-serif",
            fontSize: 10.5,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--mustard-dark)",
          }}
        >
          Leitura · {readMinutes} min
        </span>
        {topicTitle && (
          <h2 style={{ margin: 0, fontFamily: "'Poppins', sans-serif", fontSize: 25, lineHeight: 1.18, fontWeight: 600, letterSpacing: "-0.02em" }}>
            {topicTitle}
          </h2>
        )}
      </div>

      {data.isComparison ? (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 10 }}>
            <SectionLabel>{data.textA?.label || "Texto A"}</SectionLabel>
            <div style={{ borderLeft: "4px solid var(--sage)", background: "rgba(79,98,72,.09)", borderRadius: "0 16px 16px 0", padding: "18px 18px 18px 16px" }}>
              <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.62, fontFamily: "'Work Sans', sans-serif", color: "#1d2340" }}>{data.textA?.text}</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
            <SectionLabel>{data.textB?.label || "Texto B"}</SectionLabel>
            <div style={{ borderLeft: "4px solid var(--sage)", background: "rgba(79,98,72,.09)", borderRadius: "0 16px 16px 0", padding: "18px 18px 18px 16px" }}>
              <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.62, fontFamily: "'Work Sans', sans-serif", color: "#1d2340" }}>{data.textB?.text}</p>
            </div>
          </div>
          <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 14 }}>
            🔍 Compare os dois textos antes de responder — algumas perguntas pedem para identificar as diferenças entre eles.
          </div>
        </>
      ) : (
        <div style={{ borderLeft: "4px solid var(--sage)", background: "rgba(79,98,72,.09)", borderRadius: "0 16px 16px 0", padding: "18px 18px 18px 16px", marginBottom: 20 }}>
          <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.62, fontFamily: "'Work Sans', sans-serif", color: "#1d2340" }}>{data.text}</p>
        </div>
      )}

      <div style={{ height: 1, background: "rgba(16,20,58,.1)", marginBottom: 20 }} />

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {questions.map((q: any, i: number) => {
          const isCorrectAnswer = checked && answers[i] === q.answerIndex;
          const isWrongAnswer = checked && answers[i] !== undefined && answers[i] !== q.answerIndex;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span
                  style={{
                    flexShrink: 0,
                    width: 24,
                    height: 24,
                    marginTop: 1,
                    borderRadius: 8,
                    background: "#283758",
                    color: "var(--ink-on-dark)",
                    display: "grid",
                    placeItems: "center",
                    fontFamily: "'Work Sans', sans-serif",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {i + 1}
                </span>
                <p style={{ margin: 0, fontFamily: "'Poppins', sans-serif", fontSize: 17, lineHeight: 1.35, fontWeight: 600, letterSpacing: "-0.01em" }}>
                  {q.q}
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {(q.options || []).map((opt: string, oi: number) => {
                  const isChosen = answers[i] === oi;
                  const isCorrectOpt = checked && oi === q.answerIndex;
                  const isWrongChosen = checked && isChosen && oi !== q.answerIndex;
                  const isFadedWrong = checked && !isChosen && oi !== q.answerIndex;

                  let bg = "#fffdf7", border = "rgba(16,20,58,.14)", badgeBg = "#efeade", badgeColor = "#7d7768";
                  let textColor = "var(--ink)", textWeight = 400, mark: string = String.fromCharCode(65 + oi);
                  if (!checked && isChosen) {
                    bg = "rgba(246,160,23,.14)"; border = "var(--teal)"; badgeBg = "var(--teal)"; badgeColor = "var(--ink)"; textWeight = 600;
                  }
                  if (isCorrectOpt) {
                    bg = "rgba(37,211,102,.16)"; border = "#1a7a44"; badgeBg = "#1a7a44"; badgeColor = "var(--ink-on-dark)"; mark = "✓"; textWeight = 600;
                  }
                  if (isWrongChosen) {
                    bg = "rgba(194,54,83,.12)"; border = "var(--wine)"; badgeBg = "var(--wine)"; badgeColor = "var(--ink-on-dark)"; mark = "✕"; textColor = "#8d2438";
                  }
                  if (isFadedWrong) {
                    textColor = "var(--muted)"; border = "rgba(16,20,58,.08)";
                  }

                  return (
                    <button
                      key={oi}
                      disabled={checked}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        textAlign: "left",
                        width: "100%",
                        minHeight: 58,
                        padding: "12px 14px",
                        borderRadius: isChosen || isCorrectOpt ? 18 : 16,
                        border: `2px solid ${border}`,
                        background: bg,
                        cursor: checked ? "default" : "pointer",
                        transition: "background .2s, border-color .2s, transform .12s",
                        fontFamily: "inherit",
                      }}
                    >
                      <span
                        style={{
                          flexShrink: 0,
                          width: 30,
                          height: 30,
                          borderRadius: 999,
                          background: badgeBg,
                          color: badgeColor,
                          display: "grid",
                          placeItems: "center",
                          fontFamily: "'Work Sans', sans-serif",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {mark}
                      </span>
                      <span style={{ fontSize: 15.5, lineHeight: 1.35, fontWeight: textWeight, color: textColor, fontFamily: "'Work Sans', sans-serif" }}>
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {checked && (
                <div
                  style={{
                    borderRadius: 14,
                    padding: "13px 15px",
                    background: isCorrectAnswer ? "rgba(37,211,102,.14)" : "rgba(194,54,83,.1)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 3,
                  }}
                >
                  <span style={{ fontFamily: "'Work Sans', sans-serif", fontSize: 12.5, fontWeight: 600, letterSpacing: "0.02em", color: isCorrectAnswer ? "#14663a" : "#8d2438" }}>
                    {isCorrectAnswer ? "Certo" : "Vamos de novo"}
                  </span>
                  <span style={{ fontFamily: "'Work Sans', sans-serif", fontSize: 13.5, lineHeight: 1.45, color: isCorrectAnswer ? "#14663a" : "#8d2438" }}>
                    {isWrongAnswer ? q.explanation || `Resposta certa: ${q.options[q.answerIndex]}` : q.explanation || "Muito bem — você entendeu certinho essa parte do texto."}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 9 }}>
        <PhysicalButton onClick={handlePrimary} disabled={!answered} background={primaryBg} color={primaryInk} shadowColor={primaryShadow}>
          {primaryLabel}
        </PhysicalButton>
        <span style={{ textAlign: "center", fontFamily: "'Work Sans', sans-serif", fontSize: 12, color: "var(--muted)" }}>{footHint}</span>
      </div>
    </div>
  );
}

// ---------- Grammar ----------
export function GrammarBlock({
  sessionId,
  data,
  onDifficulty,
  onNext,
  isLast,
}: {
  sessionId: string;
  data: any;
  onDifficulty: (d: Difficulty) => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);

  async function check() {
    playCheckSound();
    for (let i = 0; i < data.items.length; i++) {
      const item = data.items[i];
      if (answers[i] !== item.answerIndex) {
        const note = `Errou a lacuna: "${item.before} ___ ${item.after}"`;
        onDifficulty({ skill: "Gramática", area: item.area || "gramática", note });
        await logDifficultyDirect(sessionId, "Gramática", item.area || "gramática", note);
      }
    }
    setChecked(true);
  }

  return (
    <div>
      <Card style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6, margin: 0 }}>{data.instructions}</p>
      </Card>
      {data.items.map((item: any, i: number) => {
        const chosen = answers[i];
        const isRight = checked && chosen === item.answerIndex;
        const isWrong = checked && chosen !== undefined && chosen !== item.answerIndex;
        return (
          <Card key={i} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 15, marginBottom: 10 }}>
              <GapSentence
                before={item.before}
                after={item.after}
                filled={chosen !== undefined ? item.options[chosen] : undefined}
              />
            </div>
            {(item.options || []).map((opt: string, oi: number) => {
              const isChosen = answers[i] === oi;
              const isCorrect = checked && oi === item.answerIndex;
              const isWrongChosen = checked && isChosen && oi !== item.answerIndex;
              return (
                <button
                  key={oi}
                  disabled={checked}
                  onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                  style={{
                    display: "inline-block",
                    padding: "7px 14px",
                    marginRight: 8,
                    marginBottom: 6,
                    borderRadius: 20,
                    fontSize: 13.5,
                    cursor: checked ? "default" : "pointer",
                    border:
                      "1px solid " +
                      (isCorrect ? "var(--teal)" : isWrongChosen ? "var(--wine)" : isChosen ? "var(--teal)" : "var(--line)"),
                    background: isCorrect ? "#eaf0ec" : isWrongChosen ? "#f5e7e9" : isChosen ? "#eaf0ec" : "#fbf8f1",
                  }}
                >
                  {opt}
                </button>
              );
            })}
            {isRight !== undefined && isWrong && (
              <ExplanationNote text={item.explanation || `Resposta certa: ${item.options[item.answerIndex]}`} />
            )}
          </Card>
        );
      })}
      {!checked ? (
        <Button onClick={check} variant="ghost" style={{ width: "100%", padding: "11px 0" }}>
          Conferir respostas
        </Button>
      ) : (
        <NextButton onNext={onNext} isLast={isLast} />
      )}
    </div>
  );
}

// ---------- Listening ----------
export function ListeningBlock({
  sessionId,
  data,
  onDifficulty,
  onNext,
  isLast,
}: {
  sessionId: string;
  data: any;
  onDifficulty: (d: Difficulty) => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const isComparison = !!data?.isComparison;

  // Tudo o que o bloco renderiza depende destes três campos. Se a aula vier
  // sem eles (JSON incompleto da geração), a tela ficava completamente em
  // branco — sem texto, sem perguntas e sem erro. Aqui eles são lidos com
  // cuidado para que a falta vire uma mensagem explícita, não um vazio.
  const questions: any[] = Array.isArray(data?.questions) ? data.questions : [];
  const textoDoAudioA = isComparison ? data?.textA?.text : data?.text;
  const textoDoAudioB = isComparison ? data?.textB?.text : undefined;
  const conteudoIncompleto = !textoDoAudioA || (isComparison && !textoDoAudioB) || questions.length === 0;

  // Quando há 2 áudios (modo comparativo), as vozes precisam ser sempre
  // diferentes entre si e coerentes com o gênero de cada personagem.
  const { voiceA, voiceB } = isComparison
    ? pickComparisonVoices(data?.textA?.gender, data?.textB?.gender, sessionId)
    : { voiceA: undefined, voiceB: undefined };

  // Modo normal usa só o player A (com um único áudio). Modo comparativo
  // usa os dois players lado a lado — daí os dois hooks sempre chamados,
  // mesmo que o B fique sem uso fora do modo comparativo.
  const playerA = useCloudSpeech();
  const playerB = useCloudSpeech();
  const [playedA, setPlayedA] = useState(false);
  const [playedB, setPlayedB] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [gapAnswers, setGapAnswers] = useState<Record<number, number>>({});
  const [gapChecked, setGapChecked] = useState(false);
  const gapFill: any[] = Array.isArray(data?.gapFill) ? data.gapFill : [];

  // Busca o áudio (gerado no servidor via OpenAI TTS) assim que o bloco
  // monta, para que o play() do usuário seja síncrono — exigência do
  // Safari/iOS para permitir a reprodução.
  useEffect(() => {
    if (!textoDoAudioA) return;
    const cleanup = playerA.attachFromText(textoDoAudioA, sessionId + "-a", voiceA, sessionId, "a");
    return cleanup;
  }, [data, sessionId, retryTick]);

  useEffect(() => {
    if (!isComparison || !textoDoAudioB) return;
    const cleanup = playerB.attachFromText(textoDoAudioB, sessionId + "-b", voiceB, sessionId, "b");
    return cleanup;
  }, [data, sessionId, retryTick, isComparison]);

  // Se o áudio não vier (falha da API de voz, rede caindo, cota da OpenAI),
  // as perguntas ficavam escondidas para sempre e o aluno via uma tela sem
  // nada. Nesse caso liberamos o resto do bloco mesmo assim: melhor uma
  // Escuta sem áudio, com aviso, do que uma aula travada.
  const falhouOAudio = playerA.loadError || (isComparison && playerB.loadError);
  const played = (isComparison ? playedA && playedB : playedA) || falhouOAudio;

  async function check() {
    playCheckSound();
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (answers[i] !== q.answerIndex) {
        const note = `Errou: "${q.q}"`;
        onDifficulty({ skill: "Escuta", area: q.area || "compreensão auditiva", note });
        await logDifficultyDirect(sessionId, "Escuta", q.area || "compreensão auditiva", note);
      }
    }
    setChecked(true);
  }

  async function checkGaps() {
    playCheckSound();
    for (let i = 0; i < gapFill.length; i++) {
      const item = gapFill[i];
      if (gapAnswers[i] !== item.answerIndex) {
        const note = `Errou a lacuna: "${item.before} ___ ${item.after}"`;
        onDifficulty({ skill: "Escuta", area: item.area || "compreensão auditiva (lacunas)", note });
        await logDifficultyDirect(sessionId, "Escuta", item.area || "compreensão auditiva (lacunas)", note);
      }
    }
    setGapChecked(true);
  }

  function AudioPlayerCard({
    label,
    player,
    hasPlayed,
    onPlayed,
  }: {
    label?: string;
    player: ReturnType<typeof useCloudSpeech>;
    hasPlayed: boolean;
    onPlayed: () => void;
  }) {
    function play() {
      player.play();
      onPlayed();
    }
    return (
      <Card style={{ marginBottom: 14, textAlign: "center" }}>
        {label && <SectionLabel>{label}</SectionLabel>}
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          {player.loadError ? (
            <Button variant="ghost" onClick={() => setRetryTick((t) => t + 1)} style={{ padding: "11px 22px" }}>
              ⚠️ Falha ao gerar áudio, toque para tentar de novo
            </Button>
          ) : !player.ready ? (
            <Button disabled style={{ padding: "11px 22px" }}>
              Preparando áudio…
            </Button>
          ) : !player.speaking ? (
            <Button onClick={play} style={{ padding: "11px 22px" }}>
              {hasPlayed ? "🔁 Ouvir novamente" : "▶ Ouvir o áudio"}
            </Button>
          ) : !player.paused ? (
            <Button onClick={player.pause} variant="ghost" style={{ padding: "11px 22px" }}>
              ⏸ Pausar
            </Button>
          ) : (
            <Button onClick={player.resume} style={{ padding: "11px 22px" }}>
              ▶ Continuar
            </Button>
          )}
        </div>
        {!label && (
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>
            Ouça quantas vezes precisar antes de responder. Dá para pausar e continuar de onde parou.
          </div>
        )}
      </Card>
    );
  }

  // Conteúdo incompleto: em vez da tela em branco de antes, o aluno vê o que
  // aconteceu e consegue seguir para a próxima habilidade sem perder a aula.
  if (conteudoIncompleto) {
    return (
      <div>
        <Card style={{ marginBottom: 14 }}>
          <SectionLabel>Escuta indisponível nesta aula</SectionLabel>
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>
            O conteúdo de escuta desta aula não veio completo na geração. Nada do que você já fez foi
            perdido — siga para a próxima habilidade e, na próxima aula, a escuta volta ao normal.
          </div>
        </Card>
        <NextButton onNext={onNext} isLast={isLast} />
      </div>
    );
  }

  return (
    <div>
      {isComparison ? (
        <>
          <AudioPlayerCard label={data.textA?.label || "Áudio A"} player={playerA} hasPlayed={playedA} onPlayed={() => setPlayedA(true)} />
          <AudioPlayerCard label={data.textB?.label || "Áudio B"} player={playerB} hasPlayed={playedB} onPlayed={() => setPlayedB(true)} />
          <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 14 }}>
            🔍 Ouça os dois áudios antes de responder — algumas perguntas pedem para identificar as diferenças entre eles.
          </div>
        </>
      ) : (
        <AudioPlayerCard player={playerA} hasPlayed={playedA} onPlayed={() => setPlayedA(true)} />
      )}
      {falhouOAudio && (
        <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 14 }}>
          O áudio não pôde ser gerado agora. Você pode tentar de novo no botão acima ou responder as
          perguntas abaixo assim mesmo para não travar a aula.
        </div>
      )}
      {played &&
        questions.map((q: any, i: number) => (
          <Card key={i} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{q.q}</div>
            {(q.options || []).map((opt: string, oi: number) => {
              const isChosen = answers[i] === oi;
              const isCorrect = checked && oi === q.answerIndex;
              const isWrongChosen = checked && isChosen && oi !== q.answerIndex;
              return (
                <button
                  key={oi}
                  disabled={checked}
                  onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    padding: "8px 10px",
                    marginBottom: 6,
                    borderRadius: 3,
                    fontSize: 13.5,
                    cursor: checked ? "default" : "pointer",
                    border:
                      "1px solid " +
                      (isCorrect ? "var(--teal)" : isWrongChosen ? "var(--wine)" : isChosen ? "var(--teal)" : "var(--line)"),
                    background: isCorrect ? "#eaf0ec" : isWrongChosen ? "#f5e7e9" : isChosen ? "#eaf0ec" : "#fbf8f1",
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </Card>
        ))}
      {played && !checked && (
        <Button onClick={check} variant="ghost" style={{ width: "100%", padding: "11px 0" }}>
          Conferir respostas
        </Button>
      )}

      {checked && gapFill.length > 0 && (
        <Card style={{ marginTop: 4, marginBottom: 14 }}>
          <SectionLabel>Complete o que você ouviu</SectionLabel>
          <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10 }}>
            Ouça de novo se precisar e escolha a palavra que completa cada frase do áudio.
          </div>
          {gapFill.map((item: any, i: number) => (
            <div key={i} style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 14.5, marginBottom: 8 }}>
                <GapSentence
                  before={item.before}
                  after={item.after}
                  filled={gapAnswers[i] !== undefined ? item.options[gapAnswers[i]] : undefined}
                />
              </div>
              {(item.options || []).map((opt: string, oi: number) => {
                const isChosen = gapAnswers[i] === oi;
                const isCorrect = gapChecked && oi === item.answerIndex;
                const isWrongChosen = gapChecked && isChosen && oi !== item.answerIndex;
                return (
                  <button
                    key={oi}
                    disabled={gapChecked}
                    onClick={() => setGapAnswers((a) => ({ ...a, [i]: oi }))}
                    style={{
                      display: "inline-block",
                      padding: "7px 14px",
                      marginRight: 8,
                      marginBottom: 6,
                      borderRadius: 20,
                      fontSize: 13.5,
                      cursor: gapChecked ? "default" : "pointer",
                      border:
                        "1px solid " +
                        (isCorrect ? "var(--teal)" : isWrongChosen ? "var(--wine)" : isChosen ? "var(--teal)" : "var(--line)"),
                      background: isCorrect ? "#eaf0ec" : isWrongChosen ? "#f5e7e9" : isChosen ? "#eaf0ec" : "#fbf8f1",
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ))}
          {!gapChecked && (
            <Button onClick={checkGaps} variant="ghost" style={{ width: "100%", padding: "11px 0" }}>
              Conferir lacunas
            </Button>
          )}
        </Card>
      )}

      {checked && (gapFill.length === 0 || gapChecked) && <NextButton onNext={onNext} isLast={isLast} />}
    </div>
  );
}

// ---------- Speaking ----------
export function SpeakingBlock({
  sessionId,
  level,
  data,
  onDifficulty,
  onNext,
  isLast,
  readingRecap,
}: {
  sessionId: string;
  level: string;
  data: any;
  onDifficulty: (d: Difficulty) => void;
  onNext: () => void;
  isLast: boolean;
  readingRecap?: any;
}) {
  const { start, stop, recording, supported } = useAudioRecorder();
  const [feedback, setFeedback] = useState<any>(null);
  const [loadingFb, setLoadingFb] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState("");
  const [showRitual, setShowRitual] = useState(true);
  const [transcribing, setTranscribing] = useState(false);
  const [recordError, setRecordError] = useState("");
  const [showTextFallback, setShowTextFallback] = useState(false);

  // Desafios de pron\u00fancia: o aluno ouve e repete uma frase, antes da pergunta aberta.
  const gapFill: any[] = Array.isArray(data.repeat) ? data.repeat : [];
  const [gapIdx, setGapIdx] = useState(0);
  const [gapDone, setGapDone] = useState(gapFill.length === 0);
  const [gapTranscript, setGapTranscript] = useState("");
  const [gapResult, setGapResult] = useState<"correct" | "wrong" | null>(null);
  const [gapTyped, setGapTyped] = useState("");
  const [gapHits, setGapHits] = useState<boolean[]>([]);
  const [gapScore, setGapScore] = useState(0);

  function splitWords(txt: string) {
    return txt
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s']/g, "")
      .split(/\s+/)
      .filter(Boolean);
  }

  // Maior subsequ\u00eancia comum entre a frase-alvo e o que foi dito; passa com 80% das palavras.
  function compareSpoken(target: string, spoken: string) {
    const t = splitWords(target);
    const w = splitWords(spoken);
    const dp: number[][] = Array.from({ length: t.length + 1 }, () => new Array(w.length + 1).fill(0));
    for (let i = 1; i <= t.length; i++)
      for (let j = 1; j <= w.length; j++)
        dp[i][j] = t[i - 1] === w[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    const hits: boolean[] = new Array(t.length).fill(false);
    for (let i = t.length, j = w.length; i > 0 && j > 0; ) {
      if (t[i - 1] === w[j - 1]) {
        hits[i - 1] = true;
        i--;
        j--;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
      else j--;
    }
    return { hits, score: t.length ? dp[t.length][w.length] / t.length : 0 };
  }

  const [listening, setListening] = useState(false);
  async function listenSentence(text: string, idx: number) {
    if (listening) return;
    setListening(true);
    try {
      const res = await fetch("/api/tts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceSeed: sessionId, sessionId, variant: `rep${idx}` }),
      });
      if (!res.ok) throw new Error("tts failed");
      const url = URL.createObjectURL(await res.blob());
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch {
      setRecordError("Não foi possível tocar o áudio agora.");
    } finally {
      setListening(false);
    }
  }

  async function handleGapStart() {
    setRecordError("");
    setGapTranscript("");
    setGapResult(null);
    await start();
  }

  async function handleGapStop() {
    setTranscribing(true);
    setRecordError("");
    try {
      const result = await stop();
      if (!result) throw new Error("Gravação vazia");
      const form = new FormData();
      form.append("audio", result.blob, result.filename);
      const res = await fetch("/api/speaking/transcribe", { method: "POST", body: form });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Falha ao transcrever");
      resolveGapAnswer(resData.transcript || "");
    } catch {
      setRecordError("Não foi possível transcrever o áudio. Tente gravar de novo ou digite a resposta abaixo.");
    } finally {
      setTranscribing(false);
    }
  }

  async function resolveGapAnswer(spokenText: string) {
    const item = gapFill[gapIdx];
    setGapTranscript(spokenText);
    const { hits, score } = compareSpoken(item.sentence, spokenText);
    setGapHits(hits);
    setGapScore(score);
    const isRight = score >= 0.8;
    setGapResult(isRight ? "correct" : "wrong");
    if (!isRight) {
      const missed = splitWords(item.sentence).filter((_, i) => !hits[i]);
      const note = `Ao repetir "${item.sentence}", ficou de fora ou soou diferente: ${missed.join(", ") || "frase incompleta"}`;
      onDifficulty({ skill: "Fala", area: "pronúncia (repetir frase)", note });
      await logDifficultyDirect(sessionId, "Fala", "pronúncia (repetir frase)", note);
    }
  }

  function nextGap() {
    if (gapIdx < gapFill.length - 1) {
      setGapIdx((i) => i + 1);
      setGapTranscript("");
      setGapTyped("");
      setGapResult(null);
      setGapHits([]);
    } else {
      setGapDone(true);
    }
  }

  async function handleStart() {
    setRecordError("");
    setFinalTranscript("");
    setFeedback(null);
    await start();
  }

  // Ao parar a gravação, envia o áudio para a rota de transcrição
  // (OpenAI gpt-transcribe no servidor) — funciona igual em PC, iOS e Android,
  // ao contrário da antiga SpeechRecognition do navegador.
  async function handleStop() {
    setTranscribing(true);
    setRecordError("");
    try {
      const result = await stop();
      if (!result) throw new Error("Gravação vazia");
      const form = new FormData();
      form.append("audio", result.blob, result.filename);
      const res = await fetch("/api/speaking/transcribe", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao transcrever");
      setFinalTranscript(data.transcript || "");
    } catch {
      setRecordError("Não foi possível transcrever o áudio. Tente gravar de novo ou digite sua resposta abaixo.");
      setShowTextFallback(true);
    } finally {
      setTranscribing(false);
    }
  }

  async function evaluate() {
    setLoadingFb(true);
    try {
      const res = await fetch("/api/speaking/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          level,
          prompt: data.prompt,
          targetPoints: data.targetPoints,
          transcript: finalTranscript,
        }),
      });
      const fb = await res.json();
      if (!res.ok) throw new Error(fb.error);
      setFeedback(fb);
      (fb.difficulties || []).forEach((d: any) => onDifficulty({ skill: "Fala", area: d.area, note: d.note }));
    } catch {
      setFeedback({ error: true });
    }
    setLoadingFb(false);
  }

  if (showRitual) {
    return <BreathingRitual onDone={() => setShowRitual(false)} />;
  }

  if (!gapDone) {
    const item = gapFill[gapIdx];
    const targetWords: string[] = String(item.sentence).split(/\s+/).filter(Boolean);
    const verdict = gapResult && (
      <div
        style={{
          fontSize: 13.5,
          fontWeight: 600,
          marginTop: 10,
          color: gapResult === "correct" ? "var(--teal)" : "var(--wine)",
        }}
      >
        {gapResult === "correct"
          ? `✓ Muito bem! Você acertou ${Math.round(gapScore * 100)}% da frase.`
          : `Quase lá: ${Math.round(gapScore * 100)}% da frase. As palavras sublinhadas ficaram de fora ou soaram diferentes.`}
      </div>
    );
    return (
      <div>
        <ReadingRecapToggle reading={readingRecap} />
        <Card style={{ marginBottom: 14 }}>
          <SectionLabel>Repita a frase em voz alta ({gapIdx + 1}/{gapFill.length})</SectionLabel>
          <div style={{ fontSize: 18, lineHeight: 1.5, marginTop: 8, overflowWrap: "anywhere" }}>
            {/* O espaço entre as palavras fica fora do <span>: sem ele a frase
                vira um bloco só e não quebra linha no celular. */}
            {targetWords.map((w, i) => (
              <React.Fragment key={i}>
                <span
                  style={{
                    color: gapResult && !gapHits[i] ? "var(--wine)" : "var(--ink)",
                    textDecoration: gapResult && !gapHits[i] ? "underline" : "none",
                  }}
                >
                  {w}
                </span>{" "}
              </React.Fragment>
            ))}
          </div>
          {item.translation && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 6 }}>{item.translation}</div>}
          <button
            onClick={() => listenSentence(item.sentence, gapIdx)}
            disabled={listening}
            style={{
              marginTop: 10,
              background: "none",
              border: "none",
              padding: 0,
              fontFamily: "inherit",
              fontSize: 13.5,
              fontWeight: 600,
              color: "var(--ink)",
              textDecoration: "underline",
              cursor: "pointer",
            }}
          >
            🔊 Ouvir a frase
          </button>
        </Card>

        {supported ? (
          <Card style={{ marginBottom: 14, textAlign: "center" }}>
            {!recording && !transcribing && !gapResult && (
              <Button onClick={handleGapStart} style={{ padding: "11px 22px" }}>
                🎙️ Gravar minha pronúncia
              </Button>
            )}
            {gapResult === "wrong" && !recording && !transcribing && (
              <Button onClick={handleGapStart} variant="ghost" style={{ padding: "9px 18px" }}>
                Tentar de novo
              </Button>
            )}
            {recording && (
              <Button onClick={handleGapStop} variant="danger" style={{ padding: "11px 22px" }}>
                ⏹ Parar e conferir
              </Button>
            )}
            {transcribing && (
              <Button disabled style={{ padding: "11px 22px" }}>
                Conferindo…
              </Button>
            )}
            {gapTranscript && (
              <div style={{ fontSize: 13, marginTop: 12, fontStyle: "italic", color: "var(--muted)" }}>
                Você disse: "{gapTranscript}"
              </div>
            )}
            {recordError && <div style={{ fontSize: 12.5, color: "var(--wine)", marginTop: 10 }}>{recordError}</div>}
            {verdict}
          </Card>
        ) : (
          <Card style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8, lineHeight: 1.5 }}>
              Seu navegador não permite gravar áudio aqui. Repita a frase em voz alta para praticar e digite abaixo
              o que você disse.
            </div>
            <input
              value={gapTyped}
              onChange={(e) => setGapTyped(e.target.value)}
              placeholder="Digite a frase que você falou…"
              style={{
                width: "100%",
                padding: 10,
                borderRadius: 3,
                border: "1px solid var(--line)",
                fontSize: 14,
                fontFamily: "inherit",
              }}
            />
            {!gapResult && gapTyped && (
              <Button
                onClick={() => resolveGapAnswer(gapTyped)}
                variant="ghost"
                style={{ width: "100%", padding: "10px 0", marginTop: 10 }}
              >
                Conferir
              </Button>
            )}
            {verdict}
          </Card>
        )}

        {gapResult && (
          <Button onClick={nextGap} style={{ width: "100%", padding: "12px 0" }}>
            {gapIdx < gapFill.length - 1 ? "Próxima frase" : "Continuar para a pergunta aberta"}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <ReadingRecapToggle reading={readingRecap} />
      <Card style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 15, fontFamily: "'Poppins', sans-serif", lineHeight: 1.6 }}>{data.prompt}</p>
      </Card>

      {supported && !showTextFallback && (
        <Card style={{ marginBottom: 14, textAlign: "center" }}>
          {!recording && !transcribing && (
            <Button onClick={handleStart} style={{ padding: "11px 22px" }}>
              🎙️ Falar agora
            </Button>
          )}
          {recording && (
            <Button onClick={handleStop} variant="danger" style={{ padding: "11px 22px" }}>
              ⏹ Parar e transcrever
            </Button>
          )}
          {transcribing && (
            <Button disabled style={{ padding: "11px 22px" }}>
              Transcrevendo…
            </Button>
          )}
          <div style={{ fontSize: 13, marginTop: 12, minHeight: 20, fontStyle: "italic", color: "var(--muted)" }}>
            {finalTranscript || (recording ? "Gravando…" : "Sua fala transcrita aparecerá aqui")}
          </div>
          {recordError && (
            <div style={{ fontSize: 12.5, color: "var(--wine)", marginTop: 10 }}>{recordError}</div>
          )}
          <button
            onClick={() => setShowTextFallback(true)}
            style={{
              marginTop: 12,
              background: "none",
              border: "none",
              color: "var(--muted)",
              fontSize: 12,
              textDecoration: "underline",
              cursor: "pointer",
            }}
          >
            Prefiro digitar minha resposta
          </button>
        </Card>
      )}

      {(!supported || showTextFallback) && (
        <Card style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8, lineHeight: 1.5 }}>
            {!supported
              ? "Seu navegador não permite gravar áudio aqui (é preciso HTTPS ou permissão de microfone). Sem problema: fale em voz alta normalmente para praticar e depois digite abaixo o que você disse, para receber a mesma avaliação."
              : "Digite abaixo o que você falou (ou o que diria) para receber a avaliação."}
          </div>
          <textarea
            value={finalTranscript}
            onChange={(e) => setFinalTranscript(e.target.value)}
            placeholder="Digite aqui o que você falou…"
            rows={4}
            style={{
              width: "100%",
              padding: 10,
              borderRadius: 3,
              border: "1px solid var(--line)",
              fontSize: 14,
              fontFamily: "inherit",
              resize: "vertical",
            }}
          />
          {supported && (
            <button
              onClick={() => setShowTextFallback(false)}
              style={{
                marginTop: 10,
                background: "none",
                border: "none",
                color: "var(--muted)",
                fontSize: 12,
                textDecoration: "underline",
                cursor: "pointer",
              }}
            >
              Prefiro gravar minha voz
            </button>
          )}
        </Card>
      )}

      {finalTranscript && !feedback && (
        <Button onClick={evaluate} disabled={loadingFb} variant="ghost" style={{ width: "100%", padding: "11px 0" }}>
          {loadingFb ? "Avaliando…" : "Avaliar minha fala"}
        </Button>
      )}

      {loadingFb && (
        <ProcessingAnimation
          size="compact"
          messages={["Ouvindo com atenção…", "Destravando seu feedback…", "Ajustando os detalhes…"]}
        />
      )}

      {feedback && !feedback.error && (
        <Card style={{ marginTop: 14 }}>
          <SectionLabel>Cobertura do tema</SectionLabel>
          <p style={{ fontSize: 13.5, marginBottom: 12 }}>{feedback.coverage}</p>
          <SectionLabel>Fluência</SectionLabel>
          <p style={{ fontSize: 13.5, marginBottom: 12 }}>{feedback.fluencyNote}</p>
          <SectionLabel>Pronúncia (estimada)</SectionLabel>
          <p style={{ fontSize: 13.5, marginBottom: 12 }}>{feedback.pronunciationNote}</p>
          {feedback.grammarIssues?.length > 0 && (
            <>
              <SectionLabel>Pontos de gramática</SectionLabel>
              <ul style={{ fontSize: 13.5, marginTop: 0, paddingLeft: 18 }}>
                {feedback.grammarIssues.map((g: string, i: number) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {g}
                  </li>
                ))}
              </ul>
            </>
          )}
          <SectionLabel>Versão corrigida</SectionLabel>
          <p style={{ fontSize: 13.5, fontStyle: "italic" }}>{feedback.correctedVersion}</p>
        </Card>
      )}

      {feedback && !feedback.error && data.thanksgivingCard && (
        <ThanksgivingCardMaker textoInicial={fraseDeGratidao(feedback.correctedVersion || finalTranscript)} />
      )}
      {feedback && !feedback.error && data.christmasCard && (
        <ThanksgivingCardMaker
          variante="natal"
          textoInicial={fraseDeGratidao(feedback.correctedVersion || finalTranscript, /\bwish|\bhope/i)}
        />
      )}

      {feedback && !feedback.error && <NextButton onNext={onNext} isLast={isLast} />}
    </div>
  );
}

// ---------- Writing ----------
export function WritingBlock({
  sessionId,
  level,
  data,
  onDifficulty,
  onNext,
  isLast,
  readingRecap,
}: {
  sessionId: string;
  level: string;
  data: any;
  onDifficulty: (d: Difficulty) => void;
  onNext: () => void;
  isLast: boolean;
  readingRecap?: any;
}) {
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<any>(null);
  const [loadingFb, setLoadingFb] = useState(false);
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  async function evaluate() {
    setLoadingFb(true);
    try {
      const res = await fetch("/api/writing/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, level, prompt: data.prompt, text }),
      });
      const fb = await res.json();
      if (!res.ok) throw new Error(fb.error);
      setFeedback(fb);
      (fb.difficulties || []).forEach((d: any) => onDifficulty({ skill: "Escrita", area: d.area, note: d.note }));
    } catch {
      setFeedback({ error: true });
    }
    setLoadingFb(false);
  }

  return (
    <div>
      <ReadingRecapToggle reading={readingRecap} />
      <Card style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 15, fontFamily: "'Poppins', sans-serif", lineHeight: 1.6, marginBottom: 4 }}>{data.prompt}</p>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>Mínimo sugerido: {data.minWords} palavras</div>
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!!feedback}
          placeholder="Write your answer in English…"
          rows={6}
          style={{
            width: "100%",
            border: "none",
            outline: "none",
            resize: "vertical",
            fontSize: 14.5,
            lineHeight: 1.6,
            background: "transparent",
          }}
        />
        <div style={{ fontSize: 12, color: "var(--muted)", textAlign: "right" }}>{wordCount} palavras</div>
      </Card>

      {!feedback && (
        <Button
          onClick={evaluate}
          disabled={loadingFb || wordCount === 0}
          variant="ghost"
          style={{ width: "100%", padding: "11px 0" }}
        >
          {loadingFb ? "Avaliando…" : "Avaliar meu texto"}
        </Button>
      )}

      {loadingFb && (
        <ProcessingAnimation
          size="compact"
          messages={["Lendo seu texto com carinho…", "Destravando sugestões pra você…", "Ajustando os detalhes…"]}
        />
      )}

      {feedback && !feedback.error && (
        <Card style={{ marginTop: 14 }}>
          {feedback.annotatedIssues?.length > 0 && (
            <>
              <SectionLabel>Correções pontuais</SectionLabel>
              {feedback.annotatedIssues.map((a: any, i: number) => (
                <div key={i} style={{ marginBottom: 10, fontSize: 13.5 }}>
                  <div style={{ textDecoration: "line-through", color: "var(--wine)" }}>{a.original}</div>
                  <div style={{ color: "var(--teal)" }}>→ {a.suggestion}</div>
                  <div style={{ color: "var(--muted)", fontSize: 12.5 }}>{a.issue}</div>
                </div>
              ))}
            </>
          )}
          <SectionLabel>Estrutura</SectionLabel>
          <p style={{ fontSize: 13.5, marginBottom: 10 }}>{feedback.structureNote}</p>
          <SectionLabel>Vocabulário</SectionLabel>
          <p style={{ fontSize: 13.5, marginBottom: 10 }}>{feedback.vocabularyNote}</p>
          <SectionLabel>Versão corrigida</SectionLabel>
          <p style={{ fontSize: 13.5, fontStyle: "italic" }}>{feedback.correctedVersion}</p>
        </Card>
      )}

      {feedback && !feedback.error && <NextButton onNext={onNext} isLast={isLast} />}
    </div>
  );
}
