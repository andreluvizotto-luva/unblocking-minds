import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { validarTransacaoApple } from "@/lib/apple-iap";
import { findPlan } from "@/lib/infinitepay";

// Recebe uma compra feita pela Apple no app do iPhone e libera os dias.
// Como a InfinitePay no site, passa por payments + apply_payment, então o
// histórico, o painel financeiro e os avisos de vencimento enxergam a compra
// igual. Idempotente: a mesma transação (transaction_nsu "apple:<id>", que é
// unique) nunca soma dias duas vezes — o app reenvia transações não
// finalizadas e a restauração reenvia todas.
//
// Não usa requireActiveUser: quem está com o acesso vencido precisa
// justamente conseguir comprar. Também não recusa aluno "unblocking": a
// Apple já cobrou, então os dias são registrados de qualquer forma.
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta para concluir a compra." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (typeof body?.jws !== "string" || body.jws.length > 20000) {
    return NextResponse.json({ error: "Compra inválida." }, { status: 400 });
  }

  const v = validarTransacaoApple(body.jws, user.id);
  if ("motivo" in v) {
    console.error("[billing/apple] compra recusada:", v.motivo);
    return NextResponse.json({ error: "Não foi possível confirmar esta compra." }, { status: 400 });
  }

  const admin = supabaseAdmin();
  const tx = `apple:${v.t.transactionId}`;
  const centavos = typeof v.t.price === "number" ? Math.round(v.t.price / 10) : findPlan(v.plano)?.priceCents ?? 0;

  const acessoAtual = async () =>
    (await admin.from("profiles").select("access_until").eq("id", user.id).single()).data?.access_until ?? null;

  // O transaction_nsu já entra no insert: o unique decide, de forma atômica,
  // qual de duas chamadas simultâneas registra a compra.
  const { data: pagamento, error: insErr } = await admin
    .from("payments")
    .insert({ user_id: user.id, amount_cents: centavos, period_days: v.dias, transaction_nsu: tx })
    .select("id")
    .single();

  if (insErr) {
    if (insErr.code === "23505") {
      const { data: existente } = await admin.from("payments").select("user_id, status").eq("transaction_nsu", tx).maybeSingle();
      if (existente && existente.user_id !== user.id) {
        return NextResponse.json({ error: "Esta compra pertence a outra conta." }, { status: 409 });
      }
      if (existente?.status === "paid") return NextResponse.json({ ok: true, jaRegistrada: true, accessUntil: await acessoAtual() });
      // Pendente: a outra chamada ainda está aplicando. O app tenta de novo depois.
      return NextResponse.json({ error: "Compra em processamento. Tente de novo em instantes." }, { status: 409 });
    }
    console.error("[billing/apple] falha ao registrar:", insErr.message);
    return NextResponse.json({ error: "Não foi possível registrar a compra agora." }, { status: 500 });
  }

  const { data: ate, error } = await admin.rpc("apply_payment", {
    p_id: pagamento.id,
    p_slug: `apple-${v.t.environment.toLowerCase()}`,
    p_tx: tx,
    p_method: "apple",
    p_paid_amount: centavos,
    p_receipt: null,
  });
  if (error) {
    console.error("[billing/apple] apply_payment:", error.message);
    return NextResponse.json({ error: "Não foi possível liberar o acesso agora. Tente de novo." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, accessUntil: (ate as string) ?? (await acessoAtual()) });
}
