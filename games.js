/* ---------- shared helpers ---------- */
const VERSION='1.0.7',KEY='game-night-scores',OLDKEY='five-crowns-scorer';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>String(n).replace('-','−'),clone=o=>JSON.parse(JSON.stringify(o)),range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const pip=s=>`<svg class="pip" aria-hidden="true"><use href="#${s}"/></svg>`;
const active=g=>g.players.filter(p=>!p.left),uname=(g,id)=>g.players.find(p=>p.id===id)?.name||'';
const pts=(g,r,id)=>GAMES[g.game].score(g,r,id);
const total=(g,p,k=g.rounds.length)=>p.base+g.rounds.slice(0,k).reduce((t,r)=>t+(pts(g,r,p.id)||0),0);
const steps=(a,now,past)=>a.length>13?'':`<ol class="steps" aria-label="Rounds">${a.map((x,i)=>`<li class="${i===now?'now':i<past?'past':'next'}">${x}</li>`).join('')}</ol>`;
const sides=(g,on)=>g.players.length>(on?4:3)?'':`<div class="sides">${g.players.map(p=>`<div class="${p.id===on?'on':''}"><small>${esc(p.name)}</small><span class="big">${num(total(g,p))}</span></div>`).join('')}</div>`;
const outBtn=(d,p)=>`<button data-a="out" data-p="${p.id}" aria-pressed="${d.out===p.id}" aria-label="${esc(p.name)} went out">Out</button>`;
const box=(id,f,v,l)=>`<input id="sc_${id}_${f}" class="sc" data-p="${id}" data-f="${f}" inputmode="numeric" maxlength="5" autocomplete="off" enterkeyhint="next" value="${v??''}" aria-label="${esc(l)}">`;
const cnt=(p,f='s')=>`<button data-a="calc" data-p="${p.id}" data-f="${f}" aria-label="Count for ${esc(p.name)}">Count</button>`;
const simpleRow=(c,p)=>`<div class="row"><div><b>${esc(p.name)}</b><small class="soft">${place(c.g,p)}</small></div>${outBtn(c.d,p)}${box(p.id,'s',c.d.s[p.id],'Points for '+p.name)}${cnt(p)}</div>`;
/* checks shared by every game where players score what is left in hand */
function simpleCheck(c,max,what,low,nobody){
  const{d,ps}=c,miss=ps.filter(p=>d.s[p.id]==null);if(miss.length)return['Still need points for '+list(miss.map(p=>p.name))+'.'];
  const hi=ps.find(p=>d.s[p.id]>max);if(hi)return[`${hi.name} can't have ${d.s[hi.id]}. The most ${what} can cost is ${max}.`];
  const z=ps.filter(p=>d.s[p.id]===0);if(!d.out&&z.length===1&&c.g.game!=='phase')d.out=z[0].id;
  const l=low&&ps.find(p=>d.s[p.id]>0&&low(d.s[p.id]));if(l)return[,`${l.name} has ${d.s[l.id]}, which those cards can't add up to.`];
  if(!d.out)return[,z.length?'Tap Out for whoever went out first.':nobody];
  return[];
}
const simple={blank:()=>({s:{},out:null,h:{}}),score:(g,r,id)=>r.s[id]==null?null:r.s[id]-(r.out===id?g.opts.bonus||0:0),
  tidy:(c)=>({s:Object.fromEntries(c.ps.map(p=>[p.id,c.d.s[p.id]])),out:c.d.out,h:clone(c.d.h||{})}),
  setOut:(d,p)=>{if(d.out===p){d.out=null;delete d.s[p]}else{d.out=p;d.s[p]=0}delete d.h?.[p]},
  setVal:(d,p,f,v)=>{if(v==null)delete d.s[p];else d.s[p]=v;if(d.out===p&&v!==0)d.out=null}};

/* ---------- artwork ---------- */
const cd=(x,y,r,fill,inner,w=46,h=66)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w/2+3}" y="${-h/2+4}" width="${w}" height="${h}" rx="6" fill="#000" opacity=".2"/><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="6" fill="${fill}"/>${inner}</g>`;
const sym=(n,x,y,s,f)=>`<use href="#${n}" x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" fill="${f}"/>`;
const tx=(t,x,y,s,f,font,ex='')=>`<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" font-family="${font}" ${ex}>${t}</text>`;
const PC=['#1a1a1f','#1b7ec2','#1f9d4d','#d22f2f','#8a5a2b','#2348b8','#c7850a','#8b2fb0','#0b8a80','#7f8a10','#d9611a','#a3195b','#4a4a55'];
function half(n,x,y,s){
  if(n==null)return'';if(n>12)return tx(n,x+s/2,y+s*.68,s*.5,'#1a1a1f','Figtree,sans-serif','font-weight="700"');
  const P={0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,1,2,6,7,8],7:[0,1,2,4,6,7,8],8:[0,1,2,3,5,6,7,8],9:range(0,8)};
  const xy=n<10?P[n].map(i=>[.22+.28*Math.floor(i/3),.22+.28*(i%3)]):[4,n-8,4].flatMap((k,j)=>range(0,k-1).map(i=>[.22+.28*j,k===4?.16+.227*i:k===2?.16+.68*i:.2+.3*i]));
  return xy.map(([a,b])=>`<circle cx="${(x+b*s).toFixed(1)}" cy="${(y+a*s).toFixed(1)}" r="${s*.092}" fill="${PC[n]}"/>`).join('');
}
const tile=(a,b,cls='')=>`<svg class="${cls}" viewBox="0 0 108 56" aria-hidden="true"><rect x="1" y="1" width="106" height="54" rx="8" fill="#fffdf6" stroke="#1a1a1f33" stroke-width="2"/><path d="M54 8V48" stroke="#1a1a1f" stroke-width="2" opacity=".55"/>${half(a,3,3,50)}${half(b,55,3,50)}</svg>`;
const wheel=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#1d1512"/><circle cx="${x}" cy="${y}" r="${r*.45}" fill="#ffcf5a"/>`;
const ART={
  scrabble:`<svg class="art" viewBox="0 0 200 130" aria-hidden="true">${[['W',4,33,-5],['O',1,66,3],['R',1,100,-2],['D',2,134,4],['S',1,167,-4]].map(([l,v,x,r])=>`<g transform="translate(${x} ${l==='R'?52:64}) rotate(${r})"><rect x="-16" y="-19" width="33" height="40" rx="4" fill="#b98a48"/><rect x="-17" y="-21" width="33" height="39" rx="4" fill="#f3dcae"/>${tx(l,-2,9,25,'#2a1a08','Jost,Futura,Arial,sans-serif','font-weight="700"')}${tx(v,11,14,9,'#2a1a08','Jost,Futura,Arial,sans-serif','font-weight="700"')}</g>`).join('')}<path d="M4 82H196L200 108H0Z" fill="#9a5a24"/><path d="M4 82H196L197 89H3Z" fill="#c98544"/><path d="M0 108H200V114H0Z" fill="#5f3210"/></svg>`,
  crowns:`<svg class="art" viewBox="0 0 200 130" aria-hidden="true"><path d="M30 56 66 84 72 38 100 78 100 26 128 78 134 38 134 84 170 56 158 118H42Z" transform="translate(4 5)" fill="#000" opacity=".22"/><path d="M30 56 64 86 68 40 90 80 100 28 110 80 132 40 136 86 170 56 158 118Q100 128 42 118Z" fill="#ffc83d"/><path d="M100 28 110 80 132 40 136 86 170 56 158 118Q130 123 100 123Z" fill="#c97a08" opacity=".35"/>${[['star',28,44,'#ffc83d'],['heart',66,26,'#ff5d74'],['spade',100,13,'#fff'],['club',134,26,'#4fd08a'],['diamond',172,44,'#6fb0ff']].map(a=>sym(a[0],a[1],a[2],22,a[3])).join('')}</svg>`,
  phase:`<svg class="art" viewBox="0 0 200 130" aria-hidden="true">${[[44,84,-24,'#e0312f','3'],[82,70,-9,'#1f9d4d','6'],[122,70,7,'#f6c20e','9'],[162,82,22,'#fff','10']].map(([x,y,r,f,t])=>cd(x,y,r,f,tx(t,-1,14,t==='10'?34:42,f==='#fff'?'#1c4bd0':f==='#f6c20e'?'#2a2100':'#fff','Rubik,Arial,sans-serif','font-weight="900" font-style="italic"'),56,82)).join('')}</svg>`,
  canasta:`<svg class="art" viewBox="0 0 200 130" aria-hidden="true">${cd(66,48,-20,'#fffdf6',tx('K',-10,-10,20,'#c41f3a','Oleo Script,cursive')+sym('heart',4,8,22,'#c41f3a'),46,68)}${cd(134,48,20,'#fffdf6',tx('A',-10,-10,20,'#24242c','Oleo Script,cursive')+sym('spade',4,8,22,'#24242c'),46,68)}${cd(100,40,0,'#fffdf6',tx('7',-12,-12,20,'#c41f3a','Oleo Script,cursive')+sym('diamond',2,6,24,'#c41f3a'),46,68)}<path d="M36 66H164L150 124H50Z" fill="#9c5312"/><g stroke="#c77a2b" stroke-width="7" stroke-dasharray="15 9"><path d="M42 78H160"/><path d="M58 92H154" /><path d="M48 106H152"/><path d="M62 119H148"/></g><path d="M36 66 50 124H64V66Z" fill="#000" opacity=".14"/><rect x="29" y="58" width="142" height="13" rx="6.500" fill="#6f3707"/></svg>`,
  five:`<svg class="art" viewBox="0 0 200 130" aria-hidden="true">${cd(52,76,-18,'#fffdf6',tx('J',-15,-16,24,'#c41f3a','Alfa Slab One,serif')+sym('heart',4,12,30,'#c41f3a'),60,86)}${cd(148,76,18,'#fffdf6',tx('J',-15,-16,24,'#c41f3a','Alfa Slab One,serif')+sym('diamond',4,12,30,'#c41f3a'),60,86)}${cd(100,66,0,'#fffdf6','<path d="M-19 14C-27-2-24-15-12-19-8-12-6-8-3-3-3-14 0-22 6-26 12-18 11-8 8-2 13-8 20-9 25-3 21 1 19 8 18 14Z" fill="#e0a30c"/><path d="M6-26C12-18 11-8 8-2 13-8 20-9 25-3 21 1 19 8 18 14H0L-3-3C-3-14 0-22 6-26Z" fill="#c41f3a"/><circle cx="-13" cy="-20" r="4" fill="#0d5236"/><circle cx="6" cy="-28" r="4" fill="#0d5236"/><circle cx="25" cy="-3" r="4" fill="#0d5236"/><rect x="-20" y="14" width="39" height="8" rx="4" fill="#24242c"/>'+tx('500',0,41,17,'#24242c','Alfa Slab One,serif'),66,96)}</svg>`,
  train:`<svg class="art" viewBox="0 0 200 130" aria-hidden="true"><g fill="#ffe3cf" opacity=".9"><circle cx="150" cy="22" r="10"/><circle cx="132" cy="15" r="13"/><circle cx="110" cy="17" r="9"/></g><rect y="117" width="200" height="4" fill="#3a1000"/>
  <rect x="-22" y="60" width="86" height="44" rx="6" fill="#fffdf6"/><path d="M21 66V98" stroke="#1a1a1f" stroke-width="2" opacity=".6"/>${half(5,-20,62,40)}${half(4,22,62,40)}<rect x="62" y="94" width="22" height="5" fill="#1d1512"/>${wheel(-4,107,9)}${wheel(46,107,9)}
  <rect x="82" y="46" width="42" height="56" fill="#0f8f8a"/><rect x="76" y="39" width="54" height="9" rx="3" fill="#1d1512"/><rect x="91" y="55" width="22" height="19" rx="3" fill="#ffcf5a"/><rect x="122" y="64" width="56" height="38" rx="6" fill="#12aaa3"/><rect x="122" y="86" width="56" height="16" fill="#000" opacity=".16"/><path d="M144 34H166L161 64H149Z" fill="#1d1512"/><circle cx="178" cy="76" r="7" fill="#ffcf5a"/><path d="M176 98H190L200 117H176Z" fill="#1d1512"/>${wheel(98,103,14)}${wheel(136,106,11)}${wheel(163,106,11)}</svg>`
};

/* ---------- the games ----------
   To add a game: add an entry here, an ART drawing above, and a [data-g=...] colour block in the CSS.
   Each entry says how a round is entered (play), checked (check), scored (score) and when it ends (over). */
const RK={11:'J',12:'Q',13:'K'},rk=n=>RK[n]||String(n),plural=n=>({11:'Jacks',12:'Queens',13:'Kings'}[n]||n+'s'),suit=n=>['star','heart','club','spade','diamond'][(n+2)%5];
const PHASES=['2 sets of 3','Set of 3 + run of 4','Set of 4 + run of 4','Run of 7','Run of 8','Run of 9','2 sets of 4','7 cards of one colour','Set of 5 + set of 2','Set of 5 + set of 3'];
const phs=g=>({all:range(0,9),even:[1,3,5,7,9],odd:[0,2,4,6,8],half:range(0,4)}[g.opts.set]||range(0,9));
const comp=(g,p,k=g.rounds.length)=>(p.ph||0)+g.rounds.slice(0,k).filter(r=>r.done?.[p.id]).length;
const SU=[['S','spade',40,'♠'],['C','club',60,'♣'],['D','diamond',80,'♦'],['H','heart',100,'♥'],['N','',120,'NT']];
const bk=(l,s)=>l+'-'+s,bl=k=>k==='M'||k==='O'?0:parseInt(k),bs=k=>SU.find(s=>s[0]===k.slice(-1));
const bidPts=k=>k==='M'?250:k==='O'?500:bs(k)[2]+(bl(k)-6)*100;
const bidTxt=k=>k==='M'?'Misère':k==='O'?'Open misère':bl(k)+bs(k)[3];
const LV=Object.fromEntries(Object.entries({1:'EAIONRTLSU',2:'DG',3:'BCMP',4:'FHVWY',5:'K',8:'JX',10:'QZ'}).flatMap(([v,l])=>[...l].map(c=>[c,+v])));
const wordPts=w=>[...w.t].reduce((t,c,i)=>t+(LV[c]||0)*[1,2,3,0][w.m[i]||0],0)*w.w;
const turnPts=(g,r)=>r.pass?0:r.v??r.words.reduce((t,w)=>t+wordPts(w),0)+(r.bingo?+g.opts.bingo:0);
const leftPts=s=>/^\d+$/.test(s||'')?+s:[...(s||'')].reduce((t,c)=>t+(LV[c]||0),0);
const mainWord=r=>r.words?.map(w=>w.t).filter(Boolean).sort((a,b)=>b.length-a.length)[0]||'';
const wordTiles=(w,i)=>[...w.t].map((c,j)=>{const m=w.m[j]||0;return `<button class="m${m}" data-a="tilem" data-i="${i}" data-j="${j}" aria-label="${c}, ${['normal','double letter','triple letter','blank'][m]}">${m?`<i>${['','×2','×3','blank'][m]}</i>`:''}${c}<sub>${m===3?0:LV[c]}</sub></button>`}).join('');
const defs=(g,r)=>g.players.filter(p=>p.id!==r.bid&&p.id!==r.partner);
const made=r=>bl(r.kind)?r.won>=bl(r.kind):r.won===0;
const canTarget=(n,t)=>n===3?7500:n===6?(t===2?10000:7500):5000;
const GAMES={
crowns:{...simple,name:'5 Crowns',line:'11 rounds, lowest score wins',low:true,ns:range(1,12),n0:4,hand:'round',
  opts:[{k:'from',l:'First round',o:()=>range(3,13).map(n=>[n,`${n} cards, ${plural(n)} wild`])},{k:'to',l:'Last round',o:o=>range(+o.from,13).map(n=>[n,`${n} cards, ${plural(n)} wild`])},{k:'joker',l:'Joker points'},{k:'wild',l:'Wild card points'},{k:'bonus',l:'Points off for going out'}],
  def:{from:3,to:13,joker:50,wild:20,bonus:0},std:'Standard rules: 11 rounds, Jokers 50, wilds 20, nothing off for going out.',
  note:n=>n>7?'One box is made for up to 7 players. Shuffle in a second set for this many.':'',
  hero:c=>{const n=c.g.opts.from+c.i,s=suit(n),ix=`<span class="ix">${rk(n)}${pip(s)}</span>`,o=c.g.opts;return{cls:s,h:plural(n)+' are wild',p:`Round ${c.i+1} of ${o.to-o.from+1}. Deal ${n} cards each.`,art:`<div class="card" aria-hidden="true">${ix}${ix}${pip(s)}</div>`,x:steps(range(o.from,o.to).map(rk),c.i,c.g.rounds.length)}},
  now:g=>plural(Math.min(g.opts.from+g.rounds.length,g.opts.to))+' round',rl:(g,i)=>rk(g.opts.from+i),rn:(g,i)=>plural(g.opts.from+i),
  play:c=>`<h2>Points left in hand</h2>${c.ps.map(p=>simpleRow(c,p)).join('')}`,
  next:c=>c.g.opts.from+c.i>=c.g.opts.to?'Finish the game':`Save round, then ${plural(c.g.opts.from+c.i+1)}`,
  keys:c=>{const n=c.g.opts.from+c.i,o=c.g.opts;return[...range(3,13).map(k=>({k:String(k),l:rk(k),v:k===n?o.wild:k,w:k===n})),{k:'X',l:'Joker',v:o.joker,w:true}]},limit:c=>c.g.opts.from+c.i,
  check:c=>{const n=c.g.opts.from+c.i,o=c.g.opts;return simpleCheck(c,n*Math.max(o.joker,o.wild,13),n+' cards',v=>v<3,'Nobody has gone out yet. Tap Out for that player.')},
  over:g=>g.rounds.length>g.opts.to-g.opts.from,full:g=>g.opts.from===3&&g.rounds.length===11,
  rules:g=>`<h2>What cards cost you</h2><div class="vals"><span>Joker</span><b>${g?.opts.joker??50}</b><span>The round's wild card</span><b>${g?.opts.wild??20}</b><span>King, Queen, Jack</span><b>13, 12, 11</b><span>3 to 10</span><b>Face value</b></div><h2>Rounds</h2><p>The first round deals 3 cards with 3s wild, the next 4 cards with 4s wild, and so on up to 13 cards with Kings wild. Jokers are always wild.</p><h2>On your turn</h2><p>Draw from the deck or the discard pile, then discard one card. Arrange your hand into books (three or more of a rank) and runs (three or more in sequence in one suit).</p><h2>Going out</h2><p>Go out when every card is in a book or run, with one left to discard. Everyone else gets one more turn, then scores the cards left over. Lowest total wins.</p>`},
phase:{...simple,name:'Phase 10',line:'Race through ten phases',low:true,ns:range(2,8),n0:4,hand:'hand',
  blank:()=>({s:{},out:null,h:{},done:{}}),tidy:c=>({...simple.tidy(c),done:Object.fromEntries(c.ps.filter(p=>c.d.done[p.id]).map(p=>[p.id,true]))}),
  opts:[{k:'set',l:'Phases to play',o:()=>[['all','All ten'],['even','Even phases only'],['odd','Odd phases only'],['half','First five']]}],def:{set:'all'},std:'Even phases only is the shorter official variation.',
  note:n=>n>6?'One deck is made for 2 to 6 players. Add a second deck for this many.':'',
  setOut:(d,p)=>{simple.setOut(d,p);if(d.out===p)d.done[p]=true},
  hero:c=>({h:'Hand '+(c.i+1),p:'Deal 10 cards each. Only players who lay down their phase move on.',art:ART.phase,x:''}),
  now:g=>'Hand '+(g.rounds.length+1),rl:(g,i)=>i+1,rn:(g,i)=>'Hand '+(i+1),
  play:c=>`<h2>How did it end?</h2>${c.ps.map(p=>{const L=phs(c.g),k=Math.min(comp(c.g,p,c.i),L.length-1),ph=L[k],ok=!!c.d.done[p.id];return `<div class="row ph"><div><b>${esc(p.name)}</b><small>Phase ${ph+1}: ${PHASES[ph]}</small><div class="seg" aria-hidden="true">${L.map((_,i)=>`<i class="${i<k||(i===k&&ok)?'y'+i%4:''} ${i===k?'at':''}"></i>`).join('')}</div></div><button data-a="phdone" data-p="${p.id}" aria-pressed="${ok}">${ok?'Phase done':'Mark phase done'}</button>${outBtn(c.d,p)}${box(p.id,'s',c.d.s[p.id],'Points for '+p.name)}${cnt(p)}</div>`}).join('')}`,
  next:()=>'Save hand',keys:()=>[{k:'a',l:'1 to 9',v:5},{k:'b',l:'10 to 12',v:10},{k:'s',l:'Skip',v:15},{k:'w',l:'Wild',v:25}],kc:'k3',limit:()=>10,
  check:c=>{const r=simpleCheck(c,250,'10 cards',v=>v%5,'Nobody has gone out yet. Tap Out for that player.');if(r[0]||r[1])return r;const z=c.ps.find(p=>c.d.s[p.id]===0&&!c.d.done[p.id]);return z?[,`${z.name} has no cards left but isn't marked as finishing a phase.`]:[]},
  over:g=>active(g).some(p=>comp(g,p)>=phs(g).length),full:g=>g.opts.set==='all',
  order:(g,k)=>{const a=active(g).map(p=>({p,t:total(g,p,k),q:comp(g,p,k)}));a.sort((x,y)=>y.q-x.q||x.t-y.t);a.forEach(x=>x.r=1+a.filter(y=>y.q>x.q||y.q===x.q&&y.t<x.t).length);return a},
  gap:(g,x)=>x.q>=phs(g).length?'finished every phase':`on phase ${phs(g)[x.q]+1}`,sub:(g,p)=>'',cell:(g,r,p)=>r.done?.[p.id]?'phase ✓':'',
  rules:()=>`<h2>The phases</h2><ol>${PHASES.map(p=>`<li>${p}</li>`).join('')}</ol><h2>What cards cost you</h2><div class="vals"><span>1 to 9</span><b>5</b><span>10 to 12</span><b>10</b><span>Skip</span><b>15</b><span>Wild</span><b>25</b></div><h2>Moving on</h2><p>Lay down your phase during a hand and you move to the next one, even if you don't go out. Otherwise you try the same phase again. A set is matching numbers, a run is numbers in order in any colours.</p><h2>Winning</h2><p>The first player to finish the last phase wins. If two finish it in the same hand, the lower score wins. If those are level too, the tied players replay that phase and the first out wins.</p>`},
canasta:{name:'Canasta',line:'Meld sevens, highest score wins',low:false,ns:[2,3,4,6],n0:4,hand:'hand',fixed:true,
  teams:n=>n===4?[[2,'Two teams of two'],[0,'Everyone for themselves']]:n===6?[[2,'Two teams of three'],[3,'Three teams of two']]:[[0,'Everyone for themselves']],
  opts:[{k:'target',l:'Play to',ph:(n,t)=>canTarget(n,t)},{k:'out',l:'Going out bonus'},{k:'con',l:'Extra if concealed'}],def:{target:'',out:100,con:100},std:'Classic rules. Leave Play to empty for the usual target: 5,000 for two or four players, more for three or six.',
  fix:(o,n,t)=>{o.target=o.target||canTarget(n,t)},
  blank:()=>({u:{},out:null,con:false,h:{}}),
  u:(d,id)=>d.u[id]??={nat:0,mix:0,red:0,meld:null,hand:null},
  red:n=>n<4?n*100:n===4?800:n*200,
  score(g,r,id){const u=r.u[id];if(!u)return null;const big=(g.seats||[]).length===6,rd=big&&u.red<5?u.red*100:this.red(u.red),none=!(u.meld||u.nat||u.mix);return u.nat*500+u.mix*300+(none?-rd:rd)+(u.meld||0)-(u.hand||0)+(r.out===id?+g.opts.out+(r.con?+g.opts.con:0):0)},
  tidy:c=>({u:clone(c.d.u),out:c.d.out,con:!!(c.d.out&&c.d.con),h:clone(c.d.h||{})}),
  setOut:(d,p)=>{if(d.out===p){d.out=null;d.con=false}else{d.out=p;d.con=false;GAMES.canasta.u(d,p)}},
  setVal:(d,p,f,v)=>{GAMES.canasta.u(d,p)[f]=v},
  open:t=>t<0?15:t<1500?50:t<3000?90:120,
  hero:c=>({h:'Hand '+(c.i+1),p:`First past ${Number(c.g.opts.target).toLocaleString()}. Deal ${{2:15,3:13,6:13}[(c.g.seats||c.g.players).length]||11} cards each.`,art:ART.canasta,x:sides(c.g)}),
  now:g=>'Hand '+(g.rounds.length+1),rl:(g,i)=>i+1,rn:(g,i)=>'Hand '+(i+1),
  play(c){const st=(p,k,l,v)=>`<div class="st"><span>${l}</span><button data-a="step" data-p="${p.id}" data-k="${k}" data-d="-1" aria-label="Fewer: ${l}" ${v?'':'disabled'}>−</button><b>${v}</b><button data-a="step" data-p="${p.id}" data-k="${k}" data-d="1" aria-label="More: ${l}">+</button></div>`;
    return c.ps.map(p=>{const u=this.u(c.d,p.id),t=total(c.g,p,c.i);return `<section class="unit"><div><div><b>${esc(p.name)}</b><small class="soft">${num(t)} so far. Needs ${c.g.opts.target>=10000&&t>=7000?150:this.open(t)} to open</small></div><span class="big" id="rs_${p.id}">${num(this.score(c.g,c.d,p.id))}</span></div>${st(p,'nat','Natural canastas',u.nat)}${st(p,'mix','Mixed canastas',u.mix)}${st(p,'red','Red threes',u.red)}<div class="fld"><span>Cards melded</span>${box(p.id,'meld',u.meld,'Card points melded by '+p.name)}${cnt(p,'meld')}</div><div class="fld"><span>Cards left in hand</span>${box(p.id,'hand',u.hand,'Card points left in hand for '+p.name)}${cnt(p,'hand')}</div><div class="acts" style="margin-top:4px"><button data-a="out" data-p="${p.id}" aria-pressed="${c.d.out===p.id}">Went out</button>${c.d.out===p.id?`<button data-a="con" aria-pressed="${!!c.d.con}">Concealed</button>`:''}</div></section>`}).join('')},
  next:()=>'Save hand',keys:()=>[{k:'j',l:'Joker',v:50,w:true},{k:'2',l:'2',v:20,w:true},{k:'a',l:'Ace',v:20},{k:'k',l:'8 to King',v:10},{k:'4',l:'4 to 7',v:5},{k:'3',l:'Black 3',v:5}],kc:'k3',limit:()=>99,
  check(c){const{d,ps,g}=c,no=ps.filter(p=>{const u=this.u(d,p.id);return u.meld==null&&u.hand==null&&d.out!==p.id});
    if(no.length)return['Still need card points for '+list(no.map(p=>p.name))+'. Enter 0 if there are none.'];
    const reds=ps.reduce((t,p)=>t+d.u[p.id].red,0),mx=(g.seats||[]).length===6?6:4;if(reds>mx)return[`That makes ${reds} red threes, but there are only ${mx}.`];
    const nm=ps.find(p=>(d.u[p.id].nat||d.u[p.id].mix)&&!d.u[p.id].meld);if(nm)return[`${nm.name} has a canasta, so add the points for the cards melded too.`];
    const f=ps.find(p=>(d.u[p.id].meld||0)%5||(d.u[p.id].hand||0)%5);if(f)return[,`${f.name}'s card points should end in 0 or 5.`];
    if(!d.out)return[,'Nobody went out. That is fine if the deck ran dry.'];const o=d.u[d.out];if(!o.nat&&!o.mix)return[,`${uname(g,d.out)} needs a canasta to go out.`];return[]},
  over:g=>{const a=g.players.map(p=>total(g,p)).sort((x,y)=>y-x);return a[0]>=g.opts.target&&a[0]!==a[1]},full:()=>true,
  rules:()=>`<h2>Bonuses</h2><div class="vals"><span>Natural canasta (no wilds)</span><b>500</b><span>Mixed canasta</span><b>300</b><span>Each red three</span><b>100</b><span>All four red threes</span><b>800</b><span>Going out</span><b>100</b><span>Going out concealed</span><b>200</b></div><p style="margin-top:10px">Red threes count against you if you never melded.</p><h2>Card points</h2><div class="vals"><span>Joker</span><b>50</b><span>2 and Ace</span><b>20</b><span>8 to King</span><b>10</b><span>4 to 7, black 3</span><b>5</b></div><h2>To open</h2><div class="vals"><span>Below zero</span><b>15</b><span>0 to 1,495</span><b>50</b><span>1,500 to 2,995</span><b>90</b><span>3,000 or more</span><b>120</b></div><h2>The hand</h2><p>Meld three or more of a rank. Seven makes a canasta. 2s and Jokers are wild, and you need at least one canasta to go out (two with two players). Cards left in hand are taken off your score.</p><h2>Winning</h2><p>The highest score wins once a side passes the target. If the leaders are level, play another hand.</p>`},
five:{name:'500',line:'Bid, win tricks, reach 500',low:false,ns:range(2,6),n0:4,hand:'hand',fixed:true,
  teams:n=>n===4?[[2,'Two teams of two']]:n===6?[[2,'Two teams of three'],[3,'Three teams of two']]:[[0,n===5?'Partners change each hand':'Everyone for themselves']],
  opts:[{k:'strict',l:'To win, you must',o:()=>[['1','Reach 500 on your own bid'],['0','Reach 500 any way']]},{k:'slam',l:'All ten tricks on a small bid',o:()=>[['1','Scores 250'],['0','Scores the bid only']]},{k:'deft',l:'Defenders score per trick'}],def:{strict:'1',slam:'1',deft:10},std:'Standard Australian and New Zealand scoring, with misère at 250 and open misère at 500.',
  blank:()=>({bid:null,kind:null,won:null,t:{},partner:null}),
  score(g,r,id){if(!r.bid||!r.kind)return 0;const n=bl(r.kind);if(id===r.bid||id===r.partner){const m=made(r);let v=bidPts(r.kind);if(m&&n&&r.won===10&&v<250&&g.opts.slam==='1')v=250;return(m?1:-1)*(r.partner?v/2:v)}return n?this.tk(g,r,id)*g.opts.deft:0},
  tk:(g,r,id)=>{const D=defs(g,r);return D.length===1?10-(r.won??0):r.t[id]||0},
  tidy:c=>({bid:c.d.bid,kind:c.d.kind,won:c.d.won,partner:bl(c.d.kind)?c.d.partner:null,t:{...c.d.t}}),
  hero:c=>({h:'Hand '+(c.i+1),p:c.g.opts.strict==='1'?'Make a bid that takes you to 500.':'First to 500.',art:ART.five,x:sides(c.g)}),
  now:g=>'Hand '+(g.rounds.length+1),rl:(g,i)=>i+1,rn:(g,i)=>'Hand '+(i+1),
  play(c){const{g,d}=c,n=d.kind?bl(d.kind):0,P=(v,a,l)=>`<button data-a="${a}" data-p="${v}" aria-pressed="${d[a]===v}">${esc(l)}</button>`,five=g.players.length===5,D=d.bid?defs(g,d):[];
    const st=(k,l,v)=>`<div class="st"><span>${esc(l)}</span><button data-a="trick" data-k="${k}" data-d="-1" aria-label="Fewer tricks for ${esc(l)}" ${v?'':'disabled'}>−</button><b>${v}</b><button data-a="trick" data-k="${k}" data-d="1" aria-label="More tricks for ${esc(l)}" ${v<10?'':'disabled'}>+</button></div>`;
    return `<h2>Who won the bid?</h2><div class="pick">${c.ps.map(p=>P(p.id,'bid',p.name)).join('')}</div><h2>What was it?</h2><div class="bids">${range(6,10).flatMap(l=>SU.map(s=>{const k=bk(l,s[0]);return `<button class="${s[0]==='D'||s[0]==='H'?'r':''}" data-a="kind" data-k="${k}" aria-pressed="${d.kind===k}" aria-label="${l} ${s[1]||'no trump'}${s[1]?'s':'s'}, ${bidPts(k)}"><span>${l}${s[1]?pip(s[1]):'NT'}</span><small>${bidPts(k)}</small></button>`})).join('')}</div><div class="pick" style="margin-top:6px"><button data-a="kind" data-k="M" aria-pressed="${d.kind==='M'}">Misère, 250</button><button data-a="kind" data-k="O" aria-pressed="${d.kind==='O'}">Open misère, 500</button></div>
    ${d.bid&&d.kind?`${five&&n?`<h2>Partner</h2><div class="pick">${P('','partner','Played alone')}${c.ps.filter(p=>p.id!==d.bid).map(p=>P(p.id,'partner',p.name)).join('')}</div>`:''}<h2>Tricks won</h2>${n?st('won',uname(g,d.bid)+(d.partner?' and '+uname(g,d.partner):''),d.won??0)+(D.length===1?`<div class="st"><span>${esc(D[0].name)}</span><i></i><b>${10-(d.won??0)}</b><i></i></div>`:D.map(p=>st(p.id,p.name,d.t[p.id]||0)).join('')):`<div class="pick"><button data-a="mis" data-k="0" aria-pressed="${d.won===0}">Lost every trick</button><button data-a="mis" data-k="1" aria-pressed="${d.won>0}">Took a trick</button></div>`}
    ${d.won==null?'':`<h2>This hand scores</h2><div class="vals">${c.ps.map(p=>`<span>${esc(p.name)}</span><b>${num(this.score(g,d,p.id))}</b>`).join('')}</div>`}`:''}${c.old||d.bid||d.kind?'':'<div class="acts"><button data-a="passed">Everyone passed, deal again</button></div>'}`},
  next:()=>'Save hand',
  check(c){const{d,g}=c;if(!d.bid)return['Tap who won the bid.'];if(!d.kind)return['Tap what they bid.'];if(d.won==null)return['Say whether the misère was made.'];const D=defs(g,d);
    if(bl(d.kind)&&D.length>1){const s=d.won+D.reduce((t,p)=>t+(d.t[p.id]||0),0);if(s!==10)return[`Tricks add up to ${s}. They should make 10.`]}return[]},
  win(g){const r=g.rounds.at(-1);if(!r)return[];const T=id=>total(g,g.players.find(p=>p.id===id)),C=[r.bid,r.partner].filter(x=>x&&made(r)&&T(x)>=500);if(C.length)return C;
    const best=()=>{const m=Math.max(...g.players.map(p=>total(g,p)));return g.players.filter(p=>total(g,p)===m).map(p=>p.id)};
    return g.players.some(p=>total(g,p)<=-500)||g.opts.strict==='0'&&g.players.some(p=>total(g,p)>=500)?best():[]},
  over(g){return this.win(g).length>0},full:()=>true,
  order(g,k=g.rounds.length){const w=k===g.rounds.length&&g.done&&!g.early?this.win(g):[],a=g.players.map(p=>({p,t:total(g,p,k),w:w.includes(p.id)}));a.sort((x,y)=>y.w-x.w||y.t-x.t);a.forEach(x=>x.r=x.w?1:1+a.filter(y=>y.w||y.t>x.t).length);return a},
  cell:(g,r,p)=>p.id===r.bid?bidTxt(r.kind)+(made(r)?' ✓':' ✗'):'',tally:{l:'Bids made',m:'Most bids made',f:(r,id)=>(r.bid===id||r.partner===id)&&made(r)},
  rules:()=>`<h2>What bids are worth</h2><table class="stats"><thead><tr><th>Tricks</th>${SU.map(s=>`<th>${s[3]}</th>`).join('')}</tr></thead><tbody>${range(6,10).map(l=>`<tr><td>${l}</td>${SU.map(s=>`<td>${bidPts(bk(l,s[0]))}</td>`).join('')}</tr>`).join('')}</tbody></table><p style="margin-top:10px">Misère is worth 250 and open misère 500.</p><h2>Scoring a hand</h2><ul><li>Make your bid and you score its value. Extra tricks add nothing.</li><li>Miss it and you lose its value.</li><li>Defenders score 10 for each trick they take, except in misère.</li><li>Win all ten tricks on a bid worth less than 250 and you score 250.</li><li>With five players, a bidder and partner each win or lose half.</li></ul><h2>Trumps, high to low</h2><p>Joker, Jack of trumps, the other Jack of the same colour, then Ace, King, Queen and down.</p><h2>Winning and losing</h2><p>Reach 500 by making your own bid. Defenders can pass 500 on tricks but must still make a bid to win. Fall to −500 and you lose.</p>`},
train:{...simple,name:'Mexican Train',verb:'goes first',line:'Lowest score wins',low:true,ns:range(2,12),n0:4,hand:'round',
  opts:[{k:'set',l:'Domino set',o:()=>[9,12,15,18].map(n=>[n,'Double '+n])},{k:'to',l:'Last round',o:o=>range(0,+o.set).reverse().map(n=>[n,n?'Double '+n:'Double blank'])},{k:'blank',l:'Double blank counts as'}],def:{set:12,to:0,blank:0},std:'Many tables count the double blank as 50. Set that here if yours does.',
  note:(n,o)=>+o.set===12&&n>8?'A double 12 set suits up to 8 players. Try a double 15 or 18 set.':+o.set===9&&n>4?'A double 9 set suits up to 4 players.':'',
  hero:c=>{const n=c.g.opts.set-c.i,dr={12:{2:16,3:16,4:15,5:14,6:12,7:10,8:9},9:{2:15,3:13,4:10}}[c.g.opts.set]?.[c.ps.length];return{h:n?'Double '+n:'Double blank',p:`Round ${c.i+1} of ${c.g.opts.set-c.g.opts.to+1}. It starts in the station.${dr?` Draw ${dr} tiles each.`:''}`,art:tile(n,n,'art'),x:steps(range(c.g.opts.to,c.g.opts.set).reverse(),c.i,c.g.rounds.length)}},
  now:g=>{const n=Math.max(g.opts.set-g.rounds.length,g.opts.to);return n?`Double ${n} round`:'Double blank round'},rl:(g,i)=>g.opts.set-i,rn:(g,i)=>g.opts.set-i?'Double '+(g.opts.set-i):'Double blank',
  play:c=>`<h2>Dots left over</h2>${c.ps.map(p=>simpleRow(c,p)).join('')}`,tiles:true,
  next:c=>{const n=c.g.opts.set-c.i;return n<=c.g.opts.to?'Finish the game':`Save round, then double ${n-1||'blank'}`},
  check:c=>simpleCheck(c,2500,'a hand',null,'Nobody has gone out. That is fine if the round was blocked.'),
  over:g=>g.rounds.length>g.opts.set-g.opts.to,full:g=>+g.opts.set===12&&g.rounds.length===13,
  rules:()=>`<h2>Rounds</h2><p>The highest double starts the first round, and each round starts from the next double down. A double 12 set gives 13 rounds.</p><h2>On your turn</h2><ul><li>Play one tile on your own train, the Mexican Train, or any train with a marker on it.</li><li>If you can't play, draw one. Still stuck? Put your marker on your train, and anyone can play there.</li><li>Take the marker off once you play on your own train again.</li><li>Play a double and it must be covered before anyone plays elsewhere.</li></ul><h2>Scoring</h2><p>A round ends when someone runs out of tiles, or when nobody can play and the spare tiles are gone. Everyone adds up the dots on the tiles they still hold. Lowest total after the last round wins.</p>`},
scrabble:{name:'Scrabble',line:'Build words, highest score wins',low:false,ns:range(2,4),n0:2,hand:'turn',fixed:true,verb:'plays now',
  opts:[{k:'bingo',l:'Bonus for using all 7 tiles'}],def:{bingo:50},std:'Standard rules give 50 points for playing all seven tiles in one turn.',
  blank:()=>({words:[{t:'',m:{},w:1}],v:null,bingo:false,pass:false,end:false,left:{},out:null}),
  score(g,r,id){if(r.end){const L=x=>r.out===x?0:leftPts(r.left[x]);return r.out===id?g.players.reduce((t,p)=>t+L(p.id),0):-L(id)}return(r.p??g.dealer)===id?turnPts(g,r):null},
  tidy:c=>{const d=c.d;return d.end?{end:true,left:{...d.left},out:d.out}:{p:c.old?d.p:c.g.dealer,words:clone(d.words.filter(w=>w.t)),v:d.v,bingo:d.v==null&&d.bingo,pass:d.pass}},
  setVal:(d,p,f,v)=>{d.v=v;d.pass=false},setOut:(d,p)=>{d.out=d.out===p?null:p;delete d.left[p]},
  hero:c=>{const id=c.old?c.d.p:c.g.dealer;return c.d.end?{h:'Last count',p:'Take off the tiles still on each rack.',art:ART.scrabble,x:sides(c.g)}:{h:esc(uname(c.g,id))+"'s turn",p:`Turn ${c.g.rounds.slice(0,c.i).filter(r=>r.p===id).length+1}`,art:ART.scrabble,x:sides(c.g,id)}},
  now:g=>uname(g,g.dealer)+"'s turn",rl:(g,i)=>i+1,rn:(g,i)=>{const r=g.rounds[i];return r.end?'the last count':mainWord(r)||'turn '+(i+1)},len:g=>g.rounds.filter(r=>!r.end).length,
  play(c){const{g,d}=c;if(d.end)return `<h2>Letters left on each rack</h2><p class="soft"><small>Type the letters, or the points if you've added them up. Use ? for a blank. Whoever used all their tiles gets everyone else's points.</small></p>${g.players.map(p=>`<div class="row"><div><b>${esc(p.name)}</b><small class="soft" id="lv_${p.id}">${num(this.score(g,d,p.id))}</small></div><button data-a="out" data-p="${p.id}" aria-pressed="${d.out===p.id}">Used all</button><input id="lt_${p.id}" class="lt" data-p="${p.id}" style="grid-column:span 2;width:112px" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(d.left[p.id]||'')}" aria-label="Letters left for ${esc(p.name)}"></div>`).join('')}${c.old?'':'<div class="acts"><button data-a="lastcount">Back to turns</button></div>'}`;
    const id=c.old?d.p:g.dealer;return `<h2>Words made</h2>${d.words.map((w,i)=>`<div class="word"><div class="wline"><input id="wd_${i}" class="wd" data-i="${i}" maxlength="15" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${i?'Another word':'Type the word'}" value="${w.t}" aria-label="Word ${i+1}">${d.words.length>1?`<button data-a="rmword" data-i="${i}" aria-label="Remove word ${i+1}">×</button>`:''}</div><div class="wt" id="wt_${i}">${wordTiles(w,i)}</div><div class="mul"><span>Word</span>${[1,2,3,4,9].map(x=>`<button data-a="wmul" data-i="${i}" data-x="${x}" aria-pressed="${w.w===x}">×${x}</button>`).join('')}</div></div>`).join('')}
    <p class="soft"><small>Tap a letter for its square: double, triple, then blank tile. Only count squares covered this turn.</small></p>
    <div class="acts"><button data-a="addword">Add another word</button><button data-a="bingo" aria-pressed="${d.bingo}">Used all 7 tiles, +${g.opts.bingo}</button></div>
    <div class="fld" style="grid-template-columns:minmax(0,1fr) 92px;margin-top:16px"><span>Or just type the turn's total</span>${box(id,'v',d.v,'Total for this turn')}</div>
    <div class="turn"><b>This turn</b><span class="big" id="rs_${id}">${turnPts(g,d)}</span></div><div class="acts" style="margin-top:4px"><button data-a="pass">Pass or swap, 0 points</button>${c.old?'':'<button data-a="lastcount">Finish: count leftover tiles</button>'}</div>`},
  next:c=>c.d.end?'Finish the game':`Save, then ${esc(uname(c.g,after(c.g,c.g.dealer)))}'s turn`,
  check(c){const{d,g}=c;if(d.end){const no=g.players.filter(p=>d.out!==p.id&&!d.left[p.id]);if(no.length)return['Still need the tiles left for '+list(no.map(p=>p.name))+'.'];return d.out?[]:[,'Nobody used all their tiles. That is fine if play got stuck.']}
    if(d.pass)return[];if(d.v==null&&!d.words.some(w=>w.t))return['Type a word or a total, or tap Pass.'];
    if(d.v==null&&d.bingo&&mainWord(d).length<7)return[,'Playing all 7 tiles makes a word of 7 letters or more.'];return[]},
  over:g=>!!g.rounds.at(-1)?.end,full:()=>true,
  order(g,k=g.rounds.length){const e=g.rounds[k-1]?.end?k-1:k,a=g.players.map(p=>({p,t:total(g,p,k),q:total(g,p,e)}));a.sort((x,y)=>y.t-x.t||y.q-x.q);a.forEach(x=>x.r=1+a.filter(y=>y.t>x.t||y.t===x.t&&y.q>x.q).length);return a},
  tally:{l:'All 7s',m:'Used all 7 tiles most',f:(r,id)=>r.p===id&&r.bingo},
  sheet(g){const T=g.players.map(p=>g.rounds.map((r,i)=>[r,i]).filter(([r])=>r.p===p.id)),e=g.rounds.findIndex(r=>r.end),cell=(p,r,i)=>`<td><button data-a="edit" data-i="${i}" aria-label="Change ${esc(p.name)}, ${pts(g,r,p.id)} points"><b>${num(pts(g,r,p.id))}</b><span>${num(total(g,p,i+1))}${r.end?'':'<br>'+(mainWord(r)||(r.pass?'pass':''))}</span></button></td>`;
    return range(0,Math.max(...T.map(t=>t.length))-1).map(k=>`<tr><td>${k+1}</td>${g.players.map((p,j)=>T[j][k]?cell(p,...T[j][k]):'<td></td>').join('')}</tr>`).join('')+(e<0?'':`<tr><td>Left</td>${g.players.map(p=>cell(p,g.rounds[e],e)).join('')}</tr>`)},
  rules:()=>`<h2>What letters are worth</h2><div class="vals"><span>A E I O U L N S T R</span><b>1</b><span>D G</span><b>2</b><span>B C M P</span><b>3</b><span>F H V W Y</span><b>4</b><span>K</span><b>5</b><span>J X</span><b>8</b><span>Q Z</span><b>10</b><span>Blank</span><b>0</b></div><h2>Scoring a turn</h2><ul><li>Add up the letters in every new word you make, including words formed crossways.</li><li>Letter squares count first, then word squares multiply the whole word.</li><li>A square only counts on the turn a tile is placed on it.</li><li>Two double word squares make ×4. Two triple word squares make ×9.</li><li>Play all seven tiles in one turn for 50 extra.</li></ul><h2>Finishing</h2><p>The game ends when the bag is empty and someone uses their last tile, or when nobody can play. Everyone loses the value of the tiles they still hold. A player who used all theirs gains the total of everyone else's.</p><h2>Winning</h2><p>The highest score wins. If it's level, the higher score before the last count wins.</p>`}
};
