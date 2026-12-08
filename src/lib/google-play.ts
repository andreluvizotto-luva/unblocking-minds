import { createSign, createHash } from "crypto";
import type { PlanId } from "./infinitepay";

// Compra pela Google Play no app Android. O app manda o token da compra e o
// servidor pergunta à própria Google (Google Play Developer API,
// purchases.products) se ela existe, foi paga, é deste app e deste aluno —
// nada que venha do aparelho é aceito sem essa consulta.
//
// Credencial: uma conta de serviço do Google Cloud com acesso ao app no Play
// Console ("Ver dados financeiros" e "Gerenciar pedidos"). O JSON da chave vai
// inteiro na variável GOOGLE_PLAY_SERVICE_ACCOUNT da Vercel. Sem ela, a rota
// recusa toda compra (e o app avisa que não deu para confirmar).
//
// Os planos são produtos de compra única consumíveis: o servidor consome
// depois de somar os dias, para o aluno poder comprar o mesmo plano de novo.

export const PACOTE_ANDROID = "br.com.maisunblocking.app";

// IDs criados no Play Console (iguais aos da Apple). Os dias saem daqui.
export const PRODUTOS_GOOGLE: Record<string, { plano: PlanId; dias: number }> = {
  "br.com.maisunblocking.app.mensal": { plano: "monthly", dias: 30 },
  "br.com.maisunblocking.app.trimestral": { plano: "quarterly", dias: 90 },
  "br.com.maisunblocking.app.semestral": { plano: "semiannual", dias: 180 },
};

const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";

let tokenEmCache: { valor: string; expira: number } | null = null;

function b64url(b: Buffer | string) {
  return Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Token OAuth da conta de serviço (JWT assinado com a chave dela).
async function tokenDeAcesso(): Promise<string> {
  if (tokenEmCache && tokenEmCache.expira > Date.now() + 60_000) return tokenEmCache.valor;
  const bruto = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT;
  if (!bruto) throw new Error("GOOGLE_PLAY_SERVICE_ACCOUNT não configurada");
  const conta = JSON.parse(bruto) as { client_email: string; private_key: string };
  const agora = Math.floor(Date.now() / 1000);
  const cabecalho = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = b64url(
    JSON.stringify({
      iss: conta.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: "https://oauth2.googleapis.com/token",
      iat: agora,
      exp: agora + 3600,
    })
  );
  const assinatura = b64url(createSign("RSA-SHA256").update(`${cabecalho}.${corpo}`).sign(conta.private_key));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${cabecalho}.${corpo}.${assinatura}` }),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || !d.access_token) throw new Error(`token Google: ${res.status}`);
  tokenEmCache = { valor: d.access_token, expira: Date.now() + (d.expires_in ?? 3600) * 1000 };
  return d.access_token;
}

export type CompraGoogle = {
  purchaseState?: number; // 0 paga, 1 cancelada, 2 pendente
  consumptionState?: number; // 0 não consumida, 1 consumida
  purchaseType?: number; // ausente = compra normal; 0 teste, 1 código promocional, 2 recompensa
  orderId?: string;
  obfuscatedExternalAccountId?: string;
  quantity?: number;
};

function url(produtoId: string, token: string, sufixo = "") {
  return `${API}/${PACOTE_ANDROID}/purchases/products/${encodeURIComponent(produtoId)}/tokens/${encodeURIComponent(token)}${sufixo}`;
}

export async function consultarCompraGoogle(produtoId: string, token: string): Promise<CompraGoogle | null> {
  const res = await fetch(url(produtoId, token), { headers: { Authorization: `Bearer ${await tokenDeAcesso()}` } });
  if (res.status === 404 || res.status === 400 || res.status === 410) return null;
  if (!res.ok) throw new Error(`Google Play respondeu ${res.status}`);
  return res.json();
}

export async function consumirCompraGoogle(produtoId: string, token: string): Promise<void> {
  const res = await fetch(url(produtoId, token, ":consume"), {
    method: "POST",
    headers: { Authorization: `Bearer ${await tokenDeAcesso()}` },
  });
  if (!res.ok) throw new Error(`consume: ${res.status}`);
}

// Compras de teste (testadores de licença, faixas de teste) liberam acesso: é
// assim que a revisão e os testes internos funcionam. Para recusar,
// GOOGLE_PLAY_TESTE=off.
function aceitaTeste() {
  return (process.env.GOOGLE_PLAY_TESTE || "on").toLowerCase() !== "off";
}

export type ResultadoGoogle =
  | { ok: true; dias: number; plano: PlanId; compra: CompraGoogle; chave: string }
  | { motivo: string };

// Chave de idempotência: o token é único por compra; guardamos só o hash.
export function chaveCompraGoogle(token: string) {
  return `google:${createHash("sha256").update(token).digest("hex").slice(0, 40)}`;
}

export function validarCompraGoogle(produtoId: string, token: string, compra: CompraGoogle | null, userId: string): ResultadoGoogle {
  const produto = PRODUTOS_GOOGLE[produtoId];
  if (!produto) return { motivo: "produto" };
  if (!compra) return { motivo: "inexistente" };
  if (compra.purchaseState !== 0) return { motivo: "não paga" };
  if ((compra.obfuscatedExternalAccountId || "").toLowerCase() !== userId.toLowerCase()) return { motivo: "dono" };
  if (compra.purchaseType === 2) return { motivo: "recompensa" };
  if (compra.purchaseType === 0 && !aceitaTeste()) return { motivo: "teste" };
  const quantidade = Math.max(1, Math.min(compra.quantity ?? 1, 12));
  return { ok: true, dias: produto.dias * quantidade, plano: produto.plano, compra, chave: chaveCompraGoogle(token) };
}
