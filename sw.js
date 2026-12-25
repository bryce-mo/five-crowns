/* Game Night offline support. Keeps a complete copy of each version on the phone and checks for a newer one when online. */
const PRE='game-night-app-',BASE=self.registration.scope,PAGE=new URL('index.html',BASE).href,ICON=new URL('apple-touch-icon.png',BASE).href;
const version=t=>(t.match(/VERSION='(\d+\.\d+\.\d+)'/)||[])[1];
const cmp=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0};
/* Versions saved in full, newest first. index.html goes in last, so its presence means the rest is there. */
async function saved(){
  const out=[];for(const k of await caches.keys())if(k.startsWith(PRE)&&await(await caches.open(k)).match(PAGE))out.push(k.slice(PRE.length));
  return out.sort((a,b)=>cmp(b,a));
}
async function get(url,ok){const r=await fetch(url,{cache:'no-cache'});if(!r.ok||r.redirected)throw Error('bad response');if(ok&&!ok(await r.clone().text()))throw Error('not the app');return r}
/* Wi-Fi sign-in pages, half-finished downloads and mixed versions all fail these checks and are ignored. */
async function check(){
  let have=await saved(),online=false;
  try{
    const page=await get(PAGE,t=>t.includes('content="game-night-scores"')&&t.trim().endsWith('</html>')&&version(t)),html=await page.clone().text(),v=version(html);online=true;
    if(!have.length||cmp(v,have[0])>0){
      const c=await caches.open(PRE+v),files=[...html.matchAll(/(?:src|href)="([\w-]+\.(?:js|css)\?v=[\d.]+)"/g)].map(m=>new URL(m[1],BASE).href);
      await Promise.all(files.map(async u=>c.put(u,await get(u,t=>/\.css\?/.test(u)?t.includes('@font-face'):version(t)===v))));
      await get(ICON).then(r=>c.put(ICON,r)).catch(()=>{});await c.put(PAGE,page);
      have=await saved();for(const k of await caches.keys())if(k.startsWith(PRE)&&!have.slice(0,2).includes(k.slice(PRE.length)))await caches.delete(k);
    }
  }catch(e){}
  return{cached:have[0]||null,online};
}
let running=null;const once=()=>running??=check().finally(()=>running=null);
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(once().then(s=>{if(!s.cached)throw Error('nothing saved yet')}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='check'&&e.ports[0])e.waitUntil(once().then(s=>e.ports[0].postMessage(s)))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(!u.href.startsWith(BASE))return;
  const bare=u.origin+u.pathname,page=bare===BASE||bare===PAGE;if(!page&&bare!==ICON&&!/\.(js|css)$/.test(u.pathname)||bare.endsWith('/sw.js'))return;
  e.respondWith((async()=>{for(const v of await saved()){const r=await(await caches.open(PRE+v)).match(page?PAGE:bare===ICON?ICON:u.href);if(r)return r}return fetch(e.request)})());
});
