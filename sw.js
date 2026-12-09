// Monitore — service worker (funcionamento offline e atualização automática)
// Ao publicar uma versão nova, mude o número abaixo.
const VERSAO = 'v79';
const CACHE = 'sentinel-camp-' + VERSAO;
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
                  './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith('sentinel-camp-') && n !== CACHE && n !== 'sentinel-camp-tiles').map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // Fundo de satélite: usa o que foi baixado pelo botão "Baixar fundo de satélite"; sem isso, internet
  if (req.method === 'GET' && req.url.indexOf('server.arcgisonline.com') !== -1){
    e.respondWith(caches.open('sentinel-camp-tiles').then(c => c.match(req.url)).then(r => r || fetch(req)));
    return;
  }
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Página do app: tenta a versão mais nova na internet; sem sinal, usa a guardada no aparelho
  if (req.mode === 'navigate'){
    e.respondWith(
      fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }
  // Ícones e demais arquivos: usa o guardado e atualiza em segundo plano
  e.respondWith(
    caches.match(req).then(guardado => {
      const rede = fetch(req).then(r => { if (r.ok){ const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => guardado);
      return guardado || rede;
    })
  );
});
