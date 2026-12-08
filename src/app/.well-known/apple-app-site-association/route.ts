import { NextResponse } from "next/server";

// Universal Links do iOS: autoriza o app (Team ID da conta Apple Developer +
// bundle br.com.maisunblocking.app) a abrir os links deste domínio. O Team ID
// entra pela variável APPLE_TEAM_ID na Vercel; sem ela, 404 e o iPhone segue
// abrindo os links no Safari, como hoje.
//
// Só os caminhos que fazem sentido no app: login e redefinir senha. Gift,
// assinatura e mensalidade ficam de fora — no app não há compra
// (src/lib/app-nativo.ts), então esses links precisam abrir no navegador.
export const dynamic = "force-dynamic";

export function GET() {
  const team = (process.env.APPLE_TEAM_ID || "").trim();
  if (!team) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json({
    applinks: {
      details: [
        {
          appIDs: [`${team}.br.com.maisunblocking.app`],
          components: [{ "/": "/redefinir-senha*" }, { "/": "/login*" }],
        },
      ],
    },
  });
}
