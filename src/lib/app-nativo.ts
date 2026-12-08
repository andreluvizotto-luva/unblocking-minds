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
// no app nativo, a assinatura, o cartão presente (compra e resgate) e a
// mensalidade somem: o aluno só entra com a conta que já tem. Também não
// dizemos onde comprar — "vá ao site para assinar" é vedado pela Apple
// fora dos programas de link externo.
export const APP_UA_MARKER = "MaisUnblockingApp";

export function isAppNativoUA(userAgent: string | null | undefined): boolean {
  return !!userAgent && userAgent.includes(APP_UA_MARKER);
}

export function isAppNativo(): boolean {
  if (typeof navigator === "undefined") return false;
  return isAppNativoUA(navigator.userAgent);
}


// No iPhone o app é só para quem já tem conta (sem "Cadastre-se"): um
// cadastro novo cairia no teste grátis e, ao fim dele, num acesso que só se
// renova fora do app — exatamente o caso que a revisão da Apple recusa pela
// diretriz 3.1.1. Na Google Play o app "só de consumo" é aceito, então lá o
// cadastro continua.
export function isAppNativoIOS(): boolean {
  return isAppNativo() && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
}
