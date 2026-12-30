/* Deixa o site abrir sem internet. Com internet, busca sempre a versão mais nova. */
var CAIXA = 'carteira-logo-ali-v1';
var ARQUIVOS = ['./', 'index.html', 'css/estilo.css', 'js/firebase-config.js', 'js/motor.js', 'js/dados.js', 'js/site.js',
  'data/materias.js', 'data/aulas.js', 'data/questoes.js', 'manifest.webmanifest', 'icones/icone.svg', 'icones/icone-192.png',
  'fontes/overpass-latin-400-normal.woff2', 'fontes/overpass-latin-600-normal.woff2', 'fontes/overpass-latin-800-normal.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CAIXA).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return k.indexOf('carteira-logo-ali') === 0 && k !== CAIXA ? caches.delete(k) : null; })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;   // Firebase e outros sites passam direto
  e.respondWith(new Promise(function (ok, erro) {
    var pronto = false;
    function guardado() { return caches.match(r, { ignoreSearch: true }).then(function (x) { return x || (r.mode === 'navigate' ? caches.match('index.html') : undefined); }); }
    var t = setTimeout(function () { guardado().then(function (x) { if (x && !pronto) { pronto = true; ok(x); } }); }, 4000);   // internet lenta: usa o que já tem
    fetch(r).then(function (x) {
      clearTimeout(t);
      if (x.ok) { var c = x.clone(); caches.open(CAIXA).then(function (k) { k.put(r, c); }); }
      if (!pronto) { pronto = true; ok(x); }
    }).catch(function (m) { clearTimeout(t); guardado().then(function (x) { if (!pronto) { pronto = true; if (x) ok(x); else erro(m); } }); });
  }));
});
