// 离线缓存：程序和仪轨数据装好就存下；录音装好后在后台慢慢存，听过的也会存。
const V='kt-__VER__',AU='kt-audio';
const SHELL=__SHELL__;
const AUDIO=__AUDIO__;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==V&&k!==AU)await caches.delete(k);
  await self.clients.claim();
  const c=await caches.open(AU);for(const u of AUDIO){try{if(!(await c.match(u)))await c.add(u)}catch(err){}}
})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.pathname.endsWith('.mp3')){e.respondWith((async()=>{const c=await caches.open(AU);const hit=await c.match(r.url,{ignoreSearch:true});if(hit&&!r.headers.get('range'))return hit;
    if(hit&&r.headers.get('range')){const b=await hit.arrayBuffer();const m=/bytes=(\d+)-(\d*)/.exec(r.headers.get('range'));const s=+m[1],en=m[2]?+m[2]:b.byteLength-1;return new Response(b.slice(s,en+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${s}-${en}/${b.byteLength}`,'Content-Length':String(en-s+1),'Accept-Ranges':'bytes'}})}
    try{const res=await fetch(r);if(res.ok&&res.status===200)c.put(r,res.clone());return res}catch(err){return hit||Response.error()}})());return}
  e.respondWith((async()=>{const c=await caches.open(V);const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('./'):null);
    const net=fetch(r).then(res=>{if(res.ok&&res.status===200)c.put(r,res.clone());return res}).catch(()=>null);
    return hit||(await net)||Response.error()})())});
