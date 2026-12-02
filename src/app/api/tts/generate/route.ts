import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireActiveUser } from "@/lib/require-active-user";

// Vozes disponíveis na API de TTS da OpenAI. O gpt-4o-mini-tts aceita mais
// vozes (ash, coral, sage, marin, cedar…), mas mantemos as seis de sempre
// porque o SkillBlocks.tsx as separa por gênero para as aulas comparativas.
const OPENAI_VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];

// Modelo de TTS. Saímos do tts-1 para o gpt-4o-mini-tts, que soa mais natural
// e aceita "instructions" (tom e ritmo). Atenção: a OpenAI marcou os dois como
// descontinuados, com desligamento em 06/01/2027 — o substituto indicado só
// existe na Realtime API, então esta rota vai precisar ser revista até lá.
const TTS_MODEL = "gpt-4o-mini-tts";

// Orientação de leitura para quem está aprendendo inglês. O tts-1 não tinha
// isso; o "speed" continua, mas o ritmo agora é guiado principalmente aqui.
const TTS_INSTRUCTIONS =
  "You are reading a listening exercise for Brazilian students learning English. " +
  "Speak in a clear, natural and friendly tone, at a slightly slower pace than normal conversation, " +
  "pronouncing every word distinctly. Do not add, skip or change any words.";

// Bucket de Storage onde o áudio já gerado fica em cache (ver
// criar-bucket-tts-audio.sql). Sem policy de RLS pra authenticated/anon —
// só o backend, com service_role, lê e escreve aqui.
const TTS_BUCKET = "tts-audio";

// Em 02/12/2026 a OpenAI passou a segurar o /v1/audio/speech por minutos:
// a função batia no limite de 300 s da Vercel, o aluno ficava sem áudio e,
// numa das vezes, a resposta que chegou tinha só 1,5 KB (um mp3 quase vazio)
// e foi parar no cache da aula. Por isso cada tentativa agora tem prazo,
// existe uma segunda tentativa com o tts-1 e nada abaixo de MIN_AUDIO_BYTES
// é servido ou guardado. Uma frase curta (rep0) dá ~44 KB; 4 KB é menos de
// um quarto de segundo de mp3, então nunca é áudio de verdade.
const OPENAI_TIMEOUT_MS = 45_000;
const FALLBACK_TTS_MODEL = "tts-1";
const MIN_AUDIO_BYTES = 4096;

// Dá folga para as duas tentativas (2 × 45 s) mais Storage, bem abaixo dos
// 300 s em que a Vercel derruba a função sem resposta nenhuma ao aluno.
export const maxDuration = 120;

type SpeechAttempt = { ok: true; audio: ArrayBuffer } | { ok: false; reason: string };

async function requestSpeech(apiKey: string, payload: Record<string, unknown>): Promise<SpeechAttempt> {
  try {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { ok: false, reason: `HTTP ${res.status}: ${errText.slice(0, 300)}` };
    }
    const audio = await res.arrayBuffer();
    if (audio.byteLength < MIN_AUDIO_BYTES) {
      return { ok: false, reason: `áudio vazio ou cortado (${audio.byteLength} bytes)` };
    }
    return { ok: true, audio };
  } catch (e: any) {
    const reason = e?.name === "TimeoutError" ? `sem resposta em ${OPENAI_TIMEOUT_MS / 1000} s` : e?.message || String(e);
    return { ok: false, reason };
  }
}

function hashSeed(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
}

// Gera o áudio (mp3) do texto do listening no servidor via OpenAI TTS.
// Isso substitui a antiga narração via speechSynthesis do navegador — que
// tinha qualidade/voz inconsistente entre PC, iOS e Android — por um único
// áudio gerado uma vez e tocado com <audio>, que funciona igual em qualquer
// dispositivo. A voz é escolhida de forma determinística a partir do
// "voiceSeed" (o id da aula), então cada aula soa com uma voz
// diferente, mas consistente do início ao fim daquela mesma aula.
export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY não configurada no servidor. Adicione-a ao .env.local e reinicie o app." },
      { status: 500 }
    );
  }

  const supabase = await supabaseServer();
  const check = await requireActiveUser(supabase);
  if (check.ok === false) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido" }, { status: 400 });
  }

  const text = body?.text;
  if (!text || typeof text !== "string") {
    return NextResponse.json({ error: "Texto ausente" }, { status: 400 });
  }

  // sessionId + variant identificam de forma estável "este áudio exato" —
  // o conteúdo da aula (sessions.content) nunca é editado depois de criado,
  // então o mesmo texto sempre vai gerar o mesmo áudio para a mesma aula.
  // Cache é opcional: sem sessionId (ou variant fora do formato esperado),
  // a rota se comporta como antes, gerando na OpenAI sem guardar nada.
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : null;
  const variant = typeof body?.variant === "string" && /^[a-z0-9]{1,20}$/.test(body.variant) ? body.variant : null;
  const cachePath = sessionId && variant ? `${sessionId}/${variant}.mp3` : null;

  if (cachePath) {
    // A aula pertence a um aluno específico — antes de servir (ou gravar)
    // um áudio em cache, confirma que quem está pedindo é o dono da sessão.
    // Sem isso, um aluno poderia adivinhar o sessionId de outro e ouvir
    // conteúdo de aula que não é dele.
    const { data: session } = await supabase.from("sessions").select("id").eq("id", sessionId).single();
    if (!session) {
      return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
    }

    const { data: cached } = await supabaseAdmin().storage.from(TTS_BUCKET).download(cachePath);
    // Um arquivo pequeno demais é resto de uma geração que veio cortada:
    // ignora e gera de novo (o upload com upsert sobrescreve).
    if (cached && cached.size >= MIN_AUDIO_BYTES) {
      const cachedBuffer = await cached.arrayBuffer();
      return new NextResponse(cachedBuffer, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          // O áudio de uma aula já criada nunca muda — pode ficar em cache
          // no navegador também, não só no servidor.
          "Cache-Control": "private, max-age=31536000, immutable",
        },
      });
    }
  }

  // Quando o front já escolheu a voz (ex: aulas de Escuta comparativas, que
  // precisam de duas vozes diferentes e coerentes com o gênero de cada
  // personagem — ver pickComparisonVoices em SkillBlocks.tsx), usamos essa
  // voz diretamente em vez de derivar do voiceSeed.
  const requestedVoice = typeof body?.voice === "string" ? body.voice : null;
  const voice =
    requestedVoice && OPENAI_VOICES.includes(requestedVoice)
      ? requestedVoice
      : OPENAI_VOICES[hashSeed(String(body?.voiceSeed || "default")) % OPENAI_VOICES.length];

  let attempt = await requestSpeech(apiKey, {
    model: TTS_MODEL,
    voice,
    input: text,
    instructions: TTS_INSTRUCTIONS,
    speed: 0.95,
    response_format: "mp3",
  });
  if (attempt.ok === false) {
    console.error(`[tts/generate] ${TTS_MODEL} falhou (${attempt.reason}); tentando ${FALLBACK_TTS_MODEL}`);
    // O tts-1 não aceita "instructions"; as seis vozes são as mesmas.
    attempt = await requestSpeech(apiKey, {
      model: FALLBACK_TTS_MODEL,
      voice,
      input: text,
      speed: 0.9,
      response_format: "mp3",
    });
  }
  if (attempt.ok === false) {
    console.error(`[tts/generate] ${FALLBACK_TTS_MODEL} também falhou (${attempt.reason})`);
    return NextResponse.json({ error: "Não foi possível gerar o áudio agora. Tente de novo em instantes." }, { status: 502 });
  }

  const audioBuffer = attempt.audio;

  if (cachePath) {
    // Guarda para a próxima montagem do bloco não precisar gerar de novo.
    // Falha ao subir pro Storage não pode derrubar a resposta ao aluno —
    // o áudio já foi gerado e é isso que importa nesta chamada.
    supabaseAdmin()
      .storage.from(TTS_BUCKET)
      .upload(cachePath, audioBuffer, { contentType: "audio/mpeg", upsert: true })
      .then(({ error }) => {
        if (error) console.error("[tts/generate] falha ao gravar cache (ignorado):", error.message);
      })
      .catch((e: any) => console.error("[tts/generate] falha ao gravar cache (ignorado):", e?.message));
  }

  return new NextResponse(audioBuffer, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": cachePath ? "private, max-age=31536000, immutable" : "no-store",
    },
  });
}
