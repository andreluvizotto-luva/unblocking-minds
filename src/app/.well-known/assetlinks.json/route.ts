import { NextResponse } from "next/server";

// Digital Asset Links: prova à Google que o app br.com.maisunblocking.app é
// dono deste domínio, para os links do e-mail (ex.: redefinir senha) abrirem
// direto no app. O SHA-256 vem do certificado de assinatura do app na Play
// Console (Configuração > Integridade do app) e entra pela variável
// ANDROID_SHA256_CERT na Vercel (vários separados por vírgula). Sem ela, 404:
// o Android só ignora os links e abre o navegador, como hoje.
export const dynamic = "force-dynamic";

export function GET() {
  const certs = (process.env.ANDROID_SHA256_CERT || "").split(",").map((c) => c.trim()).filter(Boolean);
  if (certs.length === 0) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: "br.com.maisunblocking.app", sha256_cert_fingerprints: certs },
    },
  ]);
}
