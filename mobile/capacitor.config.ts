import type { CapacitorConfig } from "@capacitor/cli";

// App das lojas = casca nativa (Capacitor) que abre o site de produção.
// Por que não empacotar o site: o +Unblocking é Next com rotas de servidor
// (aula, Claude, OpenAI, pagamentos) e chaves que só podem morar no servidor;
// não existe "build estático" dele. Assim, cada deploy na main chega ao app
// sem nova versão nas lojas — só mudanças nesta pasta exigem reenvio.
//
// O que é nativo de verdade (o que a Apple cobra na diretriz 4.2): lembrete
// diário por notificação local, tela de erro offline embarcada, links do
// e-mail abrindo no app (Universal/App Links), microfone com permissão do
// sistema e ícone/splash próprios.
const config: CapacitorConfig = {
  appId: "br.com.maisunblocking.app",
  appName: "+Unblocking",
  webDir: "www",
  server: {
    url: "https://www.maisunblocking.com.br",
    // Só HTTPS; qualquer outro domínio abre no navegador do sistema.
    cleartext: false,
    // Página embarcada mostrada quando o site não carrega (sem internet).
    errorPath: "index.html",
  },
  // O site lê isto (src/lib/app-nativo.ts) para esconder compras dentro do
  // app, como exigem as regras de pagamento das duas lojas.
  appendUserAgent: "MaisUnblockingApp/1.0",
  backgroundColor: "#283758",
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    // O site já recua o conteúdo com env(safe-area-inset-*) (globals.css).
    contentInset: "never",
    limitsNavigationsToAppBoundDomains: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#283758",
      showSpinner: false,
    },
    LocalNotifications: {
      iconColor: "#f6a017",
    },
  },
};

export default config;
