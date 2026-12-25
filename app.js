/* Game Night, VERSION='1.0.7' */
/* ---------- state and saving ---------- */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const newSetup=k=>{const D=GAMES[k];return{names:Array(D.n0).fill(''),dealer:0,teams:D.teams?D.teams(D.n0)[0][0]:0,opts:{...D.def}}};
let S={people:null,games:{},page:'home',view:'play',cur:{},setup:{},edit:null,ed:null};
let drawer=false,drawn=false,calc=null,force=false,toastT=0,ask=null,undoFn=null,saveOk=true;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saveOk=true}catch(e){saveOk=false}};
const touch=g=>{g.upd=Math.max(Date.now(),(g.upd||0)+1);store()};
/* scores from the original Five Crowns app move across the first time this opens */
function fromOld(o){const out={};for(const g of Object.values(o?.games||{})){if(g.del||!g.players)continue;const{from,to,joker,wild,bonus,edit,...r}=g;out[g.id]=g.game?g:{...r,game:'crowns',opts:{from,to,joker,wild,bonus}}}return out}
const remember=ns=>{const l=ns.filter(n=>!/^player \d+$/i.test(n)).map(n=>n.toLowerCase());S.people=[...ns.filter(n=>l.includes(n.toLowerCase())),...(S.people||[]).filter(n=>!l.includes(n.toLowerCase()))].slice(0,40)};
const D=()=>GAMES[S.page],G=()=>S.games[S.cur[S.page]],setup=()=>S.setup[S.page]??=newSetup(S.page);
const all=k=>Object.values(S.games).filter(g=>!g.del&&GAMES[g.game]&&(!k||g.game===k)).sort((a,b)=>b.at-a.at);
const order=(g,k=g.rounds.length)=>{const d=GAMES[g.game];if(d.order)return d.order(g,k);const s=d.low?1:-1,a=active(g).map(p=>({p,t:total(g,p,k)})).sort((x,y)=>s*(x.t-y.t));a.forEach(x=>x.r=1+a.filter(y=>s*(y.t-x.t)<0).length);return a};
const winners=g=>order(g).filter(x=>x.r===1).map(x=>x.p.name);
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const place=(g,p)=>{const x=order(g).find(x=>x.p.id===p.id);return num(total(g,p))+' total'+(x&&g.rounds.length?', '+ord(x.r):'')};
const seats=g=>g.seats?g.seats:active(g).map(p=>({id:p.id,name:p.name}));
const after=(g,id)=>{const a=g.seats||g.players,n=a.length,i=a.findIndex(p=>p.id===id);for(let k=1;k<=n;k++){const p=a[(i+k)%n];if(!p.left)return p.id}return id};
const seatName=(g,id)=>(g.seats||g.players).find(p=>p.id===id)?.name||'';
const date=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const ctx=()=>{const g=G();if(!g)return null;const e=S.edit!=null&&g.rounds[S.edit];if(e)return{g,d:S.ed,i:S.edit,old:true,ps:g.players.filter(p=>pts(g,e,p.id)!=null)};return{g,d:g.draft,i:g.rounds.length,old:false,ps:active(g)}};

/* ---------- views ---------- */
function homeView(){
  const n=all().length,k=S.people?.length||0,opt=(t,d,a,l,off,bad)=>`<div class="opt"><div><b>${t}</b><small class="soft">${d}</small></div><button data-a="${a}" class="${bad?'bad':''}" ${off?'disabled':''}>${l}</button></div>`;
  return `<header class="top"><div><h1>Game night</h1><p class="soft">What are you playing?</p></div>${syncBtn()}</header>${Object.entries(GAMES).map(([k,d])=>{const g=all(k).find(g=>!g.done);return `<button class="box" data-g="${k}" data-a="enter" data-k="${k}"><span><span><span class="big">${d.name}</span><small>${g?`${d.now(g)}. ${g.rounds.length?`${esc(list(winners(g)))} ${winners(g).length>1?'lead':'leads'}`:'Ready to start'}`:d.line}</small></span>${ART[k]}</span></button>`}).join('')}
  <div class="in" style="padding-top:6px">${saveOk?'':'<p class="bad" style="margin-top:14px">This browser is blocking saves, so scores last only while the app is open.</p>'}<details class="drawer" id="drawer" ${drawer?'open':''}><summary>Settings and saved games<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></summary>
  ${opt('Back up',n?`Save ${n===1?'1 game':n+' games'} to a file, for a new phone or before deleting the app`:'Nothing to back up yet','backup','Back up',!n)}${opt('Restore','Bring games back from a backup file','restore','Restore')}
  ${opt('Recent players',k?`${k===1?'1 name':k+' names'} offered when you set up a game`:'No names saved','clearpeople','Clear',!k,1)}${opt('Saved games',n?`${n===1?'1 game':n+' games'}, plus player records`:'No games saved','cleargames','Clear all',!n,1)}
  <p class="soft" style="border-top:1px solid var(--line);padding-top:14px;margin:0"><small>Version ${VERSION}. Everything is saved on this phone only. Unofficial score keeper, not connected with any game's publisher.</small></p></details></div>`;
}
const teamLine=s=>{if(!s.teams)return'';const n=s.names.map((x,i)=>x.trim()||'Player '+(i+1));return range(0,s.teams-1).map(t=>n.filter((_,i)=>i%s.teams===t).join(' & ')).join('  v  ')};
function setupView(){
  const d=D(),s=setup(),n=s.names.length,open=all(S.page).filter(g=>!g.done),tm=d.teams?.(n)||[[0]];
  const people=(S.people||[]).filter(x=>!s.names.some(y=>y.trim().toLowerCase()===x.toLowerCase())).slice(0,14);
  const i=d.ns.indexOf(n),note=d.note?.(n,s.opts);
  return `<header class="hero setup"><div class="in"><div><h1>${d.name}</h1><p>${d.line}</p></div>${ART[S.page]}</div></header><div class="in">
  ${open.length?`<h2>Pick up where you left off</h2>${open.slice(0,3).map(gameRow).join('')}`:''}<h2>New game</h2>
  <div class="count"><button data-a="less" aria-label="Fewer players" ${i>0?'':'disabled'}>−</button><span class="big">${n}</span><button data-a="more" aria-label="More players" ${i<d.ns.length-1?'':'disabled'}>+</button><span>${n===1?'player':'players'}</span></div>
  ${tm.length>1?`<label style="display:block;margin-bottom:14px"><small><b>Sides</b></small><select id="s_teams">${tm.map(([v,l])=>`<option value="${v}" ${v===s.teams?'selected':''}>${l}</option>`).join('')}</select></label>`:''}
  <p class="soft"><small>List everyone in seating order, going left around the table.${s.teams?' Partners sit apart, so they land on the same side.':''}</small></p>
  ${s.names.map((x,i)=>`<div class="set"><b>${i+1}</b><input id="nm${i}" data-i="${i}" class="nm" value="${esc(x)}" placeholder="Player ${i+1}" maxlength="18" autocomplete="off" aria-label="Name of player ${i+1}"><button data-a="deal0" data-i="${i}" aria-pressed="${s.dealer===i}">${d.verb?'Goes first':'Deals first'}</button><button data-a="up" data-i="${i}" aria-label="Move up" ${i?'':'disabled'}>↑</button><button data-a="rm" data-i="${i}" aria-label="Remove player ${i+1}" ${d.ns.includes(n-1)?'':'disabled'}>×</button></div>`).join('')}
  ${s.teams?`<p style="margin-top:12px"><b id="tm">${esc(teamLine(s))}</b></p>`:''}${note?`<p class="soft"><small>${note}</small></p>`:''}
  <div class="acts"><button data-a="shuffle">Shuffle seats</button><button data-a="rdeal">${d.verb?'Random starter':'Random dealer'}</button></div>
  ${people.length?`<p style="margin:18px 0 0"><b>Played before</b></p><div class="acts" style="margin-top:8px">${people.map(x=>`<button data-a="addname" data-n="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}
  <details id="opts" style="margin:14px 0" ${S.showOpts?'open':''}><summary>Rounds and house rules</summary><div class="two">${d.opts.map(o=>`<label>${o.l}${o.o?`<select id="s_${o.k}" class="so" data-k="${o.k}">${o.o(s.opts).map(([v,l])=>`<option value="${v}" ${String(v)===String(s.opts[o.k])?'selected':''}>${l}</option>`).join('')}</select>`:`<input id="s_${o.k}" class="so" data-k="${o.k}" inputmode="numeric" value="${s.opts[o.k]}" placeholder="${o.ph?o.ph(n,s.teams):''}">`}</label>`).join('')}</div><p class="soft" style="margin-top:10px"><small>${d.std}</small></p></details>
  <p id="smsg" class="msg bad" role="alert"></p><button class="go" data-a="start">Start the game</button></div>`;
}
function playView(){
  const c=ctx(),d=D();if(!c)return setupView();const{g,old}=c;if(g.done&&!old)return overView(g);
  const h=d.hero(c),deal=old?g.rounds[S.edit].d:g.dealer;
  return `<header class="hero ${h.cls||''}"><div class="in"><div><h1>${h.h}</h1><p>${old?'Changing a saved '+d.hand+'. ':''}${h.p}</p><button data-a="dealer" ${c.d.end?'hidden':''}>${esc(seatName(g,deal))} ${d.verb||'deals'}</button></div>${h.art}${h.x}</div></header>
  <div class="in">${d.play(c).replace('<h2>','<h2 style="margin-top:20px">')}<p id="msg" class="msg" role="status"></p><button class="go" id="save" data-a="save">${old?'Save changes':d.next(c)}</button>
  <div class="acts">${old?'<button data-a="cancel">Cancel changes</button>':`${g.rounds.length?`<button data-a="reopen">Back to last ${d.hand}</button>`:''}<button data-a="people">Players</button><button data-a="pause">New or end game</button>`}</div></div>`;
}
const gapTxt=(g,x,a)=>{const d=GAMES[g.game];if(d.gap)return d.gap(g,x);if(!g.rounds.length||a.length<2)return'';return x.r===1?(g.done?'':'in front'):Math.abs(x.t-a[0].t)+' behind'};
const standings=g=>order(g).map((x,i,a)=>`<div class="stand"><span class="soft">${x.r}</span><span><b>${esc(x.p.name)}</b> <small class="soft">${gapTxt(g,x,a)}</small></span><span class="big">${num(x.t)}</span></div>`).join('');
function awards(g){
  const d=GAMES[g.game],v=g.rounds.flatMap((r,i)=>g.players.map(p=>({p:p.id,v:pts(g,r,p.id),i})).filter(x=>x.v!=null)),o=[];if(!v.length)return'';
  const T=d.tally||{l:'Went out',f:(r,id)=>r.out===id},n=g.players.map(p=>[p.name,g.rounds.filter(r=>T.f(r,p.id)).length]).sort((a,b)=>b[1]-a[1]);
  if(n[0][1])o.push([T.m||'Went out most',`${esc(list(n.filter(x=>x[1]===n[0][1]).map(x=>x[0])))}, ${n[0][1]}×`]);
  const w=v.reduce((a,b)=>b.v>a.v?b:a);if(w.v>0)o.push([d.low?'Roughest '+d.hand:'Best '+d.hand,`${esc(uname(g,w.p))}, ${w.v} on ${d.rn(g,w.i)}`]);
  const r=order(g);if(r.length>1&&!d.gap&&r[1].r!==1)o.push(['Winning margin',Math.abs(r[1].t-r[0].t)+' points']);
  let lead=null,ch=0;for(let k=1;k<=g.rounds.length;k++){const t=order(g,k);if(t[1]?.r===1)continue;if(lead&&lead!==t[0].p.id)ch++;lead=t[0].p.id}
  if(r.length>1)o.push(['Lead changes',ch]);
  return `<h2>How it went</h2><div class="vals">${o.map(([a,b])=>`<span>${a}</span><b>${b}</b>`).join('')}</div>`;
}
function overView(g){
  const w=winners(g),h=D().hand,n=D().len?.(g)??g.rounds.length;
  return `<header class="hero setup"><div class="in"><div><h1>${esc(list(w))} ${w.length>1?'tie':'win'+(g.seats&&g.teams?'':'s')}</h1><p>${num(order(g)[0].t)} points over ${n} ${n===1?h:h+'s'}${g.early?', ended early':''}. ${date(g.at)}.</p></div>${ART[g.game]}</div></header>
  <div class="in"><h2>Final standings</h2>${standings(g)}<div class="acts" style="margin-top:18px"><button class="go" data-a="rematch">Play again, same players</button><button data-a="fresh">New players</button><button data-a="copy">Copy results</button><button data-a="reopen">Reopen game</button></div>${awards(g)}</div>`;
}
const bar=t=>`<header class="bar"><div class="in"><small>${D().name}</small><h1>${t}</h1></div></header>`;
function scoresView(){
  const g=G(),d=D();if(!g)return bar('No game on the table')+`<div class="in"><p style="margin-top:22px">Start one and the full scoresheet appears here.</p><button class="go" data-a="view" data-v="play">Set up a game</button></div>`;
  const ps=g.players,b=ps.some(p=>p.base);
  return bar(g.done?'Final scores':'Standings')+`<div class="in" style="padding-top:8px">${standings(g)}<h2>Scoresheet</h2>${g.rounds.length?`<p class="soft"><small>Points for the ${d.hand}, running total beneath.${d.tally?'':' An underline means they went out.'} Tap a ${d.hand} to change it.</small></p>
  <div class="scroll" tabindex="0" aria-label="Scoresheet"><table class="sheet"><thead><tr><th>${{hand:'Hand',turn:'Turn'}[d.hand]||'Round'}</th>${ps.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>
  ${b?`<tr><td>Start</td>${ps.map(p=>`<td>${num(p.base)}</td>`).join('')}</tr>`:''}${d.sheet?d.sheet(g):g.rounds.map((r,i)=>`<tr><td><button data-a="edit" data-i="${i}" aria-label="Change ${d.rn(g,i)}">${d.rl(g,i)}</button></td>${ps.map(p=>{const v=pts(g,r,p.id),x=d.cell?.(g,r,p);return v==null?'<td>–</td>':`<td class="${r.out===p.id?'out':''}"><b>${num(v)}</b><span>${num(total(g,p,i+1))}${x?'<br>'+x:''}</span></td>`}).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><td>Total</td>${ps.map(p=>`<td>${num(total(g,p))}</td>`).join('')}</tr></tfoot></table></div><div class="acts"><button data-a="copy">Copy scores</button></div>`:`<p>Each ${d.hand} appears here once you save it.</p>`}</div>`;
}
const gameRow=g=>{const w=winners(g);return `<div class="game"><b>${g.done?`${esc(list(w))} ${w.length>1?'tied':'won'} with ${num(order(g)[0].t)}`:`In progress, ${GAMES[g.game].now(g)}`}</b><br><small class="soft">${date(g.at)}. ${order(g).map(x=>`${esc(x.p.name)} ${num(x.t)}`).join(', ')}</small><div class="acts"><button data-a="open" data-g="${g.id}">${g.done?'View':'Resume'}</button><button class="bad" data-a="del" data-g="${g.id}">Delete</button></div></div>`};
function gamesView(){
  const d=D(),gs=all(S.page),m=new Map(),T=d.tally||{l:'Outs',f:(r,id)=>r.out===id};
  for(const g of gs.filter(g=>g.done&&active(g).length>1&&g.rounds.length)){const full=d.full(g)&&!g.early;
    for(const{p,t,r}of order(g))for(const nm of p.m?.map(id=>seatName(g,id))||[p.name]){const k=nm.toLowerCase(),x=m.get(k)||{n:nm,g:0,w:0,f:[],o:0};x.g++;if(r===1)x.w++;if(full&&!p.base)x.f.push(t);x.o+=g.rounds.filter(q=>T.f(q,p.id)).length;m.set(k,x)}}
  const st=[...m.values()].sort((a,b)=>b.w-a.w||b.w/b.g-a.w/a.g);
  return bar('History')+`<div class="in">${st.length?`<h2>Player records</h2><table class="stats"><thead><tr><th>Name</th><th>Played</th><th>Won</th><th>Average</th><th>Best</th><th>${T.l}</th></tr></thead><tbody>${st.map(x=>`<tr><td><b>${esc(x.n)}</b></td><td>${x.g}</td><td>${x.w}</td><td>${x.f.length?num(Math.round(x.f.reduce((a,b)=>a+b,0)/x.f.length)):'–'}</td><td>${x.f.length?num(Math[d.low?'min':'max'](...x.f)):'–'}</td><td>${x.o}</td></tr>`).join('')}</tbody></table><p class="soft" style="margin-top:8px"><small>Average and best count full-length games only. Players are matched by name.</small></p>`:''}
  <h2>All games</h2>${gs.length?gs.map(gameRow).join(''):'<p>Finished and paused games are kept here, with wins and averages for each player.</p>'}<div class="acts"><button data-a="fresh">New game</button></div></div>`;
}
const rulesView=()=>bar('Rules at a glance')+`<div class="in">${D().rules(G())}</div>`;
function render(top){
  const m=$('main'),y=m.scrollTop,home=S.page==='home';force=false;
  if(home)delete document.body.dataset.g;else document.body.dataset.g=S.page;
  drawn=home&&drawer;m.innerHTML=home?homeView():{play:playView,scores:scoresView,games:gamesView,rules:rulesView}[S.view]();m.scrollTop=top?0:y;
  $('nav').hidden=home;for(const b of $('nav').children)b.dataset.v===S.view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
}
const go=v=>{$('toast').hidden=true;S.view=v;store();render(true)};

/* ---------- dialogs ---------- */
const dlg=$('dlg'),show=h=>{dlg.innerHTML=h;if(!dlg.open)dlg.showModal()},shut=()=>{if(dlg.open)dlg.close()};
const confirmBox=(q,yes,fn)=>{ask=fn;show(`<p style="font-size:18px">${q}</p><div class="acts"><button data-a="yes">${yes}</button><button data-a="shut">Cancel</button></div>`)};
const toast=(t,fn)=>{undoFn=fn;const e=$('toast');e.innerHTML=`<span>${t}</span>${fn?'<button data-a="undo">Undo</button>':''}`;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,6000)};
const calcSum=()=>{const c=ctx();return D().tiles?calc.c.reduce((t,[a,b])=>t+(a||b?a+b:+c.g.opts.blank),0):calc.c.reduce((t,k)=>t+(D().keys(c).find(x=>x.k===k)?.v||0),0)};
const H=()=>calc.p+'_'+calc.f;
function calcBox(m=''){
  const c=ctx(),d=D(),sum=calcSum(),cs=calc.c,who=esc(uname(c.g,calc.p)),foot=`<button class="go" data-a="use">Use ${sum}</button><div class="acts"><button data-a="back" ${cs.length||calc.half!=null?'':'disabled'}>Remove last</button><button data-a="clear" ${cs.length?'':'disabled'}>Clear</button><button data-a="shut">Cancel</button></div>`;
  if(d.tiles){const n=+c.g.opts.set;
    return show(`<h2 style="margin-top:0">${who}'s tiles</h2><div class="now2"><span class="big tally">${sum}</span>${tile(calc.half,null)}</div><p class="soft" style="margin:6px 0 0;min-height:24px" role="status">${m||(calc.half==null?'Tap the number on each end of a tile':`Now the other end of the ${calc.half||'blank'}`)}</p>
    <div class="keys dom">${range(0,n).map(k=>`<button id="k${k}" data-a="half" data-c="${k}" aria-label="${k||'Blank'}" aria-pressed="${calc.half===k}">${k}</button>`).join('')}</div>
    <div class="tiles">${cs.map(([a,b],i)=>`<button data-a="untile" data-i="${i}" aria-label="Remove ${a} ${b}">${tile(a,b)}</button>`).join('')}</div>${cs.length?`<p class="soft"><small>${cs.length} ${cs.length===1?'tile':'tiles'}. Tap one to remove it.</small></p>`:''}${foot}`)}
  const lim=d.limit(c),full=cs.length>=lim,t=calc.f==='meld'?'cards melded':'leftover cards';
  show(`<h2 style="margin-top:0">${who}'s ${t}</h2><div class="big tally">${sum}</div><div class="keys ${d.kc||''}">${d.keys(c).map(k=>{const n=cs.filter(x=>x===k.k).length;return `<button id="k${k.k}" class="${k.w?'w':''}" data-a="key" data-c="${k.k}" ${full?'disabled':''}>${k.l}${n?` ×${n}`:''}<span>${k.v} each</span></button>`}).join('')}</div>
  <p class="soft"><small>${full?`That is all ${lim} cards.`:!cs.length?(calc.f==='meld'?'Tap once per card on the table, canastas included.':'Tap once per card.'):lim>50?`${cs.length} ${cs.length===1?'card':'cards'}`:`${cs.length} of ${lim} cards`}</small></p>${foot}`);
}
function peopleBox(m=''){
  const g=G(),d=D(),a=g.seats||g.players,t=active(g).map(p=>total(g,p));
  show(`<h2 style="margin-top:0">Players</h2>${a.map(p=>`<div style="display:flex;gap:8px;margin-bottom:8px"><input id="pn_${p.id}" class="pn" data-p="${p.id}" maxlength="18" value="${esc(p.name)}" aria-label="Rename ${esc(p.name)}">${d.fixed?'':`<button data-a="leave" data-p="${p.id}" style="flex:none">${p.left?'Bring back':'Leaves'}</button>`}</div>`).join('')}
  ${d.fixed?'<p class="soft"><small>Scoring depends on the number of players, so start a new game if someone joins or leaves.</small></p>':`<h2>Add a latecomer</h2><div class="two"><label>Name<input id="an" maxlength="18" autocomplete="off"></label><label>Starting points<input id="ap" inputmode="numeric" value="${Math.max(0,...t)}"></label></div><p class="soft" style="margin-top:8px"><small>Starts level with the highest score unless you change it${S.page==='phase'?', on the earliest phase anyone is on':''}.</small></p>`}<p class="bad" role="alert">${m}</p><div class="acts">${d.fixed?'':'<button data-a="addp">Add player</button>'}<button data-a="shut">Done</button></div>`);
}

/* ---------- actions ---------- */
function makeGame(names,teams,opts,dealer){
  const d=D(),o={...opts};d.fix?.(o,names.length,teams);for(const x of d.opts)if(!x.o)o[x.k]=+o[x.k]||0;
  const base=names.map((n,i)=>({id:'p'+i+uid(),name:n}));let players,seat=null;
  if(teams){seat=base.map((p,i)=>({...p,u:'t'+i%teams}));players=range(0,teams-1).map(t=>{const m=seat.filter(s=>s.u==='t'+t);return{id:'t'+t,name:m.map(x=>x.name).join(' & '),m:m.map(x=>x.id),base:0,left:false}})}
  else players=base.map(p=>({...p,base:0,left:false}));
  if(d.fixed&&!seat)seat=players.map(p=>({id:p.id,name:p.name,u:p.id}));
  const g={id:uid(),game:S.page,at:Date.now(),upd:0,done:false,early:false,opts:o,teams,players,seats:seat,dealer:base[dealer].id,rounds:[],draft:d.blank()};
  remember(names);S.games[g.id]=g;S.cur[S.page]=g.id;S.edit=S.ed=null;touch(g);go('play');
}
function reopen(){const g=G();if(g.done&&g.early){g.done=g.early=false;touch(g);return go('play')}const r=g.rounds.pop();if(!r)return;const{d,...x}=r;g.draft={...D().blank(),...x};g.dealer=d;g.done=g.early=false;S.edit=S.ed=null;touch(g);go('play')}
function save(){
  const c=ctx(),{g,old}=c,d=D(),say=t=>{const m=$('msg');m.textContent=t;m.scrollIntoView({block:'nearest'})};
  const[err,warn]=d.check(c);if(err)return say(err);
  if(warn&&!force){say(warn+' Or save it as it is.');force=true;$('save').textContent='Save anyway';return}
  const r={...d.tidy(c),d:old?g.rounds[S.edit].d:g.dealer};
  if(old){g.rounds[S.edit]=r;S.edit=S.ed=null;if(!g.early)g.done=d.over(g);touch(g);go(g.done?'play':'scores');return toast('Changed, and the totals are updated')}
  g.rounds.push(r);g.draft=d.blank();g.dealer=after(g,g.dealer);g.done=d.over(g);touch(g);go('play');
  const l=winners(g);if(!g.done)toast(`Saved. ${esc(list(l))} ${l.length>1||g.teams?'lead':'leads'} on ${num(order(g)[0].t)}`,reopen);
}
async function copy(){
  const g=G(),d=D(),t=`${d.name}, ${date(g.at)}\n`+order(g).map(x=>`${x.r}. ${x.p.name}: ${x.t}${d.gap?` (${d.gap(g,x)})`:''}`).join('\n')+'\n\n'+g.rounds.map((r,i)=>`${d.rn(g,i)}: `+g.players.filter(p=>pts(g,r,p.id)!=null).map(p=>`${p.name} ${pts(g,r,p.id)}`).join(', ')).join('\n');
  try{await navigator.clipboard.writeText(t);toast('Copied, ready to paste')}catch(e){show(`<h2 style="margin-top:0">Copy these scores</h2><textarea readonly rows="12" style="width:100%;font-size:16px;color:inherit;background:transparent" aria-label="Scores">${esc(t)}</textarea><div class="acts"><button data-a="shut">Done</button></div>`)}
}
async function backup(){
  const n=new Date(),f=new File([JSON.stringify({app:KEY,version:VERSION,games:Object.fromEntries(all().map(g=>[g.id,g]))})],`game-night-backup-${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}.json`,{type:'application/json'});
  try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);toast('Backup saved');
}
$('file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const o=JSON.parse(await f.text());if(!o.games)throw 0;let n=0;for(const[id,g]of Object.entries(fromOld(o)))if(GAMES[g.game]&&Array.isArray(g.rounds)&&Array.isArray(g.players)&&g.opts&&g.draft&&!(S.games[id]?.upd>=g.upd&&!S.games[id].del)){S.games[id]=g;n++;remember((g.seats||g.players).map(p=>p.name))}
    store();render();toast(n?`Restored ${n} ${n===1?'game':'games'}`:'Everything in that backup is already here')}catch(x){toast("That file isn't a Game Night backup")}});
const keep=()=>{const c=ctx();c.old?store():touch(c.g)};
const fresh=()=>{delete S.cur[S.page];S.edit=S.ed=null;go('play')};
const fixTeams=()=>{const s=setup(),t=D().teams?.(s.names.length);if(t&&!t.some(x=>x[0]===s.teams))s.teams=t[0][0];if(!t)s.teams=0;s.dealer=Math.min(s.dealer,s.names.length-1);store();render()};
const resize=k=>{const s=setup(),ns=D().ns,n=ns[ns.indexOf(s.names.length)+k];if(!n)return;while(s.names.length>n)s.names.pop();while(s.names.length<n)s.names.push('');fixTeams()};
const A={
  cleargames:()=>{const n=all().length;confirmBox(`Clear ${n===1?'the 1 saved game':`all ${n} saved games`}? This covers every game type, unfinished games and all player records. Recent player names stay.`,'Clear all games',()=>{const o=S.games,c=S.cur;S.games={};S.cur={};store();render();toast('All saved games cleared',()=>{S.games=o;S.cur=c;store();render()})})},
  clearpeople:()=>confirmBox('Clear the recent player names? Your saved games and records stay.','Clear players',()=>{const o=S.people,u=S.setup;S.people=[];S.setup=clone(u);for(const k in S.setup)S.setup[k].names=S.setup[k].names.map(()=>'');store();render();toast('Recent players cleared',()=>{S.people=o;S.setup=u;store();render()})}),
  sync:()=>tapSync(),
  tilem:t=>{const{d}=ctx(),w=d.words[t.i];w.m[t.j]=((w.m[t.j]||0)+1)%4;d.v=null;d.pass=false;keep();render()},
  wmul:t=>{const{d}=ctx();d.words[t.i].w=+t.x;d.v=null;d.pass=false;keep();render()},
  addword:()=>{const{d}=ctx();d.words.push({t:'',m:{},w:1});keep();render();$('wd_'+(d.words.length-1)).focus()},rmword:t=>{ctx().d.words.splice(+t.i,1);keep();render()},
  bingo:()=>{const{d}=ctx();d.bingo=!d.bingo;d.v=null;d.pass=false;keep();render()},
  pass:()=>{const{d}=ctx();d.pass=true;d.v=null;d.words=GAMES.scrabble.blank().words;d.bingo=false;save()},
  lastcount:()=>{const{d}=ctx();d.end=!d.end;keep();render(true)},
  home:()=>{S.edit=S.ed=null;drawer=false;S.page='home';go('play')},
  enter:t=>{S.page=t.k;const g=G();if(!g||g.done||g.del){const o=all(t.k).find(g=>!g.done);o?S.cur[t.k]=o.id:delete S.cur[t.k]}go('play')},
  view:t=>{S.edit=S.ed=null;go(t.v)},less:()=>resize(-1),more:()=>resize(1),
  rm:t=>{const s=setup(),i=+t.i;s.names.splice(i,1);if(s.dealer>i)s.dealer--;fixTeams()},
  up:t=>{const s=setup(),i=+t.i;[s.names[i-1],s.names[i]]=[s.names[i],s.names[i-1]];s.dealer=s.dealer===i?i-1:s.dealer===i-1?i:s.dealer;store();render()},
  deal0:t=>{setup().dealer=+t.i;store();render()},rdeal:()=>{const s=setup();s.dealer=Math.floor(Math.random()*s.names.length);store();render()},
  shuffle:()=>{const n=setup().names;for(let i=n.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[n[i],n[j]]=[n[j],n[i]]}store();render()},
  addname:t=>{const n=setup().names,i=n.findIndex(x=>!x.trim());if(i>=0){n[i]=t.n;store();render()}else if(D().ns.includes(n.length+1)){n.push(t.n);fixTeams()}},
  start:()=>{const s=setup(),ns=s.names.map((n,i)=>n.trim()||'Player '+(i+1)),k=ns.map(n=>n.toLowerCase()),dup=ns.find((n,i)=>k.indexOf(n.toLowerCase())!==i);
    if(dup){$('smsg').textContent=`Two players are called ${dup}. Add an initial to tell them apart.`;return}makeGame(ns,s.teams,s.opts,s.dealer);wake()},
  rematch:()=>{const g=G(),a=seats(g);makeGame(a.map(p=>p.name),g.teams||0,g.opts,Math.max(0,a.findIndex(p=>p.id===g.dealer)))},
  fresh:()=>{shut();fresh()},
  out:t=>{D().setOut(ctx().d,t.p);keep();render()},con:()=>{const{d}=ctx();d.con=!d.con;keep();render()},
  phdone:t=>{const{d}=ctx();if(d.done[t.p]){delete d.done[t.p];if(d.out===t.p)D().setOut(d,t.p)}else d.done[t.p]=true;keep();render()},
  step:t=>{const u=GAMES.canasta.u(ctx().d,t.p);u[t.k]=Math.min(t.k==='red'?6:12,Math.max(0,u[t.k]+ +t.d));keep();render()},
  bid:t=>{const{d}=ctx();d.bid=t.p;if(d.partner===t.p)d.partner=null;keep();render()},partner:t=>{ctx().d.partner=t.p||null;keep();render()},
  kind:t=>{const{d}=ctx();if(bl(t.k))d.won=bl(t.k);else if(!d.kind||bl(d.kind)||d.won==null)d.won=null;d.kind=t.k;keep();render()},
  mis:t=>{ctx().d.won=+t.k;keep();render()},
  trick:t=>{const{d}=ctx(),f=v=>Math.min(10,Math.max(0,v+ +t.d));if(t.k==='won')d.won=f(d.won??0);else d.t[t.k]=f(d.t[t.k]||0);keep();render()},
  passed:()=>{const g=G(),was=g.dealer;g.dealer=after(g,was);touch(g);render();toast(`${esc(seatName(g,g.dealer))} deals next`,()=>{g.dealer=was;touch(g);render()})},
  calc:t=>{const d=ctx().d;calc={p:t.p,f:t.f,c:[],half:null};calc.c=clone(d.h?.[H()]||[]);calcBox()},
  key:t=>{calc.c.push(t.c);calcBox();$('k'+t.c).focus()},
  half:t=>{const n=+t.c,c=ctx(),e=c.g.opts.set-c.i;if(calc.half==null){calc.half=n;return calcBox()}
    const a=Math.max(calc.half,n),b=Math.min(calc.half,n),same=x=>x.some(([p,q])=>p===a&&q===b);calc.half=null;
    if(a===b&&a===e)return calcBox(`Double ${a||'blank'} is in the station this round.`);if(same(calc.c))return calcBox(`${a} and ${b} is already counted.`);
    const o=Object.entries(c.d.h||{}).find(([k,x])=>k!==H()&&same(x));if(o)return calcBox(`${esc(uname(c.g,o[0].split('_')[0]))} already has ${a} and ${b}.`);calc.c.push([a,b]);calcBox()},
  untile:t=>{calc.c.splice(+t.i,1);calcBox()},back:()=>{if(calc.half!=null)calc.half=null;else calc.c.pop();calcBox()},clear:()=>{calc.c=[];calc.half=null;calcBox()},
  use:()=>{const c=ctx(),v=calcSum();if(D().tiles&&calc.half!=null)return calcBox('Finish that tile first, or tap Remove last.');D().setVal(c.d,calc.p,calc.f,v);(c.d.h??={})[H()]=calc.c;keep();shut();render()},
  save,cancel:()=>{S.edit=S.ed=null;go('scores')},reopen,copy,backup,restore:()=>$('file').click(),
  edit:t=>{S.edit=+t.i;const{d,...x}=clone(G().rounds[S.edit]);S.ed={...D().blank(),...x};go('play')},
  dealer:()=>{const{g,old}=ctx();if(old)return;const w=D().verb||'deals';show(`<h2 style="margin-top:0">Who ${w} this ${D().hand}?</h2><div class="acts">${seats(g).map(p=>`<button data-a="setdeal" data-p="${p.id}" aria-pressed="${p.id===g.dealer}">${esc(p.name)}</button>`).join('')}</div><div class="acts"><button data-a="shut">Cancel</button></div>`)},
  setdeal:t=>{const g=G();g.dealer=t.p;touch(g);shut();render()},people:()=>peopleBox(),
  leave:t=>{const g=G(),p=g.players.find(p=>p.id===t.p);if(!p.left&&active(g).length<2)return peopleBox('The game needs at least one player.');p.left=!p.left;delete g.draft.s[p.id];if(g.draft.out===p.id)g.draft.out=null;if(g.draft.done)delete g.draft.done[p.id];if(p.left&&g.dealer===p.id)g.dealer=after(g,p.id);touch(g);render();peopleBox()},
  addp:()=>{const g=G(),n=$('an').value.trim(),b=Math.max(0,parseInt($('ap').value)||0);if(!n)return peopleBox('Type a name first.');if(g.players.some(p=>p.name.toLowerCase()===n.toLowerCase()))return peopleBox('That name is already in the game.');if(g.players.length>=12)return peopleBox('12 players is the limit.');const p={id:'p'+uid(),name:n,base:b,left:false};if(g.game==='phase')p.ph=Math.min(...active(g).map(q=>comp(g,q)));g.players.push(p);remember([n]);touch(g);render();peopleBox()},
  pause:()=>show(`<h2 style="margin-top:0">This game</h2><p>Starting a new game pauses this one. You can resume it from History.</p><div class="acts"><button data-a="fresh">Pause, start new game</button>${G().rounds.length?'<button data-a="end">End now, leader wins</button>':''}<button data-a="shut">Keep playing</button></div>`),
  end:()=>{const g=G();g.done=g.early=true;touch(g);shut();go('play')},
  open:t=>{S.cur[S.page]=t.g;S.edit=S.ed=null;go('play')},
  del:t=>confirmBox('Delete this game? Its scores also leave the player records.','Delete game',()=>{const o=S.games[t.g],k=S.page,was=S.cur[k];delete S.games[o.id];if(was===o.id)delete S.cur[k];store();render();toast('Game deleted',()=>{S.games[o.id]=o;if(was)S.cur[k]=was;store();render()})}),
  yes:()=>{const f=ask;ask=null;shut();f?.()},shut,undo:()=>{$('toast').hidden=true;undoFn?.()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(syncOpen&&!running&&b?.id!=='sync')closeSync();if(b){if(!b.disabled)A[b.dataset.a]?.(b.dataset)}else if(e.target===dlg)shut()});
document.addEventListener('toggle',e=>{if(e.target.id==='drawer'){drawer=e.target.open;if(drawer&&!drawn)e.target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});drawn=false}if(e.target.id==='opts')S.showOpts=e.target.open},true);
document.addEventListener('input',e=>{const t=e.target;
  if(t.matches('.nm')){setup().names[+t.dataset.i]=t.value;store();if($('tm'))$('tm').textContent=teamLine(setup())}
  else if(t.matches('.wd')){const{g,d}=ctx(),w=d.words[t.dataset.i],v=t.value.toUpperCase().replace(/[^A-Z]/g,'');if(v!==t.value)t.value=v;let k=0;while(k<v.length&&v[k]===w.t[k])k++;for(const j in w.m)if(j>=k)delete w.m[j];w.t=v;d.v=null;d.pass=false;keep();
    $('wt_'+t.dataset.i).innerHTML=wordTiles(w,t.dataset.i);const s=document.querySelector('.sc');s.value='';$('rs_'+s.dataset.p).textContent=turnPts(g,d);$('msg').textContent='';if(force){force=false;$('save').textContent='Save'}}
  else if(t.matches('.lt')){const{g,d}=ctx(),v=t.value.toUpperCase().replace(/[^A-Z0-9?]/g,'');if(v!==t.value)t.value=v;d.left[t.dataset.p]=v;if(d.out===t.dataset.p&&v){d.out=null;t.previousElementSibling.setAttribute('aria-pressed','false')}keep();for(const p of g.players)$('lv_'+p.id).textContent=num(pts(g,d,p.id));$('msg').textContent='';if(force){force=false;$('save').textContent='Finish the game'}}
  else if(t.matches('.sc')){const c=ctx(),{p,f}=t.dataset,v=t.value.replace(/\D/g,'');if(v!==t.value)t.value=v;const was=c.d.out;
    D().setVal(c.d,p,f,v===''?null:+v);delete c.d.h?.[p+'_'+f];keep();
    if(was!==c.d.out)t.closest('.row')?.querySelector('[data-a=out]').setAttribute('aria-pressed','false');
    if($('rs_'+p))$('rs_'+p).textContent=num(pts(c.g,c.d,p));$('msg').textContent='';if(force){const id=t.id;render();$(id)?.focus()}}
  else if(t.matches('input.so')){const v=t.value.replace(/\D/g,'').slice(0,5);if(v!==t.value)t.value=v;setup().opts[t.dataset.k]=v===''?'':+v;store()}
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='s_teams'){setup().teams=+t.value;store();render()}
  if(t.matches('select.so')){const o=setup().opts,v=t.value;o[t.dataset.k]=/^\d+$/.test(v)&&t.dataset.k!=='strict'&&t.dataset.k!=='slam'?+v:v;if(S.page==='crowns'&&o.to<o.from)o.to=o.from;if(S.page==='train'&&o.to>o.set)o.to=0;S.showOpts=true;store();render()}
  if(t.matches('.pn')){const g=G(),a=g.seats||g.players,n=t.value.trim(),p=a.find(p=>p.id===t.dataset.p);if(!n||a.some(q=>q!==p&&q.name.toLowerCase()===n.toLowerCase())){t.value=p.name;return}p.name=n;remember([n]);if(g.seats)for(const u of g.players)u.name=g.seats.filter(s=>s.u===u.id).map(s=>s.name).join(' & ');touch(g);render()}
});
document.addEventListener('focusin',e=>{if(e.target.matches('.sc'))e.target.select()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&syncOpen&&!running)closeSync();if(e.key!=='Enter')return;if(e.target.matches('.wd,.lt')){e.preventDefault();return e.target.blur()}const c=e.target.matches('.sc')?'.sc':e.target.matches('.nm')?'.nm':'';if(!c)return;e.preventDefault();const a=[...document.querySelectorAll(c)],n=a[a.indexOf(e.target)+1];if(n)n.focus();else{e.target.blur();if(c==='.sc')save()}});
async function wake(){try{await navigator.wakeLock?.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.page!=='home'&&G()&&!G().done)wake()});

/* ---------- offline and updates ----------
   sw.js keeps a copy of the app on the phone. When there is a connection it looks for a newer VERSION,
   stores it, and the page reloads itself as soon as nobody is typing. Games in progress are already saved. */
let pending='',running=null,syncOpen=false,syncNote='',syncT=0;
let net=navigator.onLine===false?'offline':'setup';
const NET={ok:['Up to date, works offline','Check for updates','M6 12.500l4 4 8-9'],offline:['Offline, using the saved copy','Try again','M7 12h10'],setup:['Getting ready to work offline','Check for updates','M12 7v6M12 17v.01'],ready:['New version found','Refresh now','M12 17V7M7.500 11.500 12 7l4.500 4.500']};
const syncIn=()=>{const[a,b,d]=NET[net],t=running&&syncOpen?['Checking for updates','One moment…']:syncNote?syncNote.split('|'):[a,b];return `<span aria-live="polite"><small>${t[0]}</small><b>${t[1]}</b></span><i><svg class="spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.500-3.800L4 9M4 4.500V9h4.500M4 13a8 8 0 0 0 14.500 3.800L20 15M20 19.500V15h-4.500"/></svg><svg class="dot ${net}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></i>`};
const syncName=()=>syncOpen?'':`aria-label="App updates. ${NET[net][0]}"`;
const syncBtn=()=>`<button class="sync ${running?'busy':''}" id="sync" data-a="sync" aria-expanded="${syncOpen}" ${syncName()}>${syncIn()}</button>`;
/* patch in place so the circle can animate open and shut */
const paintSync=()=>{const b=$('sync');if(!b)return;b.setAttribute('aria-expanded',syncOpen);b.classList.toggle('busy',!!running);if(syncOpen)b.removeAttribute('aria-label');else b.setAttribute('aria-label','App updates. '+NET[net][0]);
  if(syncOpen||!b.firstChild){b.innerHTML=syncIn()}else{b.querySelector('.dot').setAttribute('class','dot '+net);b.querySelector('.dot path').setAttribute('d',NET[net][2])}};
const closeSync=(ms=0)=>{clearTimeout(syncT);syncT=setTimeout(()=>{syncOpen=false;syncNote='';paintSync()},ms)};
async function tapSync(){
  if(running&&syncOpen)return;
  if(!syncOpen){syncOpen=true;syncNote='';paintSync();if(!running)closeSync(5000);return}
  clearTimeout(syncT);if(pending){store();return location.reload()}
  const t=Date.now(),p=checkUpdate();paintSync();const r=await p;await new Promise(ok=>setTimeout(ok,Math.max(0,700-(Date.now()-t))));
  if(pending)return;syncNote=r==='ok'?`Version ${VERSION}|You're up to date`:r==='offline'?'No connection|Still works offline':'Still getting ready|Try again soon';paintSync();closeSync(2600);
}
const idle=()=>!dlg.open&&!force&&!document.activeElement?.matches('input,select,textarea');
const swap=()=>{if(!pending||!idle())return;try{if(sessionStorage.getItem('tried')===pending)return;sessionStorage.setItem('tried',pending)}catch(e){return}store();location.reload()};
const checkUpdate=()=>running??=ask4().then(r=>{running=null;net=pending?'ready':r;paintSync();swap();return r});
async function ask4(){
  await 0;paintSync();const w=(await navigator.serviceWorker?.getRegistration().catch(()=>null))?.active;if(!w)return navigator.onLine===false?'offline':'setup';
  const m=await new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=e=>ok(e.data);setTimeout(()=>ok({cached:1}),12000);w.postMessage('check',[c.port2])});
  if(typeof m.cached==='string'&&newer(m.cached,VERSION))pending=m.cached;
  return m.online?'ok':m.cached?'offline':'setup';
}
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>checkUpdate()).catch(()=>{});
  navigator.storage?.persist?.().catch(()=>{});
  addEventListener('online',()=>checkUpdate());addEventListener('offline',()=>{if(!pending)net='offline';paintSync()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});setInterval(swap,1500);
}

let s0=null;try{s0=JSON.parse(localStorage.getItem(KEY));if(!s0){const o=JSON.parse(localStorage.getItem(OLDKEY));if(o){s0={games:fromOld(o)};if(o.setup?.names)s0.setup={crowns:{...newSetup('crowns'),names:o.setup.names,dealer:o.setup.dealer||0}}}}}catch(e){}
if(s0?.games)S={...S,...s0};if(S.page!=='home'&&!GAMES[S.page])S.page='home';
if(S.page!=='home'&&!G())delete S.cur[S.page];
if(!S.people){S.people=[];for(const g of all().reverse())remember((g.seats||g.players).map(p=>p.name))}
store();render(true);try{if(sessionStorage.getItem('tried')===VERSION){sessionStorage.removeItem('tried');toast('Updated to version '+VERSION)}}catch(e){}if(S.page!=='home'&&G()&&!G().done)wake();
