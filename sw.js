const version='4fcc72653d82709c', assets=["./artwork/breeze.jpg","./artwork/chill-sing.jpg","./artwork/city.jpg","./artwork/drums.jpg","./artwork/guitar.jpg","./artwork/keys.jpg","./artwork/move.jpg","./audio/breeze-band.wav","./audio/breeze-lead.wav","./audio/breeze-theme.wav","./audio/city-band.wav","./audio/city-lead.wav","./audio/city-theme.wav","./audio/move-band.wav","./audio/move-lead.wav","./audio/move-theme.wav","./branding/icon.png","./branding/small.png","./index.html","./manifest.webmanifest","./src/accessibility/settings.js","./src/app/main.js","./src/app/offline.js","./src/app/state.js","./src/audio/performance.js","./src/audio/player.js","./src/audio/strikes.js","./src/components/icons.js","./src/components/screens.js","./src/components/time.js","./src/game/input.js","./src/game/score.js","./src/game/session.js","./src/game/workload.js","./src/styles/main.css","./src/tracks/arrangement.js","./src/tracks/charts.js","./src/tracks/index.js"];
const prefix='heartbeat-'+self.registration.scope+'-'
const key=prefix+version
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(key).then(cache=>cache.addAll(assets.map(
    path=>new Request(path,{cache:'reload'})
  ))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k.startsWith(prefix) && k!==key) await caches.delete(k)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'|| !url.href.startsWith(self.registration.scope)) return
  url.search=''
  if(url.href===self.registration.scope) url.pathname+='index.html'
  event.respondWith(caches.open(key).then(cache=>cache.match(url.href)).then(hit=>hit||fetch(event.request)))
})
// Verify the active generation only. The check never fills missing entries from the network.
self.addEventListener('message',event=>{
  if(event.data!=='check' || !event.ports[0]) return
  event.waitUntil((async()=>{
    const cache=await caches.open(key)
    const keys=new Set((await cache.keys()).map(request=>request.url))
    event.ports[0].postMessage(assets.every(path=>keys.has(new URL(path,self.registration.scope).href)))
  })())
})
