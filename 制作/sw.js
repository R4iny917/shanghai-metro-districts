const base=self.registration.scope
const key='metro-map:'+base
async function save(response){
 if(!response.ok||response.redirected||!response.headers.get('Content-Type')?.includes('text/html'))return
 const cache=await caches.open(key)
 await cache.put(base,response)
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  await save(await fetch(base,{cache:'no-cache'}))
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||request.mode!=='navigate')return
 const url=new URL(request.url)
 url.search='';url.hash=''
 if(url.href!==base&&url.href!==base+'index.html')return
 const network=fetch(request)
 event.waitUntil(network.then(response=>save(response.clone())).catch(()=>{}))
 event.respondWith(network.catch(async()=>{
  const cached=await caches.match(base,{cacheName:key})
  return cached||Response.error()
 }))
})
