import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createCheckoutLink } from "@/lib/infinitepay";
import { GIFT_DAYS, GIFT_PRICE_CENTS, novoCodigo } from "@/lib/gift";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const limpar = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// Compra do cartão presente. Rota pública: quem compra não precisa de conta.
// O código já nasce aqui, mas só é mostrado depois que a InfinitePay confirma
// o pagamento (ver gift.ts).
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  // Campo invisível na página: gente não preenche, robô de formulário sim.
  if (body?.site) return NextResponse.json({ error: "Não foi possível abrir o pagamento agora." }, { status: 400 });

  const buyerName = limpar(body?.buyerName, 80);
  const buyerEmail = limpar(body?.buyerEmail, 120).toLowerCase();
  const recipientName = limpar(body?.recipientName, 40) || null;
  const message = String(body?.message ?? "").trim().slice(0, 200) || null;

  if (buyerName.length < 2) return NextResponse.json({ error: "Escreva o seu nome." }, { status: 400 });
  if (!EMAIL.test(buyerEmail)) return NextResponse.json({ error: "Confira o seu e-mail: é para ele que enviamos o código." }, { status: 400 });

  const admin = supabaseAdmin();
  // Código único: em caso (raríssimo) de repetição, tenta outro.
  let gift: { id: string } | null = null;
  for (let i = 0; i < 3 && !gift; i++) {
    const { data, error } = await admin
      .from("gift_cards")
      .insert({ code: novoCodigo(), buyer_name: buyerName, buyer_email: buyerEmail, recipient_name: recipientName, message, amount_cents: GIFT_PRICE_CENTS, days: GIFT_DAYS })
      .select("id")
      .single();
    if (data) gift = data;
    else if (error && error.code !== "23505") {
      console.error("[gift/checkout] falha ao criar cartão:", error.message);
      break;
    }
  }
  if (!gift) return NextResponse.json({ error: "Não foi possível abrir o pagamento agora. Tente de novo." }, { status: 500 });

  try {
    const url = await createCheckoutLink({
      paymentId: gift.id,
      priceCents: GIFT_PRICE_CENTS,
      description: "+Unblocking · Cartão presente (3 meses + 1 mês de bônus)",
      customer: { name: buyerName, email: buyerEmail },
      redirectPath: "/gift/retorno",
      webhookPath: "/api/gift/webhook",
    });
    await admin.from("gift_cards").update({ checkout_url: url }).eq("id", gift.id);
    return NextResponse.json({ url });
  } catch (e: any) {
    await admin.from("gift_cards").delete().eq("id", gift.id).eq("status", "pending");
    return NextResponse.json({ error: e?.message || "Não foi possível abrir o pagamento agora." }, { status: 502 });
  }
}
