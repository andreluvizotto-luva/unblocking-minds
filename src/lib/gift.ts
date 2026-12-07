import { randomInt } from "crypto";
import { supabaseAdmin } from "./supabase-admin";
import { checkPayment, siteUrl } from "./infinitepay";
import { sendEmail, giftPurchasedEmail } from "./email";

// Cartão presente: 3 meses + 1 mês de bônus, pelo preço do plano trimestral
// (3 × R$ 67). Quem compra não precisa de conta; quem ganha resgata o código
// na própria conta (ver cartao-presente.sql).
export const GIFT_PRICE_CENTS = 20100;
export const GIFT_DAYS = 120;

// Código no formato UNB-XXXX-XXXX, sem letras e números que se confundem
// (0/O, 1/I/L), para dar para ditar e digitar sem erro.
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function novoCodigo() {
  const bloco = () => Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");
  return `UNB-${bloco()}-${bloco()}`;
}

// Aceita o código com ou sem traços e em minúsculas.
export function normalizarCodigo(raw: unknown) {
  const s = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const corpo = s.startsWith("UNB") ? s.slice(3) : s;
  if (corpo.length !== 8) return null;
  return `UNB-${corpo.slice(0, 4)}-${corpo.slice(4)}`;
}

export type GiftView = { code: string; buyerName: string; recipientName: string | null; message: string | null; days: number; redeemed: boolean };

export type GiftResult = { state: "paid"; gift: GiftView } | { state: "not_paid" } | { state: "not_found" };

const view = (g: any): GiftView => ({
  code: g.code,
  buyerName: g.buyer_name,
  recipientName: g.recipient_name,
  message: g.message,
  days: g.days,
  redeemed: g.status === "redeemed",
});

// Caminho único de confirmação do cartão, usado pelo webhook e pela página de
// retorno. Como no pagamento normal, só vale a confirmação da própria
// InfinitePay (payment_check), no valor cobrado. O id do cartão (UUID) é o
// "segredo" de quem comprou: está só no link de volta e no e-mail dele, e é
// o que permite rever o cartão depois sem conta.
export async function verificarPresente(input: {
  giftId: string;
  transactionNsu?: string;
  slug?: string;
  receiptUrl?: string | null;
  providerOrderNsu?: string;
}): Promise<GiftResult> {
  const admin = supabaseAdmin();
  const { data: g } = await admin.from("gift_cards").select("*").eq("id", input.giftId).maybeSingle();
  if (!g) return { state: "not_found" };
  if (g.status !== "pending") return { state: "paid", gift: view(g) };
  if (!input.transactionNsu || !input.slug) return { state: "not_paid" };

  const check = await checkPayment(input.providerOrderNsu || g.id, input.transactionNsu, input.slug);
  if (!check.paid || (check.amount ?? 0) < g.amount_cents) return { state: "not_paid" };

  const { data: code, error } = await admin.rpc("mark_gift_paid", {
    p_id: g.id,
    p_slug: input.slug,
    p_tx: input.transactionNsu,
    p_method: check.capture_method ?? null,
    p_paid_amount: check.paid_amount ?? check.amount ?? null,
    p_receipt: input.receiptUrl ?? null,
  });
  if (error) throw new Error(`mark_gift_paid: ${error.message}`);

  // Só quem marcou como pago agora manda o e-mail (webhook e página de
  // retorno podem chegar juntos).
  if (code) {
    try {
      await sendEmail({
        to: g.buyer_email,
        ...giftPurchasedEmail({
          buyerName: g.buyer_name,
          recipientName: g.recipient_name,
          code: g.code,
          days: g.days,
          pageUrl: `${siteUrl()}/gift/retorno?pid=${g.id}`,
        }),
      });
    } catch (e: any) {
      console.error("[gift] cartão pago, mas o e-mail falhou:", e?.message);
    }
  }
  return { state: "paid", gift: view({ ...g, status: "paid" }) };
}
