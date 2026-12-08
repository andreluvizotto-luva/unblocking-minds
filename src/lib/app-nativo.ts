// Marca que o app das lojas (Capacitor, pasta mobile/) acrescenta ao
// User-Agent do WebView — ver appendUserAgent em mobile/capacitor.config.ts.
// Serve para cumprir regras de loja, não como segurança: qualquer um pode
// forjar um User-Agent, e nada aqui libera acesso a coisa alguma.
//
// Os hooks de React ficam em use-app-nativo.ts, porque este arquivo também
// é importado pelo proxy (servidor), onde hooks não podem entrar.
//
// Por que existe: Apple (diretriz 3.1.1) e Google Play (política de
// pagamentos) exigem a cobrança da própria loja para bens digitais vendidos
// DENTRO do app, e proíbem códigos próprios que destravam conteúdo. Por isso,
// no app nativo, o checkout da InfinitePay, o cartão presente (compra e
// resgate) e a mensalidade somem. Também não dizemos onde comprar — "vá ao
// site para assinar" é vedado fora dos programas de link externo.
export const APP_UA_MARKER = "MaisUnblockingApp";

export function isAppNativoUA(userAgent: string | null | undefined): boolean {
  return !!userAgent && userAgent.includes(APP_UA_MARKER);
}

export function isAppNativo(): boolean {
  if (typeof navigator === "undefined") return false;
  return isAppNativoUA(navigator.userAgent);
}


// No iPhone a assinatura existe, mas cobrada pela Apple (StoreKit, ver
// apple-iap.ts e AssinaturaApple.tsx). No Android o app segue "só de
// consumo", que a Google Play aceita: sem compra nenhuma dentro do app.
// Cartão presente (compra e resgate de código) e mensalidade ficam fora do
// app nas duas plataformas.
export function isAppNativoIOSUA(userAgent: string | null | undefined): boolean {
  return isAppNativoUA(userAgent) && /iPhone|iPad|iPod|Macintosh/.test(userAgent || "");
}

export function isAppNativoIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return isAppNativoIOSUA(navigator.userAgent);
}
