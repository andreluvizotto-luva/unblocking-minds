import { X509Certificate, createPublicKey, verify as verificarAssinatura } from "crypto";
import type { PlanId } from "./infinitepay";

// Compra pela Apple (StoreKit 2) no app do iPhone. O app manda ao servidor a
// transação assinada pela Apple (JWS) e o servidor só libera acesso depois de
// conferir, aqui, sem chamar ninguém:
//   1. a cadeia de certificados termina na raiz "Apple Root CA - G3"
//      (impressão digital fixa abaixo) e cada certificado assina o anterior;
//   2. o certificado folha e o intermediário são os de assinatura da App Store
//      (OIDs da Apple), não um certificado qualquer emitido pela mesma raiz;
//   3. a assinatura ES256 do JWS bate com a chave da folha;
//   4. bundle, produto, tipo e dono (appAccountToken = id do aluno) conferem.
// Assim um JWS forjado, de outro app ou de outro aluno não libera nada.
//
// Os produtos são "assinaturas não renováveis" no App Store Connect: o mesmo
// modelo do site (paga uma vez, soma dias, sem renovação automática).

const RAIZ_APPLE_G3_SHA256 =
  "63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79";
// 1.2.840.113635.100.6.11.1 (folha: assinatura de recibos da App Store) e
// 1.2.840.113635.100.6.2.1 (intermediário: Apple WWDR), em DER.
const OID_FOLHA = Buffer.from("060a2a864886f76364060b01", "hex");
const OID_INTERMEDIARIO = Buffer.from("060a2a864886f76364060201", "hex");

export const BUNDLE_ID = "br.com.maisunblocking.app";

// IDs criados no App Store Connect. Os dias saem daqui, nunca do aparelho.
export const PRODUTOS_APPLE: Record<string, { plano: PlanId; dias: number }> = {
  "br.com.maisunblocking.app.mensal": { plano: "monthly", dias: 30 },
  "br.com.maisunblocking.app.trimestral": { plano: "quarterly", dias: 90 },
  "br.com.maisunblocking.app.semestral": { plano: "semiannual", dias: 180 },
};

export type TransacaoApple = {
  transactionId: string;
  originalTransactionId?: string;
  bundleId: string;
  productId: string;
  type: string;
  appAccountToken?: string;
  environment: "Production" | "Sandbox" | string;
  price?: number; // milésimos da moeda (77900 = R$ 77,90)
  currency?: string;
  purchaseDate?: number;
  revocationDate?: number;
};

function b64url(s: string) {
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

// Verifica o JWS e devolve o conteúdo. Lança erro em qualquer falha.
// raizEsperada só muda em teste (cadeia gerada localmente).
export function verificarJWSApple(jws: string, agora = new Date(), raizEsperada = RAIZ_APPLE_G3_SHA256): any {
  const partes = jws.split(".");
  if (partes.length !== 3) throw new Error("JWS malformado");
  const cabecalho = JSON.parse(b64url(partes[0]).toString("utf8"));
  if (cabecalho.alg !== "ES256" || !Array.isArray(cabecalho.x5c) || cabecalho.x5c.length !== 3) {
    throw new Error("Cabeçalho inesperado");
  }
  const certs = cabecalho.x5c.map((c: string) => new X509Certificate(Buffer.from(c, "base64")));
  const [folha, intermediario, raiz] = certs;

  if (raiz.fingerprint256 !== raizEsperada) throw new Error("Raiz não é a da Apple");
  for (const c of certs) {
    if (new Date(c.validFrom) > agora || agora > new Date(c.validTo)) throw new Error("Certificado fora da validade");
  }
  if (!folha.checkIssued(intermediario) || !folha.verify(intermediario.publicKey)) throw new Error("Folha não emitida pelo intermediário");
  if (!intermediario.checkIssued(raiz) || !intermediario.verify(raiz.publicKey)) throw new Error("Intermediário não emitido pela raiz");
  if (!folha.raw.includes(OID_FOLHA) || !intermediario.raw.includes(OID_INTERMEDIARIO)) throw new Error("Certificados sem os OIDs da App Store");

  const ok = verificarAssinatura(
    "sha256",
    Buffer.from(`${partes[0]}.${partes[1]}`),
    { key: createPublicKey(folha.publicKey.export({ type: "spki", format: "pem" })), dsaEncoding: "ieee-p1363" },
    b64url(partes[2])
  );
  if (!ok) throw new Error("Assinatura inválida");
  return JSON.parse(b64url(partes[1]).toString("utf8"));
}

// Compras de teste (Sandbox/TestFlight) também liberam acesso: é assim que a
// revisão da Apple testa a compra. Para recusar, APPLE_IAP_SANDBOX=off.
function aceitaSandbox() {
  return (process.env.APPLE_IAP_SANDBOX || "on").toLowerCase() !== "off";
}

export type ResultadoValidacao =
  | { ok: true; t: TransacaoApple; dias: number; plano: PlanId }
  | { ok: false; motivo: string };

export function validarTransacaoApple(jws: string, userId: string): ResultadoValidacao {
  let t: TransacaoApple;
  try {
    t = verificarJWSApple(jws);
  } catch (e: any) {
    return { ok: false, motivo: `jws: ${e?.message}` };
  }
  if (t.bundleId !== BUNDLE_ID) return { ok: false, motivo: "bundle" };
  const produto = PRODUTOS_APPLE[t.productId];
  if (!produto) return { ok: false, motivo: "produto" };
  if (t.type !== "Non-Renewing Subscription") return { ok: false, motivo: "tipo" };
  if (t.revocationDate) return { ok: false, motivo: "reembolsada" };
  if (!t.appAccountToken || t.appAccountToken.toLowerCase() !== userId.toLowerCase()) return { ok: false, motivo: "dono" };
  if (t.environment !== "Production" && !(t.environment === "Sandbox" && aceitaSandbox())) return { ok: false, motivo: "ambiente" };
  return { ok: true, t: { ...t, transactionId: String(t.transactionId) }, dias: produto.dias, plano: produto.plano };
}
