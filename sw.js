// Guarda o app no aparelho para abrir sem internet. Mudou algum arquivo? Troque o número da versão.
const VERSAO = "flashcards-amt-14";
const ARQUIVOS = ["./", "index.html", "estilo.css", "cartas.js", "questoes.js", "plano.js", "placas.js", "app.js", "overpass.woff2", "manifest.webmanifest", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("flashcards-amt-") && x !== VERSAO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSAO).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
