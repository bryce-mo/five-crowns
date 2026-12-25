/* Game Night offline support. Keeps the app on the phone and checks for a newer version when online. */
const CACHE='game-night-app',PAGE=new URL('index.html',self.registration.scope).href,ICON=new URL('apple-touch-icon.png',self.registration.scope).href;
const version=t=>(t.match(/VERSION='(\d+\.\d+\.\d+)'/)||[])[1];
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
/* Only accept the real app: Wi-Fi sign-in pages and half-finished downloads are ignored. */
async function latest(){
  const r=await fetch(PAGE,{cache:'no-cache'});if(!r.ok||r.redirected)throw Error('bad response');
  const t=await r.clone().text(),v=version(t);if(!v||!t.includes("KEY='game-night-scores'")||!t.trim().endsWith('</html>'))throw Error('not the app');
  return{r,v};
}
async function check(){
  const c=await caches.open(CACHE),old=await c.match(PAGE);let cached=old?version(await old.text()):null,online=false;
  try{const{r,v}=await latest();online=true;if(!cached||newer(v,cached)){await c.put(PAGE,r);cached=v;const i=await fetch(ICON,{cache:'no-cache'}).catch(()=>null);if(i?.ok&&!i.redirected)await c.put(ICON,i)}}catch(e){}
  return{cached,online};
}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(check().then(s=>{if(!s.cached)throw Error('nothing saved yet')}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='check'&&e.ports[0])e.waitUntil(check().then(s=>e.ports[0].postMessage(s)))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;const u=new URL(e.request.url);u.search=u.hash='';
  const key=u.href===self.registration.scope||u.href===PAGE?PAGE:u.href===ICON?ICON:null;if(!key)return;
  e.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(r=>r||fetch(e.request)));
});
