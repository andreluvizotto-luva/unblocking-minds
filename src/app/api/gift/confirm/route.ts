import { NextResponse } from "next/server";
import { verificarPresente } from "@/lib/gift";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Chamado pela página /gift/retorno: na volta do pagamento (com os
// parâmetros da InfinitePay) ou depois, pelo link do e-mail (só com o pid).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const pid = typeof body?.pid === "string" ? body.pid : "";
  if (!UUID.test(pid)) return NextResponse.json({ error: "Link do presente inválido." }, { status: 400 });

  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  try {
    const r = await verificarPresente({
      giftId: pid,
      providerOrderNsu: str(body?.order_nsu),
      transactionNsu: str(body?.transaction_nsu),
      slug: str(body?.slug),
      receiptUrl: str(body?.receipt_url) ?? null,
    });
    if (r.state === "not_found") return NextResponse.json({ error: "Presente não encontrado." }, { status: 404 });
    if (r.state === "not_paid") return NextResponse.json({ paid: false });
    return NextResponse.json({ paid: true, gift: r.gift });
  } catch (e: any) {
    console.error("[gift/confirm] erro:", e?.message);
    return NextResponse.json({ paid: false, retry: true });
  }
}
