import { NextResponse } from "next/server";
import { validWebhookToken } from "@/lib/infinitepay";
import { verificarPresente } from "@/lib/gift";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Webhook da InfinitePay para o cartão presente. Mesmas regras do webhook de
// assinatura (ver api/billing/webhook): o corpo não é assinado, o token da URL
// só filtra, e a confirmação é a consulta ao payment_check em gift.ts.
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
  const orderNsu = typeof body?.order_nsu === "string" ? body.order_nsu : "";
  const tx = typeof body?.transaction_nsu === "string" ? body.transaction_nsu : "";
  const slug = typeof body?.invoice_slug === "string" ? body.invoice_slug : typeof body?.slug === "string" ? body.slug : "";
  const params = new URL(req.url).searchParams;
  const pid = params.get("pid") || "";

  if (!UUID.test(pid) || !tx || !slug || !validWebhookToken(pid, params.get("t"))) {
    console.warn("[gift/webhook] ignorado:", JSON.stringify({ pid: UUID.test(pid), tx: !!tx, slug: !!slug }));
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  try {
    const r = await verificarPresente({
      giftId: pid,
      providerOrderNsu: orderNsu || undefined,
      transactionNsu: tx,
      slug,
      receiptUrl: typeof body?.receipt_url === "string" ? body.receipt_url : null,
    });
    if (r.state === "not_paid") return NextResponse.json({ ok: false }, { status: 400 });
    return NextResponse.json({ ok: true, state: r.state });
  } catch (e: any) {
    console.error("[gift/webhook] erro:", e?.message);
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
