// Service worker do +Unblocking: SÓ mostra uma tela de "sem conexão" quando
// uma navegação falha por falta de rede. Não guarda páginas, APIs nem áudio
// em cache, de propósito: o app é logado e muda a cada aula, e um cache
// velho entregaria a aula ou a sessão errada. Para mudar este arquivo, suba
// a VERSAO (o navegador troca o worker quando o conteúdo muda).
const VERSAO = "v1";
const CACHE = `offline-${VERSAO}`;
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE)));
});
