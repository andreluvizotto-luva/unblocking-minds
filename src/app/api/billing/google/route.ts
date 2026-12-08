import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { consultarCompraGoogle, consumirCompraGoogle, validarCompraGoogle } from "@/lib/google-play";
import { findPlan } from "@/lib/infinitepay";

// Recebe uma compra feita pela Google Play no app Android e libera os dias.
// Mesmo caminho da Apple (/api/billing/apple): payments + apply_payment,
// idempotente pelo transaction_nsu "google:<hash do token>". Depois de
// registrar, consome a compra na Google; se o consumo falhar, o app reenvia
// a compra (pendentes) e caímos no "já registrada", que tenta consumir de novo.
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta para concluir a compra." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const produtoId = body?.produtoId;
  const token = body?.token;
  if (typeof produtoId !== "string" || typeof token !== "string" || token.length > 4000 || produtoId.length > 200) {
    return NextResponse.json({ error: "Compra inválida." }, { status: 400 });
  }

  let compra;
  try {
    compra = await consultarCompraGoogle(produtoId, token);
  } catch (e: any) {
    console.error("[billing/google] consulta falhou:", e?.message);
    return NextResponse.json({ error: "Não foi possível confirmar a compra agora. Tente de novo em instantes." }, { status: 502 });
  }

  const v = validarCompraGoogle(produtoId, token, compra, user.id);
  if ("motivo" in v) {
    console.error("[billing/google] compra recusada:", v.motivo);
    return NextResponse.json({ error: "Não foi possível confirmar esta compra." }, { status: 400 });
  }

  const admin = supabaseAdmin();
  const consumir = async () => {
    if (v.compra.consumptionState === 1) return;
    try {
      await consumirCompraGoogle(produtoId, token);
    } catch (e: any) {
      console.error("[billing/google] dias liberados, mas o consumo falhou:", e?.message);
    }
  };
  const acessoAtual = async () =>
    (await admin.from("profiles").select("access_until").eq("id", user.id).single()).data?.access_until ?? null;

  // A ProductPurchase não traz o preço; o app manda o valor que a Google
  // mostrou (só para o histórico, nunca para decidir dias).
  const micros = Number(body?.micros);
  const centavos = Number.isFinite(micros) && micros > 0 && micros < 1e10 ? Math.round(micros / 10_000) : findPlan(v.plano)?.priceCents ?? 0;

  const { data: pagamento, error: insErr } = await admin
    .from("payments")
    .insert({ user_id: user.id, amount_cents: centavos, period_days: v.dias, transaction_nsu: v.chave })
    .select("id")
    .single();

  if (insErr) {
    if (insErr.code === "23505") {
      const { data: existente } = await admin.from("payments").select("user_id, status").eq("transaction_nsu", v.chave).maybeSingle();
      if (existente && existente.user_id !== user.id) {
        return NextResponse.json({ error: "Esta compra pertence a outra conta." }, { status: 409 });
      }
      if (existente?.status === "paid") {
        await consumir();
        return NextResponse.json({ ok: true, jaRegistrada: true, accessUntil: await acessoAtual() });
      }
      return NextResponse.json({ error: "Compra em processamento. Tente de novo em instantes." }, { status: 409 });
    }
    console.error("[billing/google] falha ao registrar:", insErr.message);
    return NextResponse.json({ error: "Não foi possível registrar a compra agora." }, { status: 500 });
  }

  const { data: ate, error } = await admin.rpc("apply_payment", {
    p_id: pagamento.id,
    p_slug: v.compra.purchaseType === 0 ? "google-teste" : "google",
    p_tx: v.chave,
    p_method: "google",
    p_paid_amount: centavos,
    p_receipt: null,
  });
  if (error) {
    console.error("[billing/google] apply_payment:", error.message);
    return NextResponse.json({ error: "Não foi possível liberar o acesso agora. Tente de novo." }, { status: 500 });
  }
  await consumir();
  return NextResponse.json({ ok: true, accessUntil: (ate as string) ?? (await acessoAtual()) });
}
