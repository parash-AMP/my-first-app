const CACHE='amp-shell-inline-flight-v1';
const ASSETS=['./','./index.html','./graphite.css?v=7','./glass-tabs.js?v=3','./locked-in.mp3','./soundtrack.js?v=20261216-audio-playback1','./styles.css?v=20261213-lockedin1','./section-order.css?v=3','./section-order.js?v=3','./app.js?v=20261220-inline-flight1','./flight.html?v=1','./calendar-sync.js?v=20261203-property1','./tax-engine.js?v=20261203-property1','./tax-ui.js?v=20261203-property1','./finance.js?v=20261203-property1','./backup.js?v=20261214-wealthroad1','./enrichment.js?v=20261214-valuationfill1','./personalization.js?v=20261203-property1','./achievements.js?v=20261203-property1','./manifest.json','./amp-graphite-180.png','./amp-graphite-192.png','./amp-graphite-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('amp-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Safari can request only part of the MP3. Cache the full install asset,
// never a 206, and serve correctly sized ranges when offline.
async function offlineAudioRange(request, cached) {
  const bytes = await cached.arrayBuffer();
  const total = bytes.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') || '');
  const invalid = () => new Response(null, {
    status: 416, headers: {'Content-Range': 'bytes */'+total}
  });
  if (!match || (!match[1] && !match[2])) return invalid();
  const start = match[1] ? Number(match[1]) : Math.max(0, total - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
  if (start >= total || end < start) return invalid();
  return new Response(bytes.slice(start,end+1), {status:206, headers:{
    'Content-Type':cached.headers.get('Content-Type') || 'audio/mpeg',
    'Accept-Ranges':'bytes', 'Content-Range':'bytes '+start+'-'+end+'/'+total,
    'Content-Length':String(end-start+1)
  }});
}
self.addEventListener('fetch',e=>{
  const request=e.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try {
      const response=await fetch(request);
      if(response.ok && response.status!==206 && !request.headers.has('Range')) {
        void cache.put(request,response.clone()).catch(()=>{});
      }
      return response;
    } catch(error) {
      const cached=await cache.match(request);
      if(!cached) throw error;
      if(url.pathname.endsWith('/locked-in.mp3') && request.headers.has('Range')) {
        return offlineAudioRange(request,cached);
      }
      return cached;
    }
  })());
});
