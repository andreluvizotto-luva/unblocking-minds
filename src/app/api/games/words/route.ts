import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { requireActiveUser } from "@/lib/require-active-user";
import { montarRodada, montarRodadaDeNatal } from "@/lib/palavras";

// Palavras: a rodada (7 letras + todas as palavras possíveis) é montada
// aqui com um dicionário local — sem chamada à IA, então não gasta tokens. A
// lista completa vai para o navegador, que confere cada palavra sem uma
// chamada a mais por tentativa; o placar salvo é limitado ao máximo do jogo.
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const check = await requireActiveUser(supabase);
  if (check.ok === false) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  // Edição de Natal: o navegador manda o tema sazonal ativo (decidido pela
  // data, ver tema-sazonal.ts). Só muda o conteúdo, a mecânica é a mesma.
  const natal = ((await req.json().catch(() => null)) as { tema?: string } | null)?.tema === "natal";
  const rodada = (natal && montarRodadaDeNatal()) || montarRodada();
  if (!rodada) {
    return NextResponse.json({ error: "Não foi possível sortear as letras agora. Tente de novo." }, { status: 500 });
  }
  return NextResponse.json(rodada);
}
