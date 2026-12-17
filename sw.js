const prefix='simple-reader:'+self.registration.scope+':'
const version=prefix+'7'
const files=['./','index.html','styles.css?v=4','app.js?v=7','manifest.webmanifest',
 'icon-180.png','icon-192.png','icon-512.png','vendor/Readability.js',
 'vendor/pdf.mjs','vendor/worker.mjs','vendor/mammoth.js']
const urls=new Set(files.map(path=>new URL(path,self.registration.scope).href))
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(version).then(cache=>cache.addAll(files)))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys()){
   if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
  }
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request
 const url=new URL(request.url)
 url.hash=''
 if(request.mode==='navigate')url.search=''
 if(request.method!=='GET'||!urls.has(url.href))return
 event.respondWith(caches.open(version).then(async cache=>
  (await cache.match(url.href))||fetch(request)))
})
