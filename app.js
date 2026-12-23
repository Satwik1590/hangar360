{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=window.RAW, byId=i=>A[i], ST={A:'Flying today',R:'Retired',P:'Coming soon'};
const SLOT=['#1F6AD0','#C2410C','#0E7A55'];
const fmt=(v,d=0)=>v==null||isNaN(v)?'–':(+v).toLocaleString('en',{maximumFractionDigits:d});
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='viewer', sel=A.findIndex(a=>a.name==='F-22 Raptor'), cmp=[], simPick=0;
const vtol=a=>/F-35B|Harrier|AV-8B|V-22/.test(a.name)||a.cat==='Helicopter';
const stealthScore=a=>Math.max(0,Math.min(10,(Math.log10(100/a.rcs))*1.6));

/* ---------- list + filters ---------- */
const cats=[...new Set(A.map(a=>a.cat))].sort();
$('#fcat').innerHTML+=cats.map(c=>`<option>${esc(c)}</option>`).join('');
const opts=(blank)=>(blank?'<option value="">—</option>':'')+[...A].sort((x,y)=>x.name.localeCompare(y.name)).map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
const REAL=A.filter(a=>fgKey(a)),real=a=>!!fgKey(a);
const simOpts=()=>[...REAL].sort((x,y)=>x.name.localeCompare(y.name)).map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
$$('.cs').forEach((s,i)=>s.innerHTML=opts(i===2));$('#sa').innerHTML=simOpts();$('#sb').innerHTML=simOpts();
function renderList(){
  const q=$('#q').value.toLowerCase(),c=$('#fcat').value,s=$('#fst').value;
  const rows=A.filter(a=>(mode!=='simulate'||real(a))&&(!c||a.cat===c)&&(!s||a.status===s)&&(!q||(a.name+' '+a.maker+' '+a.country).toLowerCase().includes(q)));
  $('#count').textContent=mode==='simulate'?`${rows.length} planes can fly here · tap one to set Plane ${simPick?'B':'A'}`:`${rows.length} of ${A.length} aircraft`;
  $('#list').innerHTML=rows.map(a=>`<div role="listitem"><button data-id="${a.id}" class="${isSel(a.id)?'sel':''}"${isSel(a.id)?' aria-current="true"':''}><img loading="lazy" alt="" src="${pic(a)}"><b>${esc(a.name)}</b><small><span class="tag t${a.status}">${a.status==='A'?'Flying':a.status==='R'?'Retired':'Coming soon'}</span>${esc(a.country)} · ${a.year}${mode!=='simulate'&&real(a)?' · <span class="fly">can fly</span>':''}</small></button></div>`).join('');
}
const MD=window.MODELS;
const isSel=id=>mode==='compare'?cmp.includes(id):mode==='simulate'?(+$('#sa').value===id||+$('#sb').value===id):id===sel;
['#q','#fcat','#fst'].forEach(s=>$(s).addEventListener('input',renderList));
$('#list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=+b.dataset.id;
  if(mode==='viewer'){sel=id;showViewer()}
  else if(mode==='compare'){if(cmp.includes(id))cmp=cmp.filter(x=>x!==id);else{cmp.push(id);if(cmp.length>3)cmp.shift()}syncCmp();showCompare()}
  else{const other=$(simPick?'#sa':'#sb');if(+other.value===id)return;($(simPick?'#sb':'#sa')).value=id;simPick^=1;runSim()}
  renderList()});

const YEAR=new Date().getFullYear();
/* ---------- icons, kinds, picture cards ---------- */
const ic=(id,c='ico')=>`<svg class="${c}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const KIND={Fighter:['Fighter jets','Fighter jet'],Attack:['Attack planes','Attack plane'],Interceptor:['Interceptors','Interceptor'],Trainer:['Trainer planes','Trainer plane'],'Electronic warfare':['Radar jammers','Radar jammer'],Bomber:['Bombers','Bomber'],
  Airliner:['Airliners','Airliner'],Regional:['Small airliners','Small airliner'],'Business jet':['Business jets','Business jet'],'General aviation':['Little planes','Little plane'],Transport:['Cargo planes','Cargo plane'],Tanker:['Flying fuel tankers','Fuel tanker'],
  'AEW&C':['Radar planes','Radar plane'],Reconnaissance:['Spy planes','Spy plane'],Drone:['Drones','Drone'],Helicopter:['Helicopters','Helicopter'],Historic:['First planes','Historic plane'],Experimental:['Experimental planes','Experimental plane']};
const kindOf=a=>(KIND[a.cat]||[a.cat,a.cat])[1];
const GR=[
 {k:'all',t:'All planes',f:()=>true},
 {k:'play',t:'Can fly',f:a=>real(a)},
 {k:'fighter',t:'Fighter jets',f:a=>/Fighter|Interceptor|Attack|Trainer|Electronic/.test(a.cat)},
 {k:'pass',t:'Passenger planes',f:a=>/Airliner|Regional|Business/.test(a.cat)},
 {k:'heli',t:'Helicopters',f:a=>a.cat==='Helicopter'},
 {k:'bomber',t:'Bombers',f:a=>a.cat==='Bomber'},
 {k:'cargo',t:'Cargo and helpers',f:a=>/Transport|Tanker|AEW/.test(a.cat)},
 {k:'spy',t:'Spy planes',f:a=>a.cat==='Reconnaissance'},
 {k:'drone',t:'Drones',f:a=>a.cat==='Drone'},
 {k:'old',t:'Old planes',f:a=>a.cat==='Historic'||a.year<1950},
 {k:'small',t:'Little planes',f:a=>a.cat==='General aviation'},
 {k:'future',t:'Future planes',f:a=>a.status==='P'||a.cat==='Experimental'}];
// Dogfight, Long-range fight and Weak spots are switched off for now: set this to true to bring them all back
const FIGHTS=false;document.documentElement.classList.toggle('no-fights',!FIGHTS);
const pic=a=>`thumbs/${a.id}.webp?v=8`; // 3D snapshots (fg-source/make-thumbs.html)
const own=a=>real(a)||a.shape==='biplane',stand=a=>own(a)?null:STANDIN[a.name]; // stand: name of the plane whose model is borrowed
const flyBadge=a=>real(a)?`<span class="badge-fly">${ic('plane','')}Can fly</span>`:'';
const borrowed=a=>badFG(a)?null:stand(a);
const alike=a=>stand(a)?'<span class="badge-alike">Look-alike</span>':'';
const card=(a,on,stat)=>`<button type="button" class="pcard" data-id="${a.id}"${on?' aria-current="true"':''}><span class="pcard-pic" data-st="${a.status}"><img loading="lazy" decoding="async" alt="" src="${pic(a)}" width="360" height="220">${flyBadge(a)}${alike(a)}</span><span class="pcard-body"><span class="pcard-name">${esc(a.name)}</span><span class="pcard-meta">${esc(kindOf(a))} · ${esc(a.country)}</span>${stat?`<span class="pcard-stat">${esc(stat)}</span>`:''}${on?'<span class="picked">Picked</span>':''}</span></button>`;
function bubbles(el,base,cur,set){if(el._base===base){el.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===cur));el.onclick=e=>{const b=e.target.closest('[data-g]');if(b)set(b.dataset.g)};return}el._base=base;
  el.innerHTML=GR.map(g=>{const n=base.filter(g.f).length;return n?`<button type="button" class="chip" data-g="${g.k}" aria-pressed="${g.k===cur}">${g.t} <small>${n}</small></button>`:''}).join('');
  el.onclick=e=>{const b=e.target.closest('[data-g]');if(b)set(b.dataset.g)}}
const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const match=(a,q)=>{const n=norm(q||'');return!n||norm(a.name+' '+a.maker+' '+a.country+' '+a.cat+' '+kindOf(a)).includes(n)};

/* ---------- home ---------- */
const halfS=x=>{const r=Math.round(x*2)/2;return r%1?(Math.floor(r)||'')+'½':String(r)};
// each measurement gets its own kind of picture: buses for length, a dial for speed, people for seats, a counter for the year
const busRow=n=>{const w=26*(n<.75?1:Math.round(n*2)/2);return`<svg class="buses" viewBox="0 0 ${w} 15" style="width:${w}px">${Array.from({length:Math.ceil(w/26)},(_,i)=>`<g transform="translate(${i*26})"><rect x="1" y="1" width="24" height="11" rx="2.5" fill="#FFC23D"/><path d="M4 4h4v3H4zM10 4h4v3h-4zM16 4h6v3h-6z" fill="#1B2740"/><circle cx="7" cy="12" r="2.4" fill="#C6D0E1"/><circle cx="19" cy="12" r="2.4" fill="#C6D0E1"/></g>`).join('')}</svg>`};
const SEATS=`<svg class="riders" viewBox="0 0 76 32">${[14,38,62].map((x,i)=>`<g fill="${['#8FC2FF','#FFD39A','#8FE0BC'][i]}"><circle cx="${x}" cy="9" r="6.5"/><path d="M${x-11} 32v-3a11 11 0 0 1 22 0v3z"/></g>`).join('')}</svg>`;
function factsFor(a){const f=[],bus=a.len/12,r=a.speed/120;
  f.push({g:busRow(bus),b:bus<.75?'Shorter than a bus':`${halfS(bus)} school bus${bus>=1.25?'es':''}`,s:`long, nose to tail (${fmt(a.len,1)} m)`});
  f.push({g:`<i class="dial" style="--n:${Math.round(-90+180*Math.min(1,Math.sqrt(a.speed/3600)))}deg"></i>`,b:r<1.3?'Car speed':`${Math.round(r)}× faster`,s:r<1.3?`about ${fmt(a.speed)} km/h`:'than a car on the motorway'});
  if(a.pax>0)f.push({g:SEATS,b:`${fmt(a.pax)} people`,s:'can ride inside'});
  else{const y=YEAR-a.year;f.push({g:`<i class="year">${[...String(a.year)].map(d=>`<i>${d}</i>`).join('')}</i>`,b:y<0?'First flight planned':y===0?'This year':y===1?'1 year ago':y+' years ago',s:y<0?`for ${a.year}`:`first flew in ${a.year}`})}
  return f}
const lede=a=>{const k=kindOf(a).toLowerCase(),st=a.status==='A'?'still flying today':a.status==='R'?'retired now, but still famous':'still being built';return`${/^[aeiou]/.test(k)?'An':'A'} ${k} from ${a.country}, ${st}.`};
const factHTML=f=>f.map(x=>`<li class="fact"><div class="meas" aria-hidden="true">${x.g}</div><b>${esc(x.b)}</b><span>${esc(x.s)}</span></li>`).join('');
const potdPool=A.filter(a=>own(a)&&a.status!=='P'&&a.cat!=='Electronic warfare');
// the day's plane is always a well-known one; "Another plane" can be any
const DAILY=['F-22 Raptor','Concorde','Spitfire','SR-71 Blackbird','Airbus A380-800','AH-64E Apache','B-17 Flying Fortress','F-16 Block 70 Viper','An-225 Mriya','V-22 Osprey','Boeing 747-400','Su-57 Felon','Wright Flyer','C-130J Super Hercules','Eurofighter Typhoon','Douglas DC-3','A-10C Thunderbolt II','Gripen E','P-51 Mustang','B-2 Spirit','U-2 Dragon Lady','MiG-21 Fishbed'].map(n=>A.find(a=>a.name===n)).filter(Boolean);
let potd=DAILY[Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)%DAILY.length];
$$('[data-pic]').forEach(i=>{const a=A.find(x=>x.name===i.dataset.pic);if(a)i.src=pic(a)});
function showPotd(a,today){potd=a;$('#potdName').textContent=a.name;$('#potdLede').textContent=lede(a);$('#potdFacts').innerHTML=factHTML(factsFor(a));
  $('#potdImg').src=pic(a);$('#potdImg').alt=a.name;$('#potdArt').setAttribute('aria-label',`See ${a.name} in 3D`);
  $('#potdEyebrow').textContent=today?'Plane of the day':'Here is another one';$('#potdDate').textContent=today?new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}):'Picked for you'}
const openPlane=a=>{sel=a.id;if(mode==='viewer'&&location.hash==='#viewer'){showViewer();scrollTo(0,0);$('#ttl').focus({preventScroll:true})}else go('viewer')};
const flyPlane=a=>{if(!real(a))return openPlane(a);sel=a.id;$('#sa').value=a.id;$('#sa').dataset.set=1;if(+$('#sb').value===a.id)$('#sb').dataset.set='';$('#sc').value='takeoff';go('simulate')};
const cmpPlane=a=>{if(!cmp.includes(a.id)){cmp.push(a.id);if(cmp.length>3)cmp.shift()}if(cmp.length<2){const o=A.find(x=>x.id!==a.id&&x.cat===a.cat)||A.find(x=>x.id!==a.id);cmp.push(o.id)}go('compare')};
showPotd(potd,true);
$('#potdNext').onclick=()=>{let n;do n=potdPool[Math.floor(Math.random()*potdPool.length)];while(n===potd);showPotd(n,false);say(n.name)};
$('#potdArt').onclick=$('#potd3d').onclick=()=>openPlane(potd);
/* search */
let hqN=24;function homeSearch(more){if(!more)hqN=24;const q=$('#hq').value.trim(),box=$('#hqr');$('#hqClear').hidden=!q;$('#kindsBlock').hidden=!!q;
  if(!q){box.hidden=true;box.innerHTML='';$('#hqStatus').textContent='';return}const hits=A.filter(a=>match(a,q));box.hidden=false;
  clearTimeout(homeSearch.t);homeSearch.t=setTimeout(()=>$('#hqStatus').textContent=hits.length?`${hits.length} planes found`:'No planes found',600);
  box.innerHTML=`<p class="results-note">${hits.length?`${hits.length} plane${hits.length>1?'s':''} found${hits.length>hqN?`, showing ${hqN}`:''}`:`No plane called “${esc(q)}” yet. Try a shorter word.`}</p><div class="grid">${hits.slice(0,hqN).map(a=>card(a)).join('')}</div>${hits.length>hqN?`<div style="text-align:center;margin-top:var(--s-5)"><button class="btn btn-secondary" type="button" id="hqMore">Show more (${hits.length-hqN} left)</button></div>`:''}`;
  const mb=$('#hqMore');if(mb)mb.onclick=()=>{hqN+=24;homeSearch(true)}}
$('#hq').addEventListener('input',()=>homeSearch());$('#hqClear').onclick=()=>{$('#hq').value='';homeSearch(false);$('#hq').focus()};
$('#headSearch').onclick=()=>{if(mode!=='home'){go('home');setTimeout(()=>{$('#find').scrollIntoView();$('#hq').focus({preventScroll:true})},60)}else{$('#find').scrollIntoView();$('#hq').focus({preventScroll:true})}};
/* kinds */
const kinds=Object.keys(KIND).map(c=>{const L=A.filter(a=>a.cat===c);return{c,n:L.length,rep:L.find(real)||L.find(a=>a.status==='A')||L[0]}}).filter(k=>k.n).sort((x,y)=>y.n-x.n);
let kindsAll=false;
function drawKinds(){const vis=kindsAll?kinds:kinds.slice(0,6);
  $('#hk').innerHTML=vis.map(k=>`<button type="button" class="kind" data-cat="${esc(k.c)}"><span class="kind-pic"><img loading="lazy" alt="" src="${pic(k.rep)}" width="360" height="220"></span><span class="kind-txt"><b>${esc(KIND[k.c][0])}</b><span>${k.n}</span></span></button>`).join('');
  $('#hkMore').textContent=kindsAll?'Show fewer kinds':`Show all ${kinds.length} kinds`;$('#hkMore').setAttribute('aria-expanded',kindsAll)}
drawKinds();$('#hkMore').onclick=()=>{kindsAll=!kindsAll;drawKinds()};
$('#hk').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;filt.cat=b.dataset.cat;shown=PAGE;drawAll();openAll();$('#all').scrollIntoView();$('#allTitle').focus({preventScroll:true})});
/* rails */
const by=(k,d=-1)=>(x,y)=>d*(x[k]-y[k]);
const RAILS=[
 {t:'You can fly these',s:'Tap one to race it down the runway.',i:'plane',c:['var(--go-50)','var(--go-600)'],list:REAL,stat:a=>a.status==='A'?'Flying today':a.status==='R'?`Retired, from ${a.year}`:'Coming soon',fly:1},
 {t:'The biggest',s:'The heaviest planes ever built, when full.',i:'weight',c:['var(--sun-50)','var(--sun-700)'],list:[...A].sort(by('mtow')).slice(0,12),stat:a=>`Heavy as ${fmt(Math.round(a.mtow/6))} elephants`},
 {t:'The fastest',s:'Zoom! These go faster than sound.',i:'bolt',c:['var(--sky-50)','var(--sky-600)'],list:[...A].sort(by('speed')).slice(0,12),stat:a=>`${Math.round(a.speed/120)}× faster than a car`},
 {t:'Planes from long ago',s:'Where it all began.',i:'clock',c:['var(--sun-50)','var(--sun-700)'],list:A.filter(a=>a.year<=YEAR).sort(by('year',1)).slice(0,12),stat:a=>`First flew ${a.year}`},
 {t:'Planes of the future',s:'Being designed and built right now.',i:'spark',c:['var(--tint-planned)','var(--plan-700)'],list:A.filter(a=>a.status==='P').sort(by('year',1)),stat:a=>a.year>YEAR?`Coming ${a.year}`:'Being tested'}];
$('#rails').innerHTML=RAILS.map((r,i)=>`<div class="rail" id="railBox${i}"${i===1?'':' hidden'}><div class="rail-head"><div><h3 id="rail${i}"><span class="dot" style="background:${r.c[0]};color:${r.c[1]}">${ic(r.i)}</span>${r.t}</h3><p>${r.s}</p></div>
  <div class="rail-nav"><button class="btn btn-secondary btn-icon" type="button" data-rail="${i}" data-dir="-1" aria-label="Scroll ${r.t} back">${ic('left')}</button><button class="btn btn-secondary btn-icon" type="button" data-rail="${i}" data-dir="1" aria-label="Scroll ${r.t} forward">${ic('right')}</button></div></div>
  <div class="rail-track" id="track${i}" role="list" aria-labelledby="rail${i}" data-fly="${r.fly?1:''}">${r.list.map(a=>`<div role="listitem">${card(a,null,r.stat(a))}</div>`).join('')}</div></div>`).join('');
$('#railTabs').innerHTML=RAILS.map((r,i)=>`<button type="button" class="chip" data-rt="${i}" aria-pressed="${i===1}">${ic(r.i,'ico ico-sm')}${r.t}</button>`).join('');
$('#railTabs').addEventListener('click',e=>{const b=e.target.closest('[data-rt]');if(!b)return;$$('#railTabs [data-rt]').forEach(x=>x.setAttribute('aria-pressed',x===b));RAILS.forEach((r,i)=>$('#railBox'+i).hidden=String(i)!==b.dataset.rt)});
$('#rails').addEventListener('click',e=>{const b=e.target.closest('[data-rail]');if(b){const t=$('#track'+b.dataset.rail);t.scrollBy({left:b.dataset.dir*t.clientWidth*.85,behavior:reduce?'auto':'smooth'});return}
  const c=e.target.closest('.pcard[data-id]');if(c){const a=byId(+c.dataset.id);c.closest('[data-fly="1"]')?flyPlane(a):openPlane(a)}});
/* all planes */
const openAll=()=>{$('#allClosed').hidden=true;$('#allBody').hidden=false};$('#allOpen').textContent=`Show all ${A.length} planes`;$('#allOpen').onclick=()=>{openAll();$('#allTitle').focus()};
const PAGE=12;let shown=PAGE;const filt={cat:'',st:''};
function drawAll(){const L=A.filter(a=>(!filt.cat||a.cat===filt.cat)&&(!filt.st||a.status===filt.st));
  $('#hf').innerHTML=(filt.cat?`<button type="button" class="chip" data-clearcat aria-pressed="true" aria-label="Remove filter ${esc(KIND[filt.cat][0])}">${esc(KIND[filt.cat][0])} ${ic('x','ico ico-sm')}</button>`:'')+[['','All'],['A','Flying today'],['R','Retired'],['P','Coming soon']].map(([k,l])=>`<button type="button" class="chip" data-st="${k}" aria-pressed="${filt.st===k}">${l}</button>`).join('');
  $('#allSub').textContent=`${L.length} plane${L.length===1?'':'s'}${filt.cat?' · '+KIND[filt.cat][0]:''}. Tap one to see it in 3D.`;
  $('#hg').innerHTML=L.slice(0,shown).map(a=>card(a)).join('');$('#hmore').hidden=shown>=L.length;$('#hmore').textContent=`Show more planes (${L.length-Math.min(shown,L.length)} left)`}
$('#hf').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-clearcat'))filt.cat='';else filt.st=b.dataset.st;shown=PAGE;drawAll()});
$('#hmore').onclick=()=>{shown+=PAGE;drawAll()};drawAll();
['#hg','#hqr'].forEach(s=>$(s).addEventListener('click',e=>{const c=e.target.closest('.pcard[data-id]');if(c)openPlane(byId(+c.dataset.id))}));
function showHome(){}
/* ---------- 3D core ---------- */
let R3=null;try{if(window.THREE)R3=new THREE.WebGLRenderer({antialias:true})}catch(e){}
if(!R3){const m=document.createElement('section');m.className='wrap no3d';m.innerHTML=`<h1 tabindex="-1">3D can't start on this device</h1><p>${window.THREE?'This browser has 3D graphics (WebGL) turned off.':'The 3D engine could not load. Check the internet connection and reload.'} You can still explore every plane's picture on the home page.</p><a class="btn btn-primary" href="#home">Back to home</a>`;$('#app').before(m);
  const nav=md=>$$('header nav a').forEach(x=>x.dataset.m===md?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
  const r=()=>{const h=location.hash.slice(1),home=!['viewer','compare','simulate'].includes(h);mode=home?'home':h;$('#home').hidden=!home;$('#app').hidden=true;m.hidden=home;nav(mode);scrollTo(0,0)};addEventListener('hashchange',r);r();throw new Error('Hangar 360: 3D unavailable')}
const T=window.THREE, view=$('#view');R3.setPixelRatio(Math.min(devicePixelRatio,2));LOOK.renderer(R3);
view.prepend(R3.domElement);$('#loading').remove();
/* clean studio look: soft gradient sky, reflections from a blurred studio sky, one soft shadow */
const HOR=0xeef3f9;const scene=new T.Scene();
const bg=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#8ec5fb');g.addColorStop(.55,'#d8edff');g.addColorStop(1,'#eef6fd');x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t})();
scene.background=bg;scene.fog=new T.Fog(HOR,120,700);scene.environment=LOOK.env(R3);
const cam=new T.PerspectiveCamera(40,1,.1,3000);
const LT=LOOK.lights(scene);let shadowR=12;
let world=new T.Group();scene.add(world);
const YAW0=.75,orb={th:.9,ph:1.22,d:17,th0:.04,ph0:1.3,d0:17,tgt:new T.Vector3(),tgt0:new T.Vector3(),spin:true,yaw:YAW0,go:null};
function placeCam(){const{th,ph,tgt}=orb,asp=cam.aspect>0&&isFinite(cam.aspect)?cam.aspect:1.6,d=orb.d*Math.min(mode==='viewer'?1.55:2,Math.max(1,1.3/asp));cam.position.set(tgt.x+d*Math.sin(ph)*Math.cos(th),tgt.y+d*Math.cos(ph),tgt.z+d*Math.sin(ph)*Math.sin(th));cam.lookAt(tgt)}
function resize(){const w=view.clientWidth,h=view.clientHeight;R3.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(view);
let dragging=()=>false;
{let p=null,pinch=0;const pts=new Map(),cv=R3.domElement;dragging=()=>pts.size>0;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);p=[e.clientX,e.clientY];orb.go=null;setSpin(false)});
 cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)orb.d*=pinch/d;pinch=d;return}
   if(mode==='compare')orb.yaw+=(e.clientX-p[0])*.008;else orb.th+=(e.clientX-p[0])*.008;orb.ph=Math.max(.15,Math.min(1.65,orb.ph-(e.clientY-p[1])*.006));p=[e.clientX,e.clientY]});
 const up=e=>{pts.delete(e.pointerId);pinch=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();orb.go=null;orb.d*=e.deltaY>0?1.1:.9},{passive:false});}
let moreOn=false;function setMore(v){moreOn=v;const b=$('#bMore');b.setAttribute('aria-expanded',v);b.querySelector('span').textContent=v?'Fewer switches':'More switches';$('#tools').classList.toggle('closed',!v&&mode!=='simulate')}
$('#bMore').onclick=()=>setMore(!moreOn);
function setSpin(v){orb.spin=v;$('#bSpin').setAttribute('aria-pressed',v)}
$('#bSpin').onclick=()=>setSpin(!orb.spin);
/* cockpit switches: wheels up or down, wing lights (red on the left, green on the right, a pale one on the tail) */
let lightsOn=false;
const glow=c=>{const e=document.createElement('canvas');e.width=e.height=64;const x=e.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.18,c);g.addColorStop(.36,c+'cc');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(e);t.encoding=T.sRGBEncoding;return new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false})};
let glowM=null;
// wheels that never fold; and planes whose model has no separate wheels to fold
const fixedGear=a=>a.name==='Wright Flyer'||FIXED.test(a.name),noGear=a=>fixedGear(a)||modelKey(a)==='ah64';
const lit=a=>!heli(a)&&a.shape!=='biplane';
function lamps(g){const on=lightsOn&&!realOn&&mode!=='simulate'&&lit(g.userData.a);
  if(on&&!g.userData.lamps){glowM=glowM||[glow('#ff2a2a'),glow('#12c25a'),glow('#ffc94d')];g.updateMatrixWorld(true);const inv=new T.Matrix4().copy(g.matrixWorld).invert(),M=new T.Matrix4(),v=new T.Vector3(),L=new T.Vector3(0,0,1e9),R=new T.Vector3(0,0,-1e9),B=new T.Vector3(1e9,0,0),mid=g.userData.R*g.userData.inner.scale.x*.04,skip=new Set([g.userData.gear,...g.userData.props]);
    const walk=o=>{if(skip.has(o)||!o.visible)return;o.children.forEach(walk);if(!o.isMesh)return;M.multiplyMatrices(inv,o.matrixWorld);const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);if(v.z<L.z)L.copy(v);if(v.z>R.z)R.copy(v);if(v.x<B.x&&Math.abs(v.z)<mid)B.copy(v)}};walk(g.userData.inner);if(B.x>1e8)B.copy(L);
    const s=Math.max(.7,(R.z-L.z)*.11),q=g.userData.lamps=new T.Group();[L,R,B].forEach((p,i)=>{const k=new T.Sprite(glowM[i]);k.geometry.userData.keep=1;k.position.copy(p);k.scale.setScalar(i===2?s*.8:s);q.add(k)});g.add(q)}
  if(g.userData.lamps)g.userData.lamps.visible=on}
function gearHint(){HS.forEach(h=>{if(h.k==='gear')h.off=!gearOn&&!fixedGear(h.a);h.vis=h.all.filter(o=>gearOn||fixedGear(h.a)||!h.gear.has(o))})}
$('#bGear').onclick=()=>{gearOn=!gearOn;$('#bGear').setAttribute('aria-pressed',gearOn);models.forEach(g=>g.userData.gear.visible=gearOn||fixedGear(g.userData.a));gearHint();if(!gearOn&&!$('#hsPop').hidden)$('#hsPop').hidden=true;say(gearOn?'Wheels down':'Wheels up')};
$('#bLight').onclick=()=>{lightsOn=!lightsOn;$('#bLight').setAttribute('aria-pressed',lightsOn);models.forEach(lamps);say(lightsOn?'Lights on: red on the left wing, green on the right wing':'Lights off')};
// a switch is shown only when it can do something for the planes on screen
function switches(L){const off=realOn||mode==='simulate';$('#bGear').hidden=off||L.every(noGear);$('#bLight').hidden=off||!L.some(lit)}
$('#bReset').onclick=()=>{orb.go=null;if(mode==='compare'){orb.th=orb.th0;orb.ph=orb.ph0;orb.yaw=YAW0;orb.tgt.copy(orb.tgt0);orb.d=orb.d0;setSpin(false);return}orb.th=.9;orb.ph=1.22;orb.d=orb.d0||17;setSpin(true)};
/* real models: one Sketchfab viewer per aircraft, only reloaded when the selection changes */
/* Sketchfab (another company) loads by itself in Look around, and in Compare when asked for; "Stop loading" at the bottom of the page turns it off, kept in this browser only */
const EXT='h360-sketchfab';let ext=true;try{ext=localStorage.getItem(EXT)!=='0'}catch(e){}
function setExt(v){ext=v;try{v?localStorage.removeItem(EXT):localStorage.setItem(EXT,'0')}catch(e){}if(v){want.viewer=true;if(mode==='compare')want.compare=true;setVul(false)}else want.viewer=want.compare=false;$('#extOff').hidden=!v;rerender();renderList()}
// Look around starts photo-real; Compare starts with our own models, which share one true scale. Each page remembers its own switch
const want={viewer:true,compare:false};
// Our own model shows at once while the photo-real one loads unseen behind it. realOn = photo-real is what you see now
let realOn=false;const SF='https://sketchfab.com',load={n:0,ok:new Set,all:0,held:false,busy:false,late:false,slow:0,go:false}; // go = our own model is on screen, so the photo-real download may start
const wanted=()=>ext&&!!want[mode],keyOf=L=>L.map(a=>a.id).join(),loaded=L=>wanted()&&$('#real').dataset.k===keyOf(L)&&load.ok.size===load.all&&!load.held;
const frame=(a,i)=>`<div class="cell"><p>${esc(a.name)}</p><iframe title="3D model of ${esc(a.name)}" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen style="background:url(${MD[a.name].th}) center/cover" src="${SF}/models/${MD[a.name].u}/embed?api_version=1.12.1&api_id=h${load.n}-${i}&autostart=1&autospin=0.3&preload=1&ui_hint=0&dnt=1"></iframe></div>`;
function fill(el,L){const k=keyOf(L);if(el.dataset.k===k)return;el.dataset.k=k;const n=++load.n;load.ok=new Set;load.all=L.length;load.held=load.late=false;el.innerHTML=L.map(frame).join('');
  clearTimeout(load.slow);load.slow=setTimeout(()=>{if(n===load.n&&!realOn&&mode!=='home'&&wanted()){load.late=true;showReal(cur())}},60000)}
// Sketchfab's viewer tells the page when a model is ready to be seen
addEventListener('message',e=>{const d=e.data;if(e.origin!==SF||!d||typeof d.instanceId!=='string')return;
  const f=[...document.querySelectorAll('#real iframe')],i=f.findIndex(x=>x.contentWindow===e.source);if(i<0||d.instanceId!==`h${load.n}-${i}`)return;
  const post=o=>e.source.postMessage({instanceId:d.instanceId,...o},SF);
  if(d.type==='api.ready')post({type:'api.initialize',requestId:0,name:'1.12.1'});
  else if(d.type==='api.initialize.result')post({type:'api.request',requestId:1,member:'start',arguments:[]});
  else if(d.type==='api.event'&&d.results&&d.results[0]==='viewerready'&&!load.ok.has(i)){load.ok.add(i);if(load.ok.size===load.all)swapIn(load.n)}});
// never take the plane away from someone who is painting it, reading a secret or turning it
function swapIn(n,asked){if(n!==load.n||realOn||!wanted())return;
  if(!asked&&load.busy){load.held=true;showReal(cur());return}
  if(!asked&&dragging()){setTimeout(()=>swapIn(n),800);return}
  load.held=false;realOn=true;hsClear();dropTags();if(mode==='viewer'){const a=byId(sel);showReal([a]);drawPaint(a);$('#credit').innerHTML=creditOf(a)}else{const L=cur();showReal(L);$('#sub').textContent='Drag each plane to spin it.';$('#cmpcredit').innerHTML=L.map(creditOf).join('<br>')}}
function showReal(L){const go=wanted()&&mode!=='simulate',R=$('#real');if(go&&(load.go||R.dataset.k===keyOf(L)))fill(R,L);else if(R.dataset.k!==''){R.innerHTML='';R.dataset.k='';load.n++;load.held=load.late=load.busy=false}
  realOn=go&&realOn&&loaded(L);const on=realOn,s=L.length>1?'s':'';R.hidden=!go;R.inert=!on;R.classList.toggle('wait',go&&!on);
  view.classList.toggle('realon',on);$('#stage').classList.toggle('realon',on);$('#simctl').hidden=mode!=='simulate';view.classList.toggle('multi',on&&L.length>1);
  const rn=$('#realNote'),t=!go?'':on?(mode==='compare'?'Each plane fills its own box here, so sizes don’t match. Use our 3D models to see them side by side at true size.':'Want to paint it and find its secrets? Use our 3D model.')
    :load.held?`The photo-real model${s} ${s?'are':'is'} ready!`:load.late?`The photo-real model${s} ${s?'are':'is'} taking a while. Keep exploring ${s?'these':'this one'}.`:`Loading the photo-real model${s}. Explore ${s?'these':'this one'} while you wait.`;
  rn.hidden=!t;if(rn.textContent!==t)rn.textContent=t;
  $('#bMore').hidden=on||mode==='simulate';
  $('#bReal').hidden=mode==='simulate';$('#bReal').querySelector('span').textContent=on?`Use our 3D model${s}`:load.held&&go?`Show photo-real model${s}`:go?`Stay with our model${s}`:`Photo-real model${s}`;$('#bReal').classList.toggle('on',on);if(on)$('#shape').hidden=true;$('#bSpin').hidden=$('#bReset').hidden=on;switches(L)}
const fgCredit=a=>{const f=FGMAP[a.name];return f?`${f.n?`<b>${esc(f.n)}</b> `:''}${esc(a.name)} 3D model: <a href="${f.url}" target="_blank" rel="noopener">FlightGear</a> aircraft by ${esc(f.by)}, ${f.lic} (<a href="fg/CREDITS.html" target="_blank">credits and licence</a>).`:''};
const credit=a=>{const m=MD[a.name];return`${m.n?`<b>${esc(m.n)}</b> `:''}${esc(a.name)} model: <a href="https://sketchfab.com/models/${m.u}" target="_blank" rel="noopener">${esc(m.t)}</a> by ${esc(m.by)}, on Sketchfab.`};
const folded=a=>!badFG(a)&&modelKey(a)==='b1b'; // swing-wing planes shown with the wings back
const inked=a=>paintOf(a)>=0?' Repainted by this site.':'';
const creditOf=a=>realOn?credit(a):badFG(a)?`${esc(a.name)}: simple shape made for this site.`:real(a)?fgCredit(a)+inked(a):stand(a)?`<b>${esc(a.name)} is shown with a look-alike, not its own model.</b> ${fgCredit(A.find(x=>x.name===stand(a)))} Repainted by this site.`:`${esc(a.name)} 3D model: made for this site.`;
let vulOn=false,gearOn=true,models=[],anim=null,clock=new T.Clock(),t0=0,paused=false;
function setPause(v){paused=v;const b=$('#bPause');b.setAttribute('aria-pressed',v);b.querySelector('span').textContent=v?'Paused':'Pause'}
$('#bPause').onclick=()=>setPause(!paused);
const setVul=v=>{v=v&&FIGHTS;vulOn=v;view.classList.toggle('vul',v);$('#stage').classList.toggle('vul',v);$('#bVul').setAttribute('aria-pressed',v);models.forEach(m=>vul(m,v));legend()};
const cur=()=>mode==='compare'?cmp.map(byId):[byId(sel)];
$('#bVul').onclick=()=>{if(mode!=='simulate'){realOn=false;setVul(!vulOn);rerender();return}setVul(!vulOn)};
const rerender=()=>mode==='home'?0:mode==='viewer'?showViewer():mode==='compare'?showCompare():runSim();
$('#bReal').onclick=()=>{if(!wanted()){want[mode]=true;load.busy=false;if(!ext)setExt(true);else showReal(cur());return}
  if(load.held&&!realOn){swapIn(load.n,true);return}
  const was=realOn;want[mode]=false;if(was)rerender();else showReal(cur())};
['#paint','#hs','#bGear','#bLight'].forEach(q=>{const e=$(q);if(e)e.addEventListener('click',()=>load.busy=true)});view.addEventListener('click',e=>{if(e.target.closest('.hs'))load.busy=true});
$('#extOff').hidden=!ext;$('#extOff').onclick=e=>{e.preventDefault();setExt(false)};

/* paint: every plane keeps the colour picked for it until the page is closed */
const painted={},paintOf=a=>a.id in painted?painted[a.id]:PAINT.def(a);
function drawPaint(a){const el=$('#paint');el.hidden=mode!=='viewer'||realOn||vulOn;if(el.hidden)return;const cur=paintOf(a),L=PAINT.list.map((p,i)=>[i,p.n]);if(own(a))L.unshift([-1,'Real']);
  el.innerHTML=`<span id="paintT">Paint it!</span>${L.map(([i,n])=>`<button type="button" class="sw${i<0?' sw-real':''}" data-pt="${i}" aria-pressed="${i===cur}" aria-label="${i<0?'Real colours':n}" title="${i<0?'Real colours':n}"${i<0?'':` style="--c:${PAINT.list[i].c};--a:${i===6?PAINT.list[a.id%6].c:PAINT.list[i].a}"`}>${i<0?'Real':''}</button>`).join('')}`}
$('#paint').addEventListener('click',e=>{const b=e.target.closest('[data-pt]');if(!b)return;const a=byId(sel);painted[a.id]=+b.dataset.pt;models.forEach(g=>PAINT.set(g.userData.inner,painted[a.id]));drawPaint(a);shape([a]);$('#credit').innerHTML=creditOf(a);$(`#paint [data-pt="${b.dataset.pt}"]`).focus();say(b.getAttribute('aria-label'))});
let refTags=[];const dropTags=()=>{$$('#view .lbl').forEach(e=>e.remove());refTags=[]};
function clear(){dropTags();scene.remove(world);world.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose()});world=new T.Group();scene.add(world);models=[];pads=[];anim=null;orb.go=null;hsClear()}
function make(a,k){const m=hasFG(a)?buildFG(a):buildAircraft(a);PAINT.fit(m,a);PAINT.set(m,paintOf(a));LOOK.cast(m);m.scale.setScalar(k);const box=new T.Box3().setFromObject(m);m.position.y=-box.min.y;
  const g=new T.Group();g.rotation.order='YXZ';g.add(m);g.userData=m.userData;g.userData.inner=m;g.userData.a=a;m.userData.gear.visible=mode==='simulate'||gearOn||fixedGear(a);if(vulOn)vul(g,true);
  if(mode==='simulate'||mode==='compare'){const i=models.length%3,d=document.createElement(mode==='compare'?'button':'div');d.className='lbl';d.style.background=SLOT[i];
    if(mode==='compare'){d.type='button';d.dataset.i=models.length;d.setAttribute('aria-label',`Zoom in on ${a.name}`)}
    view.append(d);g.userData.tag=d;g.userData.lift=mode==='compare'?(box.max.y-box.min.y)+.5:a.len*k*.22+.6}models.push(g);return g}
const fadeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,'rgba(214,222,233,1)');g.addColorStop(.5,'rgba(224,231,240,.85)');g.addColorStop(1,'rgba(238,243,249,0)');x.fillStyle=g;x.fillRect(0,0,256,256);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t})();
function studio(r){const fl=new T.Mesh(new T.CircleGeometry(r,64),new T.MeshBasicMaterial({map:fadeTex,transparent:true,depthWrite:false,toneMapped:false}));fl.rotation.x=-Math.PI/2;fl.userData.noLin=1;fl.renderOrder=-1;world.add(fl);
  const sh=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.ShadowMaterial({opacity:.28}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;sh.receiveShadow=true;world.add(sh);
  const ring=new T.Mesh(new T.RingGeometry(r*.33,r*.335,96),new T.MeshBasicMaterial({color:0xc9d3e0,transparent:true,opacity:.8,toneMapped:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.01;world.add(ring)}
function ground(size=60){const gr=new T.Mesh(new T.CircleGeometry(size,64),new T.MeshStandardMaterial({color:0xa6c78f,roughness:1}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;world.add(gr);
  const far=new T.Mesh(new T.CircleGeometry(1500,48),gr.material);far.rotation.x=-Math.PI/2;far.position.y=-.05;world.add(far);
  if(size<=60){const pad=new T.Mesh(new T.CircleGeometry(size*.32,64),new T.MeshStandardMaterial({color:0xe9ecef,roughness:.9}));pad.receiveShadow=true;pad.rotation.x=-Math.PI/2;pad.position.y=.01;world.add(pad)}}
const cloudM=new T.MeshStandardMaterial({color:0xffffff,roughness:1,emissive:0xffffff,emissiveIntensity:.35,envMapIntensity:.4});
function clouds(n,spread,y0,sz,band=0){for(let i=0;i<n;i++){const c=new T.Group(),r=sz*(.7+Math.random()*.6);for(let j=0;j<5;j++){const s=new T.Mesh(new T.SphereGeometry(r*(.6+Math.random()*.5),12,9),cloudM);s.position.set((j-2)*r*.8,Math.random()*r*.4,(Math.random()-.5)*r);c.add(s)}
  let z=(Math.random()-.5)*spread;if(Math.abs(z)<band)z=Math.sign(z||1)*(band+Math.random()*band);c.position.set((Math.random()-.5)*spread,y0+Math.random()*y0*.6,z);world.add(c)}}
const VC={engine:0xff2a1a,fuel:0xffa020,cockpit:0x5dff8a,tail:0x40a8ff,sensor:0xc070ff};
function vul(g,on){const P=g.userData.parts;LOOK.fix(g);
  g.traverse(o=>{if(!o.isMesh||o.userData.noVul)return;if(!o.userData.m0)o.userData.m0=o.material;
    if(!on){o.material=o.userData.m0;if(o.userData.hid)o.visible=false;return}
    o.material=o.userData.m0.clone();o.material.transparent=true;o.material.opacity=.28;o.material.depthWrite=false});
  if(!on)return;
  Object.entries(P).forEach(([k,arr])=>arr.forEach(o=>{if(!o.visible){o.visible=true;o.userData.hid=1}
    o.material=o.userData.m0.clone();o.material.color.copy(LOOK.col(VC[k]));o.material.emissive=LOOK.col(VC[k]);o.material.emissiveIntensity=.45;o.material.transparent=k==='fuel';o.material.opacity=k==='fuel'?.55:1;o.material.depthWrite=k!=='fuel';o.userData.pulse=k==='engine'||k==='cockpit'}));}
function legend(){$('#legend').innerHTML=vulOn?Object.entries({engine:'Engines: hot, heat-seeking missiles chase them',fuel:'Fuel tanks',cockpit:'Cockpit',tail:'Steering parts (tail and flaps)',sensor:'Radar and sensors'}).map(([k,v])=>`<span><i style="color:#${VC[k].toString(16).padStart(6,'0')}">●</i> ${v}</span>`).join(''):''}
function hud(t,s){$('#ttl').textContent=t;$('#sub').textContent=s}

/* ---------- viewer ---------- */
let ver=0;const later=(L,f)=>{const v=++ver;realOn=mode!=='simulate'&&realOn&&loaded(L);if(!realOn){const g=f;load.go=false;f=()=>{g();setTimeout(()=>{if(v!==ver||mode==='simulate'||mode==='home')return;load.go=true;showReal(cur())},700)}}anim=null;dropTags();hsClear();
  if(mode!=='simulate'&&realOn){$('#busy').hidden=true;f();return} // canvas hidden behind the Sketchfab viewer: nothing to download yet
  if(L.some(a=>modelKey(a)&&!hasFG(a)))$('#busy').hidden=false;needFG(L).then(()=>{if(v!==ver)return;$('#busy').hidden=true;f()})};
function showViewer(){const a=byId(sel),r=real(a);$('#bTake').hidden=$('#bFight').hidden=!r;later([a],()=>viewerScene(a));showInfo(a)}
const shape=L=>{const el=$('#shape'),st=L.filter(borrowed),bad=L.filter(badFG);el.hidden=!(st.length||bad.length)||realOn||mode==='simulate';
  el.textContent=!st.length?'':st.length===1&&L.length===1?`Look-alike: we don’t have this exact plane in 3D yet, so here is a similar one, the ${stand(st[0])}.`:`Look-alike${st.length>1?'s':''} shown for ${st.map(a=>a.name).join(' and ')}.`;
  if(bad.length)el.textContent+=` The 3D model${bad.length>1?'s':''} of ${bad.map(a=>a.name).join(' and ')} could not load, so you see ${bad.length>1?'simple shapes':'a simple shape'}.`;
  const sw=L.filter(folded);if(mode==='compare'&&sw.length&&!realOn){el.hidden=false;el.textContent+=` The wings of the ${sw.map(a=>a.name).join(' and ')} can swing. Here they are folded back.`}};
function viewerScene(a){clear();shape([a]);$('#credit').innerHTML=creditOf(a);const k=10/Math.max(a.len,a.span);studio(30);const g=make(a,k);world.add(g);shadowR=9;
  orb.tgt.set(0,1.1,0);orb.d=orb.d0=17;orb.ph=1.22;orb.th=.9;hotspots(g,a);gearHint();lamps(g)}
function showInfo(a){hud(a.name,lede(a));drawPaint(a);
  const sp=[['spark','Made by',a.maker],['clock','Status',ST[a.status]],['ruler','Length',fmt(a.len,1)+' m'],['wings','Wingspan',fmt(a.span,1)+' m'],['weight','Max takeoff',fmt(a.mtow,1)+' t'],['speed','Top speed',fmt(a.speed)+' km/h'],['mach','Mach (at 11 km)',(a.speed/1062).toFixed(2)],['globe','Range',fmt(a.range)+' km'],['up','Ceiling',fmt(a.ceil,1)+' km'],['engine','Engines',a.eng],['pilot','Crew',a.crew||'Uncrewed'],['people','Passengers',a.pax||'–']];
  if(isMil(a))sp.push(['radar','Radar range',a.radar?a.radar+' km':'None'],['target','Longest air-to-air missile',a.bvr?a.bvr+' km':'None'],['swirl','Agility',a.agil+' / 10'],['ghost','Radar size (RCS)',a.rcs+' m²'],['shield','Jamming (EW)',a.ew+' / 10']);
  showReal([a]);$('#credit').innerHTML=creditOf(a);if(showInfo.id!==a.id){showInfo.id=a.id;dyk(a);lookGuess(a);explore(a)}else{drawDyk();drawGuess(a)}
  const n=ppl(a),few=[['ruler','How long',fmt(a.len,1)+' m'],['speed','Top speed',fmt(a.speed)+' km/h'],['people','People on board',n||'None'],['cake',a.year>YEAR?'First flight planned':'First flight',a.year]];
  const draw=(el,L)=>$(el).innerHTML=L.map(([i,k,v])=>`<div><span>${ic(i)}${k}</span><b>${esc(v)}</b></div>`).join('');draw('#specs',few);draw('#specsAll',sp);renderList()}
const isMil=a=>!/Airliner|Regional|Business|General|Historic/.test(a.cat);
$('#bAdd').onclick=()=>{if(!cmp.includes(sel))cmp.push(sel);if(cmp.length>3)cmp.shift();go('compare')};
// the red safety cover flips up first, like on a real cockpit switch
$('#bTake').onclick=()=>{const b=$('#bTake');if(!real(byId(sel))||b.classList.contains('open'))return;b.classList.add('open');const at=sel;setTimeout(()=>{b.classList.remove('open');if(mode==='viewer'&&sel===at)flyIt()},reduce?0:420)};
const flyIt=()=>{$('#sa').dataset.set=$('#sb').dataset.set=1;$('#sa').value=sel;$('#sb').value=A.findIndex(a=>a.name==='Boeing 737-800');$('#sc').value='takeoff';go('simulate')};
$('#bFight').onclick=()=>{if(!real(byId(sel)))return;$('#sa').dataset.set=$('#sb').dataset.set=1;$('#sa').value=sel;const ob=byId(+$('#sb').value);if(+$('#sb').value===sel||!ob||!armed(ob)){const pick=['Su-57 Felon','F-22 Raptor','Eurofighter Typhoon'].map(n=>A.find(a=>a.name===n)).find(a=>a&&a.id!==sel);$('#sb').value=pick.id}$('#sc').value='dogfight';go('simulate')};

/* ---------- curiosity: hidden things on the model, did-you-know bubbles, guess first, explore next ---------- */
const isProp=a=>a.cat!=='Helicopter'&&/^(ww2|ww2b|tp4|tilt|uav|tu95|prop2|tp|prop1|biplane)$/.test(a.shape)&&!/Me 262|RQ-4/.test(a.name);
const heli=a=>a.cat==='Helicopter';
const busN=m=>{const x=m/12;return x<.75?'less than one school bus':x<1.25?'about one school bus':`about ${halfS(x)} school buses`};
const RANK={};['speed','len','span','mtow','range','ceil'].forEach(k=>{const s=[...A].sort((x,y)=>y[k]-x[k]);RANK[k]=new Map(s.map((a,i)=>[a.id,i+1]))});
const ppl=a=>(a.crew||0)+(a.pax||0);
function factsAll(a){const f=[],r=k=>RANK[k].get(a.id),N=A.length,mach=a.speed/1062,y=YEAR-a.year;
  if(r('speed')<=10)f.push(`It is one of the 10 fastest planes in this hangar: number ${r('speed')} of ${N}.`);
  if(mach>1.05)f.push(`It can fly faster than sound! At top speed it does Mach ${mach.toFixed(1)}, so it gets to you before its own noise does.`);
  else if(a.speed>110)f.push(`At top speed it is ${a.speed/110<2?'faster than':`${Math.round(a.speed/110)} times as fast as`} a cheetah, the fastest animal that runs.`);
  else f.push(`It flies slower than a cheetah can run: only about ${fmt(a.speed)} km/h.`);
  if(a.speed>200){const h=5570/a.speed;f.push(`At top speed it could cross the ocean from London to New York in ${h<1?Math.round(h*60)+' minutes':h.toFixed(1)+' hours'}${a.range<5570?', if it could carry enough fuel':''}.`)}
  if(r('len')<=10)f.push(`It is one of the 10 longest planes here: ${fmt(a.len,1)} m, that’s ${busN(a.len)} parked in a line.`);
  else f.push(`Nose to tail it is ${fmt(a.len,1)} m long: ${busN(a.len)}.`);
  if(!heli(a)){const c=a.span/28;f.push(c>=1.1?`Its wings are wider than ${c<1.6?'a basketball court is long':`${Math.floor(c)} basketball courts end to end`}: ${fmt(a.span,1)} m from tip to tip.`:`From one wingtip to the other it is ${fmt(a.span,1)} m. A basketball court is 28 m long.`)}
  else f.push(`Its spinning rotor blades make a circle ${fmt(a.span,1)} m wide. The blades are thin wings that go round and round.`);
  if(a.mtow>=150)f.push(`When it is full it weighs ${fmt(a.mtow)} tonnes: heavier than a blue whale, the biggest animal ever.`);
  else if(a.mtow>=6)f.push(`When it is full it weighs about as much as ${fmt(Math.round(a.mtow/6))} elephant${Math.round(a.mtow/6)===1?'':'s'}.`);
  else f.push(`It is light: even when full it weighs less than one elephant (${fmt(a.mtow,1)} tonnes).`);
  if(a.ceil>=20)f.push(`It can fly so high (${fmt(a.ceil,1)} km) that the sky above looks dark blue, almost black, and you can see the Earth curve.`);
  else if(a.ceil>8.85)f.push(`It can fly higher than the top of Mount Everest: up to ${fmt(a.ceil,1)} km.`);
  else if(a.ceil>0)f.push(`It flies lower than the top of Mount Everest: up to ${fmt(a.ceil*1000)} m.`);
  if(a.range>=40075/4)f.push(`Without stopping it can fly ${fmt(a.range)} km: ${a.range>=40075/2?'half':'a quarter of'} the way around the whole Earth.`);
  if(a.pax>=60)f.push(`It can carry ${fmt(a.pax)} passengers: about ${fmt(Math.round(a.pax/30))} whole school classes.`);
  if(a.crew===0)f.push('Nobody is on board! Pilots fly it by remote control from the ground, sometimes from the other side of the world.');
  if(a.status==='P')f.push(`It isn’t finished yet: engineers in ${a.country} are still building and testing it.`);
  else if(a.name==='Wright Flyer')f.push(`It was the first plane ever to fly with a pilot, in ${a.year}. Only one was built, and that day it flew just four times.`);
  else if(a.year<1950)f.push(`It first flew in ${a.year}, ${y} years ago. Your great-grandparents might have seen one in the sky!`);
  else f.push(`It first flew in ${a.year}, ${y===0?'this year':y===1?'1 year ago':y+' years ago'}.`);
  if(a.rcs&&a.rcs<.01)f.push('It is a stealth plane: on radar it looks no bigger than a marble, even though it is as big as a bus.');
  if(heli(a))f.push('Helicopters can fly backwards and sideways, and stop still in the air. That is called hovering.');
  if(isProp(a))f.push(`It uses propellers: spinning blades that ${/^(biplane|uav)$/.test(a.shape)?'push it from behind':'pull it through the air'} like a big fan.`);
  else if(!heli(a)&&a.eng)f.push(a.eng===1?'It has one jet engine. It sucks in air, squeezes it, burns fuel and blasts it out the back.':`It has ${a.eng} jet engines. Each one sucks in air, squeezes it, burns fuel and blasts it out the back.`);
  return f}
/* did you know: a card on the page, never on top of the plane */
let dykI=0,dykL=[];
function dyk(a){dykL=factsAll(a);dykI=0;drawDyk()}
const say=t=>{const l=$('#live');l.textContent='';setTimeout(()=>l.textContent=t,60)};
function drawDyk(){const el=$('#dyk');if(!el)return;if(!dykL.length||mode!=='viewer'){el.hidden=true;return}el.hidden=false;
  el.innerHTML=`<h2 class="eyebrow">${ic('bulb','ico ico-sm')}Did you know?</h2><p>${esc(dykL[dykI%dykL.length])}</p><button type="button" class="btn btn-secondary btn-sm" id="dykN">Another fact${ic('right','ico ico-sm')}</button>`;
  $('#dykN').onclick=()=>{dykI++;drawDyk();say(dykL[dykI%dykL.length]);$('#dykN').focus()}}
/* hidden things: tap the glowing dots on the model */
let HS=[],hsFound=new Set(),hsT=0;const ray=new T.Raycaster();
function hsClear(){HS.forEach(h=>h.el.remove());HS=[];const p=$('#hsPop');if(p)p.hidden=true;const c=$('#hsCount');if(c)c.hidden=true}
const FIXED=/^(Cessna 172 Skyhawk|AH-64E Apache|UH-60 Black Hawk|Bayraktar TB2)$/;
const civil0=a=>/Airliner|Regional|Business|General/.test(a.cat);
function hsInfo(k,a){const n=a.eng,s=n===1?'':'s',crew=a.crew,it=heli(a)?'helicopter':'plane';
  if(k==='cockpit'&&a.name==='Wright Flyer')return['The pilot lay down here!','There was no cockpit at all: the pilot lay flat on the bottom wing, out in the wind, and steered by moving his hips.'];
  if(k==='cockpit'&&crew>2&&!a.pax)return[`${crew} crew on board`,`The pilots sit behind the front windows. The other ${crew-2} crew work in the cabin behind them.`];
  if(k==='cockpit'&&civil0(a)&&!a.pax)return['The pilot sits up front','The pilot flies from the cockpit, looking out through the front windows.'];
  if(k==='cockpit'&&/^X-59/.test(a.name))return['A pilot with no front window','The nose is so long that the pilot cannot see past it. A camera and a screen show what is ahead.'];
  if(k==='cockpit'&&crew>0&&!a.pax&&!heli(a)&&/Bomber|Transport|Tanker|AEW/.test(a.cat))return[crew===1?'One pilot sits here':`${crew} crew sit up front`,'The pilots sit behind the front windows and fly the plane from there.'];
  if(k==='cockpit')return crew===0?['No pilot in here!','This is where its cameras and computers sit. People fly it by remote control from the ground.']:
    [crew===1?'One pilot sits here':`${crew} crew sit up front`,a.pax?`The pilots fly from the cockpit at the front. Behind them, up to ${fmt(a.pax)} passengers ride in the cabin.`:heli(a)?'The pilots sit behind the big front windows so they can see the ground below while they hover.':`The pilot${crew>1?'s':''} sit${crew>1?'':'s'} under the clear canopy, which gives a view all around, even behind.`];
  if(k==='engine')return heli(a)?[`${n} engine${s}`,'The engines turn the big rotor on top. Its blades are thin wings that spin round and round to lift the helicopter.']:
    isProp(a)?[`${n} engine${s} and propeller${s}`,`The engine${s} spin${n===1?'s':''} the propeller${s}, which ${/^(biplane|uav)$/.test(a.shape)?`push${n===1?'es':''} the plane from behind`:`pull${n===1?'s':''} the plane through the air`} like a giant fan.`]:
    [`${n} jet engine${s}`,`A jet engine sucks air in at the front, squeezes it, burns fuel in it and blasts it out of the back. That push moves the plane forward.${FIGHTS&&isMil(a)?' The hot exhaust is what heat-seeking missiles follow.':''}`];
  if(k==='tail'&&a.name==='Ka-52 Alligator')return['A tail with no rotor','The real Ka-52 has no tail rotor. It has two big rotors, one above the other, that turn opposite ways, so it does not spin round.'+(borrowed(a)?' This look-alike has a little rotor on its tail.':'')];
  if(k==='tail'&&modelKey(a)==='b2')return['Look, no tail!',`This kind of plane is one big wing. Flaps along the back edge of the wing steer it.${a.name==='JetZero Z4'?' The real Z4 also has two small fins at the back.':''}`];
  if(k==='tail'&&a.name==='J-36 (6th gen)')return['The real one has no tail','Flaps on the edge of its wings steer it.'+(borrowed(a)?' This look-alike still has tail fins.':'')];
  if(k==='wing'&&a.shape==='sw')return['Wings that can swing!',`These wings move. Spread wide (${fmt(a.span,1)} m) they help at takeoff and landing. Folded back they help the plane go fast.${folded(a)?' Here they are folded back.':borrowed(a)?` This look-alike, the ${borrowed(a)}, has wings that stay still.`:''}`];
  if(k==='tail'&&(/^(d|cd|stc|concorde)$/.test(a.shape)&&a.name!=='Boom Overture'||a.name==='Avro Vulcan'))return['The tail fin','The tail fin keeps the plane flying straight and helps it turn left and right. There is no flat tail at the back: flaps on the wings, or little wings near the nose, point the nose up and down.'];
  if(k==='tail')return heli(a)?['The tail rotor','Without this little rotor, the helicopter body would spin round the opposite way to the big rotor. It also steers left and right.']:
    ['The tail','The tail keeps the plane flying straight, like the feathers on an arrow. Its moving flaps point the nose up and down and left and right.'];
  if(k==='wing')return heli(a)?['The rotor blades',`The blades spin about ${a.span>15?'4 to 5':'5 to 6'} times every second. Their circle is ${fmt(a.span,1)} m wide: ${busN(a.span)}.`]:
    ['The wings',`As the plane rushes forward, the curved wings push air down and the air pushes the wings up: that is lift.${a.cat==='Historic'||a.shape==='biplane'?'':' Wings also hold most of the fuel.'} Tip to tip: ${fmt(a.span,1)} m, ${busN(a.span)}.`];
  if(k==='sensor'&&/AEW/.test(a.cat))return['A giant radar on its back',`This plane is a flying lookout. Its big radar sends out radio waves and listens for the echoes, and can spot other planes up to ${fmt(a.radar)} km away.`];
  if(k==='sensor'&&/^AH-64/.test(a.name))return['Radar on top of the rotor',`The round dome above the big rotor hides a radar. The helicopter can peek over a hill with just the dome showing, and spot things up to ${fmt(a.radar)} km away.`];
  if(k==='sensor')return['Radar in the nose',`The radar sends out invisible radio waves and listens for the echoes, a bit like a bat. It can spot other planes up to ${fmt(a.radar)} km away.`];
  if(k==='gear')return FIXED.test(a.name)?['Landing gear',`These wheels carry the whole ${it} on the ground and stay down all the time, even in the air.`]:['Landing gear',`The wheels carry the whole ${it} on the ground, ${fmt(a.mtow,1)} tonnes when full. After takeoff they fold away inside so the air flows smoothly.${real(a)?' Watch them tuck up in Play!':''}`];
  return['','']}
const HSI={cockpit:'pilot',engine:'engine',tail:'tail',wing:'wings',sensor:'radar',gear:'wheel'};
function hotspots(g,a){hsClear();if(mode!=='viewer')return;g.updateMatrixWorld(true);
  const P=g.userData.parts,all=new T.Box3().setFromObject(g),S=all.getSize(new T.Vector3()),C=all.getCenter(new T.Vector3());
  const boxOf=arr=>{const b=new T.Box3();arr.forEach(o=>{if(!o.geometry)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))});return b.isEmpty()?null:b};
  const meshes=k=>(P[k]||[]).filter(o=>o.isMesh),pts=[];
  const add=(k,v)=>{if(v)pts.push([k,v])};
  {const b=boxOf(meshes('cockpit'));add('cockpit',b&&b.getCenter(new T.Vector3()))}
  {const b=boxOf(meshes('engine'));if(b){const c=b.getCenter(new T.Vector3()),w=b.max.z-b.min.z;if(w>S.z*.25)c.z=b.max.z-Math.min(w*.12,S.x*.06);add('engine',c)}}
  {const b=boxOf(meshes('tail'));add('tail',b?b.getCenter(new T.Vector3()):new T.Vector3(all.min.x+S.x*.07,all.min.y+S.y*(modelKey(a)==='b2'?.5:.75),C.z))}
  add('wing',heli(a)?new T.Vector3(C.x,all.max.y-S.y*.02,C.z+S.z*.3):new T.Vector3(C.x-S.x*.06,C.y,all.max.z-S.z*.18));
  if(a.radar>0){const b=/^AH-64/.test(a.name)?null:boxOf(meshes('sensor'));add('sensor',/^AH-64/.test(a.name)?new T.Vector3(C.x+S.x*.02,all.max.y-S.y*.03,C.z):b?b.getCenter(new T.Vector3()):new T.Vector3(all.max.x-S.x*.04,C.y,C.z))}
  if(a.name!=='Wright Flyer'&&g.userData.gear&&g.userData.gear.children.length){const b=new T.Box3().setFromObject(g.userData.gear);if(!b.isEmpty()){const c=b.getCenter(new T.Vector3());c.y=b.min.y+(b.max.y-b.min.y)*.35;add('gear',c)}}
  const gearSet=new Set();if(g.userData.gear)g.userData.gear.traverse(o=>gearSet.add(o));
  const vis=[];g.traverse(o=>{if(!o.isMesh)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break}if(v&&!(o.material&&o.material.transparent))vis.push(o)});
  pts.forEach(([k,p])=>{let[t,x]=hsInfo(k,a);const sb=borrowed(a)&&A.find(z=>z.name===stand(a));if(k==='engine'&&sb&&sb.eng!==a.eng)x+=` The real ${a.name} has ${a.eng}. This look-alike has ${sb.eng}.`;if(!t)return;const el=document.createElement('button');el.type='button';el.className='hs'+(hsFound.has(a.id+k)?' found':'');el.dataset.k=k;
    const fd=hsFound.has(a.id+k);el.setAttribute('aria-label',`${fd?'Secret found':'Secret'}: ${t}`);el.innerHTML=ic(fd?'check':'plus','ico');view.append(el);HS.push({k,p,el,t,x,a,vis,all:vis,gear:gearSet})});
  hsCountDraw(a)}
function hsCountDraw(a){const c=$('#hsCount');if(!c||!HS.length){if(c)c.hidden=true;return}const n=HS.filter(h=>hsFound.has(a.id+h.k)).length;c.hidden=!n;
  c.innerHTML=n===HS.length?`${ic('trophy','ico ico-sm')}You found all ${n} secrets!`:`${ic('search','ico ico-sm')}Secrets found: <b>${n}</b> of ${HS.length}`;c.classList.toggle('done',n===HS.length)}
function hsMove(t){if(!HS.length)return;const W=view.clientWidth,H=view.clientHeight,v=new T.Vector3(),off=vulOn||realOn;
  const chk=t-hsT>.25;if(chk)hsT=t;
  HS.forEach(h=>{if(off||h.off){h.el.hidden=true;return}v.copy(h.p).project(cam);const hide=v.z>1||Math.abs(v.x)>.98||Math.abs(v.y)>.96;h.el.hidden=hide;if(hide)return;
    h.sx=(v.x+1)/2*W;h.sy=(1-v.y)/2*H;h.el.style.transform=`translate(${h.sx}px,${h.sy}px) translate(-50%,-50%)`;
    if(chk){const d=cam.position.distanceTo(h.p);ray.set(cam.position,h.p.clone().sub(cam.position).normalize());ray.far=d;const hit=ray.intersectObjects(h.vis,false)[0];h.el.classList.toggle('behind',!!hit&&hit.distance<d-Math.max(.25,d*.025))}});
  const p=$('#hsPop');if(p&&!p.hidden&&p._h){const h=p._h;if(h.el.hidden){p.hidden=true;return}const ph=p.offsetHeight,pw=p.offsetWidth,top=h.sy+26+ph<=H-6?h.sy+26:h.sy-26-ph>=6?h.sy-26-ph:Math.max(6,H-ph-6);p.style.transform=`translate(${Math.round(Math.min(Math.max(h.sx-pw/2,8),W-pw-8))}px,${Math.round(top)}px)`}}
view.addEventListener('click',e=>{const b=e.target.closest('.hs');const p=$('#hsPop');if(!b){if(p&&!e.target.closest('#hsPop'))p.hidden=true;return}
  const h=HS.find(x=>x.el===b);if(!h)return;setSpin(false);hsFound.add(h.a.id+h.k);b.classList.add('found');b.innerHTML=ic('check','ico');b.setAttribute('aria-label',`Secret found: ${h.t}`);
  p.innerHTML=`<b>${esc(h.t)}</b><p>${esc(h.x)}</p><button type="button" class="btn btn-secondary btn-sm" id="hsX">Got it</button>`;p.hidden=false;p._h=h;hsMove(clock.getElapsedTime());
  $('#hsX').onclick=()=>{p.hidden=true;b.focus()};$('#hsX').focus();hsCountDraw(h.a)});
view.addEventListener('keydown',e=>{if(e.key==='Escape'){const p=$('#hsPop');if(p&&!p.hidden){p.hidden=true;if(p._h)p._h.el.focus()}}});
/* guess first: one question at a time, multiple choice */
const GQ=[
 {q:'How long do you think it is?',o:['Shorter than a school bus','1 to 3 school buses','3 to 6 school buses','More than 6 school buses'],a:a=>a.len<9?0:a.len<36?1:a.len<72?2:3,say:a=>`It is ${fmt(a.len,1)} m long: ${busN(a.len)}.`},
 {q:'How fast can it fly?',o:['About as fast as a car','Faster than a racing car','Almost as fast as sound','Faster than sound!'],a:a=>a.speed<=200?0:a.speed<850?1:a.speed<=1110?2:3,say:a=>`Its top speed is ${fmt(a.speed)} km/h. A car on the motorway goes about 120 km/h, a racing car about 350 km/h and sound about 1,100 km/h up high.`},
 {q:'How many people can ride in it?',o:['Nobody: it is flown from the ground','1 or 2','3 to 50','More than 50'],a:a=>{const n=ppl(a);return n===0?0:n<=2?1:n<=50?2:3},say:a=>{const n=ppl(a);return n?`It carries ${fmt(n)} ${n===1?'person':'people'}${a.pax?`: ${a.crew} crew and ${fmt(a.pax)} passengers`:''}.`:'Nobody rides in it: it is flown by remote control.'}},
 {q:'When did it first fly?',o:['Before 1950','1950 to 1989','1990 to 2019','2020 or later'],a:a=>a.year<1950?0:a.year<1990?1:a.year<2020?2:3,say:a=>a.year>YEAR?`It hasn’t flown yet: its first flight is planned for ${a.year}.`:`It first flew in ${a.year}.`},
 {q:'How heavy is it when it is full?',o:['Lighter than an elephant','1 to 10 elephants','10 to 100 elephants','More than 100 elephants'],a:a=>{const e=a.mtow/6;return e<1?0:e<10?1:e<100?2:3},say:a=>{const e=Math.round(a.mtow/6);return`It weighs up to ${fmt(a.mtow,1)} tonnes, like ${a.mtow<6?'less than one elephant':e===1?'1 elephant':fmt(e)+' elephants'}. One elephant is about 6 tonnes.`}},
 {q:'How high can it fly?',o:['Lower than a tall mountain','About as high as Mount Everest','Twice as high as Everest','Near the edge of space'],a:a=>a.ceil<7.5?0:a.ceil<13?1:a.ceil<20?2:3,say:a=>`It can fly up to ${a.ceil<1?fmt(a.ceil*1000)+' m':fmt(a.ceil,1)+' km'} high. Mount Everest is 8.85 km tall.`}];
let gqI=0,gqAns=null,gqScore=[0,0];
function lookGuess(a){gqAns=null;drawGuess(a)}
function drawGuess(a){const el=$('#lookGuess');if(!el)return;if(a.year>YEAR&&GQ[gqI%GQ.length].q.startsWith('When did'))gqI++;const g=GQ[gqI%GQ.length],ok=g.a(a);
  el.innerHTML=`<div class="lg-h"><i aria-hidden="true">${ic('bulb')}</i><div><span class="eyebrow">Guess first</span><h2 id="lgQ" tabindex="-1">${g.q}</h2></div>${gqScore[1]?`<span class="lg-s">${gqScore[0]} of ${gqScore[1]} right</span>`:''}</div>
    <div class="lg-o" role="group" aria-labelledby="lgQ">${g.o.map((o,i)=>`<button type="button" class="lg-b${gqAns==null?'':i===ok?' ok':i===gqAns?' no':''}" data-o="${i}"${gqAns==null?'':' disabled'}>${esc(o)}${gqAns!=null&&i===ok?ic('trophy','ico ico-sm'):''}</button>`).join('')}</div>
    ${gqAns==null?'':`<p class="lg-fb ${gqAns===ok?'ok':'no'}"><b>${gqAns===ok?'Yes, well done!':'Not quite!'}</b> ${esc(g.say(a))}</p><button type="button" class="btn btn-secondary btn-sm" id="lgNext">Ask me another${ic('right','ico ico-sm')}</button>`}`;
  el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{gqAns=+b.dataset.o;gqScore[1]++;if(gqAns===ok)gqScore[0]++;drawGuess(a);say(`${gqAns===ok?'Yes, well done!':'Not quite!'} ${g.say(a)}`);$('#lgNext').focus()});
  const n=$('#lgNext');if(n)n.onclick=()=>{gqI++;gqAns=null;drawGuess(a);$('#lgQ').focus()}}
/* explore next: one step to a faster, bigger, older plane, or a cousin */
function explore(a){const el=$('#explore');if(!el)return;const o=A.filter(x=>x.id!==a.id),pickMin=(L,f)=>L.sort((x,y)=>f(x)-f(y))[0];
  const S=[['Faster than this',pickMin(o.filter(x=>x.speed>a.speed),x=>x.speed),x=>`${fmt(x.speed)} km/h`],['Heavier than this',pickMin(o.filter(x=>x.mtow>a.mtow),x=>x.mtow),x=>`${fmt(x.mtow,1)} tonnes`],
    ['Older than this',pickMin(o.filter(x=>x.year<a.year&&x.year<=YEAR),x=>-x.year),x=>`first flew ${x.year}`],['Same kind of plane',o.filter(x=>x.cat===a.cat).sort((x,y)=>Math.abs(x.year-a.year)-Math.abs(y.year-a.year))[0],x=>kindOf(x)],
    ['Also from '+a.country,o.filter(x=>x.country===a.country&&x.cat!==a.cat)[0],x=>kindOf(x)]].filter(s=>s[1]).slice(0,4);
  el.innerHTML=`<div class="section-head"><div><h2 class="h3">Where next?</h2></div></div><div class="ex">${S.map(([l,x,st])=>`<div class="ex-i"><span class="ex-l">${esc(l)}</span>${card(x,null,st(x))}</div>`).join('')}</div>`}
$('#explore').addEventListener('click',e=>{const c=e.target.closest('.pcard[data-id]');if(c)openPlane(byId(+c.dataset.id))});

/* ---------- compare ---------- */
function syncCmp(){$$('.cs').forEach((s,i)=>s.value=cmp[i]??'')}
$$('.cs').forEach((s,i)=>s.addEventListener('change',()=>{cmp=$$('.cs').map(x=>x.value).filter(v=>v!=='').map(Number);showCompare();renderList()}));
const MET=[['Length','len','m',1],['Wingspan','span','m',1],['Max takeoff weight','mtow','t',1],['Top speed','speed','km/h'],['Range','range','km'],['Service ceiling','ceil','km',1],['Passengers','pax',''],['First flight','year',''],
  ['Agility','agil','/10'],['Radar range','radar','km'],['Air-to-air missile reach','bvr','km'],['Stealth (from radar cross-section)',stealthScore,'/10',1],['Electronic warfare','ew','/10']];
function showCompare(){if(cmp.length<1){cmp=[sel]}const L=cmp.map(byId);later(L,()=>compareScene(L));compareInfo(L)}
/* parked side by side on one apron, all to the same scale, with a school bus and a grown-up for size.
   Dragging sideways turns every plane at once (they stay in their parking spots). */
let pads=[];
const flat=c=>new T.MeshStandardMaterial({color:c,roughness:.6,metalness:.05});
function bus(){const g=new T.Group(),y=flat(0xF6B73C),dk=flat(0x1f2937),gl=new T.MeshStandardMaterial({color:0x9fc3ea,roughness:.15,metalness:.3});
  const b=new T.Mesh(new T.BoxGeometry(12,2.6,2.5),y);b.position.y=1.85;g.add(b);
  const st=new T.Mesh(new T.BoxGeometry(12.02,.18,2.52),dk);st.position.y=1.2;g.add(st);
  for(let i=0;i<6;i++){const w=new T.Mesh(new T.BoxGeometry(1.25,.8,2.54),gl);w.position.set(-4.6+i*1.65,2.45,0);g.add(w)}
  const ws=new T.Mesh(new T.BoxGeometry(.06,1,2.2),gl);ws.position.set(6.01,2.4,0);g.add(ws);
  [-3.6,4].forEach(x=>[-1.1,1.1].forEach(z=>{const w=new T.Mesh(new T.CylinderGeometry(.5,.5,.35,20),dk);w.rotation.x=Math.PI/2;w.position.set(x,.5,z);g.add(w)}));return g}
function person(){const g=new T.Group(),sk=flat(0xE0A877),sh=flat(0x1F6AD0),tr=flat(0x334155);
  const h=new T.Mesh(new T.SphereGeometry(.12,16,12),sk);h.position.y=1.66;g.add(h);
  const t=new T.Mesh(new T.CylinderGeometry(.17,.2,.62,14),sh);t.position.y=1.24;g.add(t);
  [-.1,.1].forEach(z=>{const l=new T.Mesh(new T.CylinderGeometry(.075,.075,.9,10),tr);l.position.set(0,.45,z);g.add(l);
    const a=new T.Mesh(new T.CylinderGeometry(.05,.05,.6,8),sh);a.position.set(0,1.2,z*2.5);g.add(a)});return g}
function compareScene(L){clear();shape(L);$('#cmpcredit').innerHTML=L.map(creditOf).join('<br>');if(vulOn)setVul(true);pads=[];
  const M=Math.max(...L.map(a=>Math.max(a.len,a.span)),12),k=14/M,gap=Math.max(2.5,M*k*.12);
  // each plane needs a circle as wide as its longest side so it can turn without touching its neighbour
  const r=L.map(a=>Math.max(a.len,a.span)*k/2*1.04),ref=Math.max(13*k/2,1.2),all=[...r,ref];
  let z=0;const zs=all.map((x,i)=>{const at=z+x;z+=2*x+gap;return at});const mid=(z-gap)/2;
  L.forEach((a,i)=>{const g=make(a,k);g.position.z=mid-zs[i];world.add(g);
    const pad=new T.Mesh(new T.RingGeometry(r[i]*.97,r[i],128),new T.MeshBasicMaterial({color:SLOT[i],transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.set(0,.02,g.position.z);pad.userData.noVul=1;world.add(pad);pads.push(pad)});
  // the bus and a grown-up stand in the last spot, side on to the camera
  const sz=new T.Group();sz.position.z=mid-zs[L.length];const b=bus();b.scale.setScalar(k);b.rotation.y=Math.PI/2;b.position.x=-ref*.35;sz.add(b);
  const p=person();p.scale.setScalar(k);p.position.set(ref*.65,0,0);sz.add(p);LOOK.cast(sz);world.add(sz);
  const tg=document.createElement('div');tg.className='lbl ref';tg.innerHTML='<b>Bus and a grown-up</b><span>for size</span>';view.append(tg);
  refTags.push({el:tg,pos:new T.Vector3(0,3.4*k+.5,sz.position.z)});
  const span=z-gap,R=span/2+Math.max(...r);studio(Math.max(30,R*1.6));shadowR=Math.min(60,R*1.1);
  const tall=Math.max(...L.map(a=>a.len*k*.3),2);orb.tgt.set(0,tall*.42,0);orb.tgt0.copy(orb.tgt);
  orb.th=orb.th0=.04;orb.ph=orb.ph0=1.3;orb.yaw=YAW0;orb.d=orb.d0=Math.max(12,span*1.02+Math.max(...r)*.7);showReal(L);ezCaps(L);models.forEach(lamps)}
// tapping a plane's name tag flies the camera to it; Reset view goes back to the whole line-up
view.addEventListener('click',e=>{const b=e.target.closest('.lbl[data-i]');if(!b||mode!=='compare')return;const g=models[+b.dataset.i];if(!g||!g.isObject3D)return;
  const box=new T.Box3().setFromObject(g),c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());setSpin(false);orb.go={tgt:c,d:Math.max(4,Math.max(s.x,s.z,s.y*2)*1.7)}});
// winner glow: a short pulse on the winner's parking ring
function cheer(i){const p=pads[i];if(!p)return;p.userData.cheer=clock.getElapsedTime()}
function compareInfo(L){showReal(L);hud('Compare planes',L.length<2?'Pick one more plane.':realOn?'Drag each plane to spin it.':L.some(borrowed)?'Shown at their real length. Look-alikes are close, not exact. Drag to spin.':'These are their real sizes, side by side. Drag to spin them.');cmpSlots(L);tabs();board(L)}
function board(L){$('#bars').innerHTML=L.length<2?'<p class="note">Pick one more plane to compare.</p>':cmpTab==='pro'?pro(L):easy(L);$('#cmpcredit').innerHTML=L.map(creditOf).join('<br>');if(models.length===L.length&&models.every((g,i)=>g.userData.a===L[i]))ezCaps(L)}

/* ---------- simulation maths ---------- */
const SLOW={prop1:[100,300],ww2:[160,400],ww2b:[180,1100],biplane:[40,30],uav:[140,500],tp:[190,1300],prop2:[140,900],glider:[180,600],tu95:[300,2500],b52:[290,2900],concorde:[400,3400],sr:[390,1800]};
function takeoff(a){if(a.cat==='Helicopter')return{d:0,v:0,vert:1,t:12};
  if(/F-35B|Harrier|AV-8B/.test(a.name))return{d:150,v:150,t:7};if(/V-22/.test(a.name))return{d:0,v:0,vert:1,t:10};
  let v,d;if(SLOW[a.shape])[v,d]=SLOW[a.shape];
  else if(/Fighter|Interceptor|Attack|Trainer|Electronic|Drone|Experimental/.test(a.cat)){v=a.cat==='Drone'&&a.mtow<5?180:280;d=Math.min(1300,450*Math.pow(a.mtow/20,.6))}
  else{v=270;d=1900*Math.pow(a.mtow/80,.3);if(a.shape==='tp4')d*=.6}
  return{d:Math.round(d),v,t:+(2*d/(v/3.6)).toFixed(1)}}
const armed=a=>a.bvr>0||(/Fighter|Attack|Interceptor|Trainer|Helicopter/.test(a.cat)&&a.agil>=4);
function wvr(a){return a.agil+a.ew*.15+(a.crew>=2?.3:0)+(a.year>1960&&armed(a)?1.5:0)+Math.log10(a.speed)*.5+(a.cat==='Helicopter'?-3:0)}
function pDog(a,b){const ia=armed(a),ib=armed(b);if(!ia&&!ib)return null;
  if(ia&&!ib)return b.speed>a.speed*1.25?.55:.97;if(!ia&&ib)return a.speed>b.speed*1.25?.45:.03;
  return 1/(1+Math.exp(-(wvr(a)-wvr(b))*.7))}
const detect=(a,b)=>a.radar*Math.pow(b.rcs/5,.25);
function pk(a,b){let p=.55+.04*(a.ew-b.ew)-.02*(b.agil-6);if(b.rcs<.01)p*=.8;return Math.max(.12,Math.min(.85,p))}
function bvrSim(a,b,N=3000){const pd=pDog(a,b);if(pd==null)return null;
  const sA=Math.min(detect(a,b),a.bvr*.8),sB=Math.min(detect(b,a),b.bvr*.8);let wA=0,wB=0,dr=0,first={A:0,B:0};
  for(let n=0;n<N;n++){let aliveA=1,aliveB=1,mA=a.bvr?4:0,mB=b.bvr?4:0,nxA=sA,nxB=sB;const fly=[];
    for(let r=Math.max(sA,sB,30)+1;r>=0&&aliveA&&aliveB;r--){
      if(aliveA&&mA&&r<=nxA&&sA>0){fly.push({s:'A',at:r*.55});mA--;nxA=r-25;if(n===0&&!first.A)first.A=r}
      if(aliveB&&mB&&r<=nxB&&sB>0){fly.push({s:'B',at:r*.55});mB--;nxB=r-25;if(n===0&&!first.B)first.B=r}
      for(const m of fly)if(!m.done&&r<=m.at){m.done=1;if(m.s==='A'&&aliveB&&Math.random()<pk(a,b))aliveB=0;if(m.s==='B'&&aliveA&&Math.random()<pk(b,a))aliveA=0}
      if(r<=15&&aliveA&&aliveB){if(Math.random()<pd)aliveB=0;else aliveA=0}}
    if(!aliveB&&aliveA)wA++;else if(!aliveA&&aliveB)wB++;else dr++}
  return{pA:wA/N,pB:wB/N,pD:dr/N,sA,sB,dA:detect(a,b),dB:detect(b,a),first}}
function weak(a){const w=[];
  w.push(a.eng===1?'Single engine: one hit, bird strike or failure can end the flight.':`${a.eng} engines give redundancy, but every exposed engine is a hot infrared target.`);
  if(a.radar||isMil(a)){const d=Math.round(150*Math.pow(a.rcs/5,.25));w.push(a.rcs<.01?`Very low radar cross-section (~${a.rcs} m²): a typical fighter radar sees it only at ~${d} km. Stealth holds only with weapons carried inside.`:`Radar cross-section ~${a.rcs} m²: a typical fighter radar picks it up at ~${d} km.`)}
  if(isMil(a)&&!a.radar)w.push('No air-to-air radar of its own: depends on ground control, AWACS or eyesight.');
  if(isMil(a)&&!a.bvr&&armed(a))w.push('No long-range missiles: must close to visual range to fight, inside the enemy missile envelope.');
  if(a.agil<=3&&isMil(a))w.push('Low agility: cannot out-turn fighters or late-stage missiles; relies on escorts, speed or stealth.');
  if(a.agil>=9)w.push('Strong dogfighter, but hard turning bleeds energy and makes it a slow target afterwards.');
  if(a.crew===1&&a.cat==='Fighter')w.push('One pilot: high workload when flying, sensing and fighting at once.');
  if(a.crew===0)w.push('Uncrewed: vulnerable to jamming or loss of the control or satellite link.');
  if(a.cat==='Helicopter')w.push('Low and slow: exposed to shoulder-fired missiles, guns and a fragile '+(a.name==='Ka-52 Alligator'?'rotor hub.':'tail rotor or rotor hub.'));
  if(/Airliner|Regional|Transport|Tanker|AEW|Business/.test(a.cat))w.push('Large, slow and non-manoeuvring: defenceless against fighters or surface-to-air missiles without escort.');
  if(a.range<1500)w.push(`Short reach (~${fmt(a.range)} km): needs bases close to the fight or tanker support.`);
  if(a.speed>2000)w.push('Afterburner at high speed burns fuel very fast and lights up infrared sensors.');
  if(a.status==='P')w.push('Still in development: figures are targets, not proven in service.');
  return w}

/* ---------- simulation scenes ---------- */
const smokeM=new T.MeshBasicMaterial({color:0x777777,transparent:true,opacity:.5});
function boom(pos,size){const b=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:0xff7a20,transparent:true}));b.position.copy(pos);b.userData.boom={t:0,size};world.add(b);return b}
function missile(from,to,col){const m=new T.Mesh(new T.CylinderGeometry(.08,.08,1.2,6),new T.MeshBasicMaterial({color:col}));m.rotation.z=Math.PI/2;world.add(m);
  const geo=new T.BufferGeometry().setFromPoints([from.clone(),from.clone()]);const line=new T.Line(geo,new T.LineBasicMaterial({color:col,transparent:true,opacity:.7}));world.add(line);return{m,line,from:from.clone()}}
function runSim(){if(!FIGHTS)$('#sc').value='takeoff';setPause(false);const a=byId(+$('#sa').value),b=byId(+$('#sb').value),sc=$('#sc').value;if(a===b){$('#sb').value=REAL.find(x=>x.id!==a.id&&armed(x)).id;return runSim()}simSlots();renderList();showReal([a,b]);
  const cr=()=>$('#simcredit').innerHTML=[a,b].map(x=>badFG(x)?`${esc(x.name)}: simple shape made for this site.`:fgCredit(x)+inked(x)).join('<br>');cr();later([a,b],()=>{cr();simScene(a,b,sc)})}
function simScene(a,b,sc){if(sc!=='vul'&&vulOn)setVul(false);clear();setSpin(false);const out=$('#result');simWin=null;
  if(sc==='takeoff')simTakeoff(a,b,out);else if(sc==='vul')simVul(a,b,out);else if(sc==='dogfight')simDog(a,b,out);else simBvr(a,b,out);askGuess(a,b,sc)}
/* guess first: who will win? The animation waits at the start until the child picks */
let simWin=null,simAt=0,revealP=null;const guessed={};
function askGuess(a,b,sc){const box=$('#guess'),out=$('#result'),key=a.id+'-'+b.id+'-'+sc;revealP=null;out.classList.remove('veiled');delete out.dataset.wait;box.hidden=true;$('#gfb')&&$('#gfb').remove();
  if(simWin==null||!a||!b)return;if(guessed[key]!=null){feedback(a,b,guessed[key]);return}
  const verb={takeoff:'get into the air first',dogfight:'win the dogfight',bvr:'win the long-range fight'}[sc];setPause(true);out.classList.add('veiled');
  box.innerHTML=`<div class="g-card" role="dialog" aria-labelledby="gQ"><span class="eyebrow">Guess first</span><h2 id="gQ" tabindex="-1">Who do you think will ${verb}?</h2>
    <div class="g-o">${[a,b].map((x,i)=>`<button type="button" class="g-b" data-gi="${i}" style="--sc:${SLOT[i]}"><img alt="" src="${pic(x)}"><b>${esc(x.name)}</b></button>`).join('<span class="vs" aria-hidden="true">or</span>')}</div>
    <button type="button" class="g-skip" data-gi="-1">Skip, just play</button></div>`;box.hidden=false;
  box.onclick=e=>{const g=e.target.closest('[data-gi]');if(!g)return;const i=+g.dataset.gi;guessed[key]=i;box.hidden=true;t0=clock.getElapsedTime();setPause(false);$('#ttl').focus({preventScroll:true});
    // keep the answer hidden until the moment the winner wins, so the guess stays exciting
    if(i<0||reduce){out.classList.remove('veiled');feedback(a,b,i);return}out.dataset.wait=1;revealP={a,b,i}};
  setTimeout(()=>{if(!box.hidden)$('#gQ').focus({preventScroll:true})},50)}
function feedback(a,b,i){const out=$('#result');if(i<0||simWin==null)return;const p=document.createElement('p');p.id='gfb';const w=simWin?b:a;
  p.className='g-fb '+(i===simWin?'ok':'no');say(i===simWin?`You guessed right! ${w.name} wins this one.`:`Surprise! ${w.name} wins this one.`);p.innerHTML=i===simWin?`${ic('trophy','ico')}<span><b>You guessed right!</b> ${esc(w.name)} wins this one.</span>`:`${ic('bulb','ico')}<span><b>Surprise!</b> You picked ${esc((i?b:a).name)}, but ${esc(w.name)} wins this one. Read below to find out why.</span>`;out.prepend(p)}
$('#run').onclick=runSim;['#sa','#sb','#sc'].forEach(s=>$(s).addEventListener('change',runSim));

function odds(a,b,pA,pB,pD){return`<div class="odds">${pA>.001?`<div style="flex:${pA};background:${SLOT[0]}">${Math.round(pA*100)}% ${esc(a.name)}</div>`:''}${pD>.001?`<div style="flex:${pD};background:#56627A">${Math.round(pD*100)}% both shot down</div>`:''}${pB>.001?`<div style="flex:${pB};background:${SLOT[1]}">${Math.round(pB*100)}% ${esc(b.name)}</div>`:''}</div>`}

function simTakeoff(a,b,out){shadowR=26;const k=10/Math.max(a.len,b.len,20),ta=takeoff(a),tb=takeoff(b);
  const gr=new T.Mesh(new T.PlaneGeometry(6000*k+400,700),new T.MeshStandardMaterial({color:0xa6c78f,roughness:1}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;gr.position.set(1800*k-20,-.02,0);world.add(gr);clouds(14,500,45,9);
  const rw=new T.Mesh(new T.PlaneGeometry(3600*k,40),new T.MeshStandardMaterial({color:0x5b6470}));rw.rotation.x=-Math.PI/2;rw.position.x=1800*k-20;rw.receiveShadow=true;world.add(rw);
  for(let x=0;x<3600*k;x+=12){const d=new T.Mesh(new T.PlaneGeometry(5,.4),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));d.rotation.x=-Math.PI/2;d.position.set(x-20,.02,0);world.add(d)}
  const ga=make(a,k),gb=make(b,k);ga.position.set(-15,0,-9);gb.position.set(-15,0,9);world.add(ga,gb);
  const P=[[ga,ta],[gb,tb]];orb.tgt.set(0,2,0);orb.th=1.95;orb.ph=1.36;orb.d=orb.d0=34;t0=clock.getElapsedTime();
  hud('Takeoff race',`${a.name} vs ${b.name}`);
  const slow=Math.max(ta.t,tb.t),sp=Math.max(1,(slow+5)/25),LP=Math.max(30,slow+8); // slow, heavy planes play faster so the race fits
  anim=t=>{t*=sp;let cx=0;P.forEach(([g,s])=>{const m=g.userData.inner;
      if(s.vert){const h=Math.max(0,t-1)*3;g.position.y=Math.min(h,60);m.userData.gear.visible=h<=3;g.userData.spd=0;g.userData.alt=g.position.y/k}
      else{const acc=(s.v/3.6)**2/(2*s.d)||1,tr=s.t;let x,y=0,pitch=0;
        if(t<tr){x=.5*acc*t*t;m.userData.gear.visible=true}else{const dt=t-tr,vv=s.v/3.6;x=s.d+vv*dt*1.15;y=vv*dt*Math.sin(.17);pitch=Math.min(.22,dt*.25);if(dt>2)m.userData.gear.visible=false}
        g.position.x=-15+x*k;g.position.y=y*k;m.rotation.z=pitch;g.userData.spd=t<tr?acc*t*3.6:s.v*1.15;g.userData.alt=y}
      cx+=g.position.x/2});orb.tgt.x=cx;orb.tgt.y=Math.min(30,Math.max(ga.position.y,gb.position.y)/2+2);if(t>LP)t0=clock.getElapsedTime()};
  const win=ta.t===tb.t?null:ta.t<tb.t?a:b;simWin=win?(win===a?0:1):null;simAt=(Math.min(ta.t,tb.t)+1.5)/sp;
  out.innerHTML=`<div class="verdict">${ic('trophy')}${win?esc(win.name)+' gets airborne first':'Dead heat'}</div>
  <div class="bars">${[[a,ta,0],[b,tb,1]].map(([x,s,i])=>`<div class="bar"><h3>${esc(x.name)}</h3>
   <div class="r"><span>Ground roll</span><div class="t"><i style="width:${Math.max(1,s.d/Math.max(ta.d,tb.d,1)*100)}%;background:${SLOT[i]}"></i></div><span class="v">${s.vert?'Vertical':fmt(s.d)+' m'}</span></div>
   <div class="r"><span>Time to lift-off</span><div class="t"><i style="width:${Math.max(1,s.t/Math.max(ta.t,tb.t)*100)}%;background:${SLOT[i]}"></i></div><span class="v">${s.t} s</span></div>
   <div class="r"><span>Rotation speed</span><div class="t"><i style="width:${Math.max(1,s.v/400*100)}%;background:${SLOT[i]}"></i></div><span class="v">${s.vert?'–':s.v+' km/h'}</span></div></div>`).join('')}</div>
  <p class="note">Estimated at maximum takeoff weight from category and weight; real figures vary with load, runway, altitude and temperature. ${sp>1.05?` The race plays ${sp<1.75?'a bit':`${Math.round(sp)} times`} faster than real life so you don’t have to wait.`:''} The animation starts again after it ends.</p>`}

function simVul(a,b,out){const k=12/Math.max(a.len,a.span,b.len,b.span);if(!vulOn)setVul(true);
  studio(44);shadowR=18;const ga=make(a,k),gb=make(b,k);ga.position.z=-7;gb.position.z=7;world.add(ga,gb);orb.tgt.set(0,1,0);orb.d=orb.d0=34;orb.th=.9;orb.ph=1.22;setSpin(true);
  hud('Vulnerability view',`${a.name} vs ${b.name}`);
  out.innerHTML=`<div class="vul">${[a,b].map((x,i)=>`<section style="border-color:${SLOT[i]}"><h3>${esc(x.name)}</h3><ul>${weak(x).map(w=>`<li>${esc(w)}</li>`).join('')}</ul></section>`).join('')}</div>
  <p class="note">Coloured parts in the 3D view show where each aircraft is weakest. Engines glow because hot exhaust is what infrared missiles track.</p>`}

function simDog(a,b,out){shadowR=0;const p=pDog(a,b),k=8/Math.max(a.len,a.span,b.len,b.span);
  const ga=make(a,k),gb=make(b,k);ga.userData.gear.visible=gb.userData.gear.visible=false;world.add(ga,gb);ground(120);clouds(10,170,22,5,30);
  hud('Dogfight',`${a.name} vs ${b.name}`);orb.tgt.set(0,14,0);orb.d=orb.d0=55;orb.ph=1.05;orb.th=.9;t0=clock.getElapsedTime();
  if(p==null){out.innerHTML=`<div class="verdict">${ic('trophy')}No fight</div><p>Neither aircraft carries air-to-air weapons.</p>`;}
  const aWins=p==null?null:p>=.5,W=aWins?ga:gb,Lz=aWins?gb:ga;let ms=null,bm=null;simWin=p==null?null:aWins?0:1;simAt=11.6;
  const cs=x=>Math.min(x.speed*.4,950);
  anim=t=>{const R=18;[[ga,a],[gb,b]].forEach(([g,x],i)=>g.userData.spd=bm&&g===Lz?'hit':cs(x)+Math.sin(t*1.3+i)*25);
    if(p==null||t<7){[ga,gb].forEach((g,i)=>{const ang=t*.6+(i?Math.PI:0),dir=i?-1:1;const an=dir*ang;g.position.set(R*Math.cos(an),14+Math.sin(t*.7+i)*2,R*Math.sin(an));g.rotation.set(dir*.9,-an-(dir>0?Math.PI/2:-Math.PI/2),0)});return}
    const tt=t-7,an=tt*.7;if(!bm)Lz.position.set(R*Math.cos(an),14,R*Math.sin(an));if(!bm)Lz.rotation.set(.9,-an-Math.PI/2,0);
    if(!bm){const lag=Math.max(.35,.9-tt*.08);W.position.set(R*Math.cos(an-lag),14.5,R*Math.sin(an-lag));W.rotation.set(.9,-(an-lag)-Math.PI/2,0)}
    if(tt>3&&!ms)ms=missile(W.position,Lz.position,0xffffff);
    if(ms&&!bm){const f=Math.min(1,(tt-3)/1.2);const pos=ms.from.clone().lerp(Lz.position,f);ms.m.position.copy(pos);ms.line.geometry.setFromPoints([ms.from,pos]);if(f>=1){bm=boom(Lz.position,3);ms.m.visible=false}}
    if(bm){Lz.position.y-=.12;Lz.rotation.x+=.08;Lz.rotation.z+=.05;if(Math.random()<.5){const s=new T.Mesh(new T.SphereGeometry(.4,6,4),smokeM);s.position.copy(Lz.position);world.add(s)}
      W.position.x+=Math.cos(W.rotation.y)*.3;W.position.z-=Math.sin(W.rotation.y)*.3;W.rotation.x*=.97}
    if(tt>12){clear();simDog(a,b,{set innerHTML(v){}})}};
  if(p==null)return;
  out.innerHTML=`<div class="verdict">${ic('trophy')}${esc((aWins?a:b).name)} is favoured up close</div>${odds(a,b,p,1-p,0)}
  <ol class="steps"><li>Turning ability: ${esc(a.name)} ${a.agil}/10, ${esc(b.name)} ${b.agil}/10.</li>
  <li>Short-range infrared missiles and helmet sights: ${armed(a)&&a.year>1960?'yes':'no'} vs ${armed(b)&&b.year>1960?'yes':'no'}.</li>
  <li>Electronic warfare and crew: ${a.ew}/10, ${a.crew} crew vs ${b.ew}/10, ${b.crew} crew.</li>
  ${!armed(a)||!armed(b)?`<li>${esc((!armed(a)?a:b).name)} has no air-to-air weapons; its only defence is to outrun the other.</li>`:''}</ol>
  <p class="note">A transparent scoring model, not a prediction: pilot skill, numbers, support aircraft and tactics decide real fights. The animation shows the more likely outcome.</p>`}

function simBvr(a,b,out){shadowR=0;const r=bvrSim(a,b),k=20/Math.max(a.len,a.span,b.len,b.span);hud('Long-range fight',`${a.name} vs ${b.name}`);
  const ga=make(a,k),gb=make(b,k);ga.userData.gear.visible=gb.userData.gear.visible=false;world.add(ga,gb);ground(160);clouds(10,320,2,7,45);
  const maxR=Math.max(r?.dA||0,r?.dB||0,a.bvr,b.bvr,80)*1.15,S=120/maxR; // km -> world units
  gb.rotation.y=Math.PI;
  const cone=(g,km,col)=>{if(!km)return;const c=new T.Mesh(new T.ConeGeometry(Math.tan(.5)*km*S,km*S,32,1,true),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.08,side:T.DoubleSide,depthWrite:false}));
    c.rotation.z=Math.PI/2;c.position.x=km*S/2;c.userData.noVul=1;g.add(c)};
  if(r){cone(ga,r.dA,SLOT[0]);cone(gb,r.dB,SLOT[1])}
  orb.tgt.set(0,10,0);orb.d=orb.d0=190;orb.ph=.95;orb.th=1.57;t0=clock.getElapsedTime();
  if(!r){out.innerHTML=`<div class="verdict">${ic('trophy')}No fight</div><p>Neither aircraft carries air-to-air weapons.</p>`;}
  const aWins=r&&r.pA>=r.pB,W=aWins?ga:gb,Lz=aWins?gb:ga,shotW=aWins?r?.sA:r?.sB;let ms=null,bm=null,dist=maxR;simWin=!r||r.pA===r.pB?null:aWins?0:1;simAt=r?Math.min(15,(shotW>0?(maxR-shotW):(maxR-15))/(maxR/10)+2.7):0;
  anim=t=>{[[ga,a],[gb,b]].forEach(([g,x])=>g.userData.spd=g.userData.dead?'hit':Math.min(x.speed*.6,1500));dist=Math.max(4,maxR-t*maxR/10);ga.position.set(-dist*S/2,10,0);gb.position.set(dist*S/2,10,0);
    if(r&&!ms&&shotW>0&&dist<=shotW){ms=missile(W.position.clone(),Lz.position,0xffffff);ms.t=t}
    if(r&&!ms&&shotW<=0&&dist<=15){ms=missile(W.position.clone(),Lz.position,0xffffff);ms.t=t}
    if(ms&&!bm){const f=Math.min(1,(t-ms.t)/2.5);const pos=ms.from.clone().lerp(Lz.position,f);ms.m.position.copy(pos);ms.line.geometry.setFromPoints([ms.from,pos]);if(f>=1){bm=boom(Lz.position,5);ms.m.visible=false}}
    if(bm){Lz.userData.dead=1}
    if(Lz.userData.dead){Lz.position.y=10-(t-ms.t-2.5)*3;Lz.userData.inner.rotation.x+=.1}
    if(t>16){clear();simBvr(a,b,{set innerHTML(v){}})}};
  if(!r)return;const f=x=>Math.round(x);
  out.innerHTML=`<div class="verdict">${ic('trophy')}${r.pA===r.pB?'Even fight':esc((r.pA>r.pB?a:b).name)+' wins more often at long range'}</div>${odds(a,b,r.pA,r.pB,r.pD)}
  <ol class="steps"><li>Detection: ${esc(a.name)} sees ${esc(b.name)} at ~${f(r.dA)} km; ${esc(b.name)} sees ${esc(a.name)} at ~${f(r.dB)} km (radar range adjusted for the target's radar cross-section).</li>
  <li>First shot: ${esc(a.name)} ${r.sA>0?`can fire from ~${f(r.sA)} km`:'cannot fire at long range'}; ${esc(b.name)} ${r.sB>0?`from ~${f(r.sB)} km`:'cannot fire at long range'}.</li>
  <li>Each missile's hit chance falls with the target's jamming, agility and stealth (${Math.round(pk(a,b)*100)}% for ${esc(a.name)}'s shots, ${Math.round(pk(b,a)*100)}% for ${esc(b.name)}'s).</li>
  <li>If both survive the missile exchange, they merge into a dogfight. Based on 3,000 simulated engagements with 4 missiles each.</li></ol>
  <p class="note">The cones show radar detection range. A transparent scoring model using public estimates, not a prediction: AWACS, numbers, tactics and real missile performance decide real fights.</p>`}

/* picker: resolves with the chosen aircraft id, or null */
let pickG='all',pickDone=null,pickBase=A,pickOn=[];

function pick(title,base=A,on=[]){pickBase=base;pickOn=on;pickG='all';$('#pkT').textContent=title;$('#pq').value='';drawPick();const d=$('#picker');if(!d.open)d.showModal();$('#picker .dlg-body').scrollTop=0;
  return new Promise(r=>{pickDone=r})}
function drawPick(){bubbles($('#pb'),pickBase,pickG,g=>{pickG=g;drawPick()});const g=GR.find(x=>x.k===pickG);
  const L=pickBase.filter(a=>g.f(a)&&match(a,$('#pq').value));$('#pg').innerHTML=L.length?L.map(a=>card(a,pickOn.includes(a.id))).join(''):'<p class="note">No plane with that name.</p>'}
const endPick=v=>{const d=$('#picker');if(d.open)d.close();const r=pickDone;pickDone=null;if(r)r(v)};
$('#pq').addEventListener('input',drawPick);$('#pkX').onclick=()=>endPick(null);$('#picker').addEventListener('close',()=>endPick(null));
$('#picker').addEventListener('click',e=>{if(e.target===$('#picker'))return endPick(null);const b=e.target.closest('#pg [data-id]');if(b)endPick(+b.dataset.id)});
$('#bPick').onclick=async()=>{const id=await pick('Pick a plane to look at',A,[sel]);if(id!=null){sel=id;showViewer()}};
/* slots */
const slot=(a,i,label,canX)=>a?`<div class="slotw"><button class="slot" data-slot="${i}" aria-label="${label}: ${esc(a.name)}. Change it" style="--sc:${SLOT[i]}"><span class="pcard-pic" data-st="${a.status}"><img alt="" src="${pic(a)}" width="360" height="220">${flyBadge(a)}</span><span class="slot-body"><span class="pcard-meta">${label}</span><span class="pcard-name">${esc(a.name)}</span><span class="change">${ic('swap','ico ico-sm')}Change</span></span></button>${canX?`<button class="x" data-x="${i}" aria-label="Remove ${esc(a.name)}">${ic('x')}</button>`:''}</div>`
  :`<div class="slotw"><button class="slot empty" data-slot="${i}"><i>${ic('plus')}</i><span>Add a plane<br><small>${label}</small></span></button></div>`;
function cmpSlots(L){$('#cmpslots').innerHTML=L.map((a,i)=>`<div class="cs-w" style="--sc:${SLOT[i]}"><button type="button" class="cs-b" data-slot="${i}" aria-label="Plane ${i+1}: ${esc(a.name)}. Change it"><img alt="" src="${pic(a)}" width="360" height="220"><span><b>${esc(a.name)}</b><small>${ic('swap','ico')}Change</small></span></button>${L.length>2?`<button type="button" class="cs-x" data-x="${i}" aria-label="Remove ${esc(a.name)}">${ic('x','ico ico-sm')}</button>`:''}</div>`).join('')+(L.length<3?`<button type="button" class="cs-add" data-slot="${L.length}">${ic('plus','ico ico-sm')}Add a plane</button>`:'')}
$('#cmpslots').addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(x){cmp.splice(+x.dataset.x,1);syncCmp();showCompare();renderList();return}
  const s=e.target.closest('[data-slot]');if(!s)return;const i=+s.dataset.slot,id=await pick(cmp[i]!=null?`Swap ${byId(cmp[i]).name} for…`:'Pick a plane to compare',cmp[i]!=null?A:A.filter(a=>!cmp.includes(a.id)),cmp);
  if(id!=null){const j=cmp.indexOf(id);if(i<cmp.length){if(j>=0&&j!==i)[cmp[i],cmp[j]]=[cmp[j],cmp[i]];else cmp[i]=id}else if(j<0)cmp.push(id);cmp=cmp.slice(0,3);syncCmp();showCompare();renderList()}
  const f=$(`#cmpslots [data-slot="${Math.min(i,cmp.length)}"]`);if(f)f.focus()});
function simSlots(){const a=byId(+$('#sa').value),b=byId(+$('#sb').value);$('#simslots').innerHTML=slot(a,0,'Plane A')+'<span class="vs" aria-hidden="true">vs</span>'+slot(b,1,'Plane B');
  $$('#scen [data-sc]').forEach(x=>{const on=x.dataset.sc===$('#sc').value;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})}
$('#simslots').addEventListener('click',async e=>{const s=e.target.closest('[data-slot]');if(!s)return;const me=s.dataset.slot==='0'?'#sa':'#sb',other=me==='#sa'?'#sb':'#sa';
  const id=await pick(`Pick Plane ${me==='#sa'?'A':'B'} (planes you can play)`,REAL,[+$(me).value]);
  if(id!=null){if(id===+$(other).value)$(other).value=$(me).value;$(me).value=id;$(me).dataset.set=1;runSim()}const f=$(`#simslots [data-slot="${s.dataset.slot}"]`);if(f)f.focus()});
$('#scen').addEventListener('click',e=>{const b=e.target.closest('[data-sc]');if(!b)return;$('#sc').value=b.dataset.sc;runSim()});

/* ---------- comparisons: Easy (for kids) and Expert ---------- */
let cmpTab='easy';
function tabs(){const p=cmpTab==='pro';$('#tEasy').hidden=!p;$('#tPro').hidden=p;$('#stage').classList.toggle('pro-on',p)}
const setTab=t=>{cmpTab=t;tabs();compareInfo(cmp.map(byId));$('#hud').scrollIntoView({block:'center'});$('#ttl').focus({preventScroll:true})};$('#tEasy').onclick=()=>setTab('easy');$('#tPro').onclick=()=>setTab('pro');

const half=x=>x>=10?Math.round(x):Math.round(x*2)/2;
const an=w=>(/^[aeiou]/i.test(w)?'an ':'a ')+w;
const about=(x,one,many)=>{if(x<.4)return`much smaller than ${an(one)}`;if(x<.65)return`about half ${an(one)}`;if(x<.8)return`about three quarters of ${an(one)}`;if(x<1)return`almost one ${one}`;if(x>=10)return`about ${fmt(Math.round(x))} ${many}`;
  const n=Math.floor(x),f=x-n,N=k=>k===1?`one ${one}`:`${k} ${many}`;return f<.2?`about ${N(n)}`:f<.4?`a bit more than ${N(n)}`:f<.65?`${n===1?'one':n} and a half ${many}`:`almost ${N(n+1)}`};
const times=r=>{if(r>=10)return`about ${fmt(Math.round(r))} times`;const n=Math.floor(r),f=r-n;if(n===1)return f<.4?'about one and a quarter times':f<.65?'one and a half times':'almost twice';return f<.2?`about ${n} times`:f<.4?`a bit more than ${n} times`:f<.65?`${n} and a half times`:`almost ${n+1} times`};
const icons=(e,x)=>{if(x<.15)return'';const u=`<svg viewBox="${e==='person'?'0 0 12 20':'0 0 30 18'}"><use href="#i-${e}"/></svg>`;if(x>10)return u.repeat(10)+`<small>… ${fmt(Math.round(x))} in all</small>`;
  const n=Math.floor(x),f=x-n;return u.repeat(n)+(f>=.25?u.replace('<svg',`<svg style="clip-path:inset(0 ${Math.round((1-f)*100)}% 0 0)"`):'')};
const stars=x=>{const n=Math.max(0,Math.min(5,Math.round(x)));return`<svg viewBox="0 0 24 24"><use href="#i-star"/></svg>`.repeat(n)+`<svg viewBox="0 0 24 24"><use href="#i-star0"/></svg>`.repeat(5-n)};
const QS=[
 {e:'ruler',q:'Which is the longest?',v:a=>a.len,say:a=>`${fmt(a.len,1)} m long: ${about(a.len/12,'school bus','school buses')}`,ico:a=>icons('bus',a.len/12)},
 {e:'wings',q:'Which is the widest?',v:a=>a.span,say:a=>`${a.cat==='Helicopter'?'rotor blades':'wings'} ${fmt(a.span,1)} m from tip to tip: ${about(a.span/12,'bus','buses')}`,ico:a=>icons('bus',a.span/12)},
 {e:'speed',q:'Which is the fastest?',v:a=>a.speed,say:a=>{const r=a.speed/120;return`${fmt(a.speed)} km/h: `+(r<.9?'slower than a car on the motorway':r<1.3?'about as fast as a car on the motorway':`${times(r)} as fast as a car on the motorway`)},race:1},
 {e:'up',q:'Which flies the highest?',v:a=>a.ceil,say:a=>{const r=a.ceil/8.85;return a.ceil<.5?'stays close to the ground':`up to ${a.ceil<1?fmt(a.ceil*1000)+' m':fmt(a.ceil,1)+' km'} high: `+(r<.95?'lower than the top of Mount Everest':r<1.25?'about as high as Mount Everest':`${times(r)} as high as Mount Everest`)},ico:a=>icons('mtn',a.ceil/8.85),pc:'mtn'},
 {e:'globe',q:'Which can fly the farthest?',v:a=>a.range,say:a=>{const h=a.range/100,H=Math.round(h),D=Math.round(h/24);return`${a.range<1?fmt(a.range*1000)+' m':fmt(a.range)+' km'} without stopping: like riding in a car for `+(h<1?(M=>`${M} minute${M===1?'':'s'}`)(Math.max(1,Math.round(h*60))):h<48?`${H} hour${H===1?'':'s'}`:`${D} days and nights`)}},
 {e:'weight',q:'Which is the heaviest?',v:a=>a.mtow,say:a=>`up to ${fmt(a.mtow,1)} tonnes: ${a.mtow/6<.8?'lighter than one elephant':'as heavy as '+about(a.mtow/6,'elephant','elephants')}`,ico:a=>icons('ele',a.mtow/6),pc:'ele'},
 {e:'people',q:'Which carries the most people?',v:a=>(a.crew||0)+(a.pax||0),say:a=>{const n=(a.crew||0)+(a.pax||0);return n?`${fmt(n)} ${n===1?'person':'people'}${a.pax?` (${fmt(a.pax)} passengers)`:''}`:'nobody on board: pilots fly it from the ground'},ico:a=>{const n=(a.crew||0)+(a.pax||0);return n<=20?icons('person',n):n<=200?icons('person',n/10)+' <small>(each figure = 10 people)</small>':icons('person',n/50)+' <small>(each figure = 50 people)</small>'},pc:'ppl'},
 {e:'cake',q:'Which is the oldest?',v:a=>a.year>YEAR?-1e9:-a.year,none:L=>L.every(a=>a.year>YEAR)&&'None of them has flown yet!',say:a=>{const y=YEAR-a.year;return a.year>YEAR?`not flying yet: first flight planned for ${a.year}`:`first flew in ${a.year}: ${y===0?'this year':y===1?'1 year ago':y+' years ago'}`}},
 {e:'swirl',q:'Which turns the best?',mil:1,v:a=>a.agil,say:a=>`${a.agil} out of 10 for turning`,ico:a=>stars(a.agil/2),pc:'star'},
 {e:'ghost',q:'Which hides best from radar?',mil:1,v:stealthScore,say:a=>`${stealthScore(a).toFixed(1)} out of 10 for hiding`,ico:a=>stars(stealthScore(a)/2),pc:'star'},
 {e:'radar',q:'Which can see the farthest?',mil:1,v:a=>a.radar,say:a=>a.radar?`its radar sees ${fmt(a.radar)} km away`:(a.crew?'no radar: the pilot looks out of the window':'no radar: it uses cameras and help from the ground')}];
/* Easy view: a scoreboard, a to-scale line-up, then one row per question with a column per plane */
const SV={ruler:a=>`${fmt(a.len,1)} m`,wings:a=>`${fmt(a.span,1)} m`,speed:a=>`${fmt(a.speed)} km/h`,up:a=>a.ceil<1?`${fmt(a.ceil*1000)} m`:`${fmt(a.ceil,1)} km`,globe:a=>a.range<1?`${fmt(a.range*1000)} m`:`${fmt(a.range)} km`,
  weight:a=>`${fmt(a.mtow,1)} t`,people:a=>fmt((a.crew||0)+(a.pax||0)),cake:a=>a.year>YEAR?'Not yet':String(a.year),swirl:a=>`${a.agil} / 10`,ghost:a=>`${stealthScore(a).toFixed(1)} / 10`,radar:a=>a.radar?`${fmt(a.radar)} km`:'None'};
const BV={cake:a=>Math.max(0,YEAR-a.year)};                         // bar for "oldest" = years since first flight
const NONE={radar:'None of them has a radar.',people:'None of them carries people: pilots fly them from the ground.'};
const soon=a=>a.year>YEAR;
function results(L){const mil=L.every(isMil);return QS.filter(q=>!q.mil||mil).map(q=>{const vals=L.map(q.v),top=Math.max(...vals);
  const none=(q.none&&q.none(L))||(NONE[q.e]&&top<=0&&NONE[q.e]),tie=!none&&vals.every(v=>v===top),win=L.map((a,i)=>!none&&!tie&&vals[i]===top);
  const raw=L.map(a=>Math.max(0,+(BV[q.e]||q.v)(a)||0)),bmx=Math.max(...raw),pos=raw.filter(v=>v>0),sq=pos.length>1&&bmx/Math.min(...pos)>20; // squeeze huge gaps so small ones still show
  return{q,none,tie,win,shared:win.filter(Boolean).length>1,sq,bar:raw.map(v=>bmx?(sq?Math.sqrt(v/bmx):v/bmx):0)}})}
const wname=(L,win)=>{const n=L.filter((a,i)=>win[i]).map(a=>a.name);return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]};
/* Easy: one question at a time, up to five, then a cheer */
const EZ=['ruler','speed','weight','up','people','wings','globe'];
let ez={key:'',i:0,g:null,right:0,asked:0};
const ezQ=L=>{const R=results(L);return EZ.map(e=>R.find(r=>r.q.e===e)).filter(r=>r&&!r.none&&!r.tie).slice(0,5)};
// the answer on each plane's name tag, also after the 3D view was rebuilt
function ezCaps(L){const r=cmpTab!=='pro'&&ez.g!=null&&ez.key===L.map(a=>a.id).join()&&ezQ(L)[ez.i];models.forEach(g=>g.userData.cap=r?SV[r.q.e](g.userData.a):null)}
function easy(L){const Q=ezQ(L),key=L.map(a=>a.id).join();if(key!==ez.key)ez={key,i:0,g:null,right:0,asked:0};
  if(!Q.length)return'<section class="q1"><h2>These planes match in every way!</h2><p>Change one of them to play.</p></section>';
  if(ez.i>=Q.length)return`<section class="q1 q1-end"><span class="q1-cup" aria-hidden="true">${ic('trophy')}</span><h2 id="q1H" tabindex="-1">${ez.asked?(ez.right===ez.asked?'You got them all right!':`You got ${ez.right} of ${ez.asked} right!`):'All done!'}</h2><p>Now try it with different planes.</p>
    <button type="button" class="btn btn-primary btn-lg" data-ez="new">${ic('shuffle')}Surprise me</button><button type="button" class="btn btn-ghost" data-ez="again">Play again</button></section>`;
  const r=Q[ez.i],{q,win,bar,shared,sq}=r,open=ez.g!=null,n=ez.i+1;
  return`<section class="q1" aria-labelledby="q1H"><p class="q1-p"><span>Question ${n} of ${Q.length}</span>${Q.map((x,i)=>`<i aria-hidden="true" class="${i<ez.i?'on':i===ez.i?'now':''}"></i>`).join('')}</p>
    <h2 id="q1H" tabindex="-1">${L.length===2&&PZQ[q.e]?PZQ[q.e]:q.q}</h2>
    <p class="q1-s${open?(ez.g>=0&&win[ez.g]?' ok':''):''}">${!open?'Tap the one you think.':ez.g<0?'Here is the answer.':win[ez.g]?'You got it!':`Good try! It’s the ${esc(wname(L,win))}.`}</p>
    <div class="q1-o">${L.map((a,i)=>`<button type="button" class="q1-b${open?(win[i]?' win':' lose'):''}" data-g="${i}" style="--sc:${SLOT[i]}"${open?' disabled':''}><img alt="" src="${pic(a)}" width="360" height="220"><span><b>${esc(a.name)}</b>${open?`<span class="q1-v">${SV[q.e](a)}${soon(a)?' (a guess)':''}</span><span class="bd-bar" aria-hidden="true"><i style="width:${bar[i]>0?Math.max(4,bar[i]*100).toFixed(1):0}%"></i></span>`:''}</span>${open&&win[i]?`<i class="q1-t" aria-label="${shared?'Shared winner':'Winner'}" role="img">${ic('trophy')}</i>`:''}</button>`).join('')}</div>
    ${open?`<p class="q1-say">${(t=>t[0].toUpperCase()+t.slice(1))(q.say(L[win.indexOf(true)]))}.${sq?' <small>(The bars are squeezed so the small one still shows.)</small>':''}</p><button type="button" class="btn btn-primary btn-lg" data-ez="next">${n<Q.length?'Next question':'See how you did'}${ic('arrow')}</button>`:'<button type="button" class="qc-skip" data-ez="skip">Just show me</button>'}</section>`}
$('#bars').addEventListener('click',e=>{const b=e.target.closest('[data-ez],[data-g]');if(!b)return;const L=cmp.map(byId),Q=ezQ(L),k=b.dataset.ez,live=models.length===L.length&&models.every((g,i)=>g.userData.a===L[i]);
  if(k==='new'){cmp=surprise();syncCmp();showCompare();renderList();$('#hud').scrollIntoView({block:'center'});$('#q1H').focus({preventScroll:true});return}
  if(k==='again'){ez.key='';board(L);ezCaps(L)}else if(k==='next'){ez.i++;ez.g=null;board(L);ezCaps(L);if(ez.i>=Q.length)say($('#q1H').textContent)}
  else{const r=Q[ez.i],i=k==='skip'?-1:+b.dataset.g;ez.g=i;if(i>=0){ez.asked++;if(r.win[i])ez.right++}board(L);if(live){ezCaps(L);r.win.forEach((w,j)=>w&&cheer(j))}say(`${i<0?'':r.win[i]?'You got it! ':'Good try! '}The answer is the ${wname(L,r.win)}.`)}
  $('#q1H').focus({preventScroll:true})});
// two well-known planes that differ a lot, never the pair on screen
const FAMOUS=['F-22 Raptor','Concorde','Airbus A380-800','SR-71 Blackbird','Spitfire','Boeing 747-400','AH-64E Apache','B-2 Spirit','An-225 Mriya','F-16 Block 70 Viper','Su-57 Felon','C-130J Super Hercules','P-51 Mustang','Douglas DC-3','A-10C Thunderbolt II'].map(n=>A.find(a=>a.name===n)).filter(Boolean);
function surprise(){const L=FAMOUS.filter(a=>!cmp.includes(a.id)),x=L[Math.floor(Math.random()*L.length)],O=L.filter(a=>a!==x&&a.cat!==x.cat);return[x.id,O[Math.floor(Math.random()*O.length)].id]}
/* Expert: every figure with units, best value per row marked */
const H2H={};
function proRows(L){const tk=L.map(takeoff),f1=(v,d=1)=>fmt(v,d),mil=L.some(isMil);
  const R=[['General'],['Maker',a=>a.maker],['Country',a=>a.country],['Type',a=>a.cat],['Status',a=>ST[a.status]],['First flight',a=>a.year],['Crew',a=>a.crew||'Uncrewed'],['Passengers (max)',a=>a.pax?fmt(a.pax):'–','hi',a=>a.pax],['Engines',a=>a.eng],
   ['Size and weight'],['Length',a=>`${f1(a.len)} m (${fmt(a.len*3.281)} ft)`,'hi',a=>a.len],['Wingspan / rotor',a=>`${f1(a.span)} m (${fmt(a.span*3.281)} ft)`,'hi',a=>a.span],['Max takeoff weight',a=>`${f1(a.mtow)} t (${fmt(a.mtow*2204.6)} lb)`,'hi',a=>a.mtow],
   ['Performance'],['Top speed',a=>`${fmt(a.speed)} km/h (${fmt(a.speed/1.852)} kn)`,'hi',a=>a.speed],['Mach number (at 11 km)',a=>(a.speed/1062).toFixed(2),'hi',a=>a.speed],['Range',a=>`${fmt(a.range)} km (${fmt(a.range/1.852)} nmi)`,'hi',a=>a.range],['Service ceiling',a=>`${fmt(a.ceil*1000)} m (${fmt(a.ceil*3281)} ft)`,'hi',a=>a.ceil],
   ['Takeoff run, estimate',(a,i)=>tk[i].vert?'Vertical':`${fmt(tk[i].d)} m`,'lo0',(a,i)=>tk[i].vert?0:tk[i].d],['Lift-off speed, estimate',(a,i)=>tk[i].vert?'–':`${tk[i].v} km/h`,'lo',(a,i)=>tk[i].vert?0:tk[i].v],['Time to lift-off, estimate',(a,i)=>`${tk[i].t} s`,'lo',(a,i)=>tk[i].t]];
  if(mil)R.push(['Combat'],['Radar detection range',a=>a.radar?`${fmt(a.radar)} km`:'None','hi',a=>a.radar],['Longest air-to-air missile',a=>a.bvr?`${fmt(a.bvr)} km`:'None','hi',a=>a.bvr],['Frontal radar cross-section',a=>`${a.rcs} m²`,'lo',a=>a.rcs],['Stealth score',a=>`${stealthScore(a).toFixed(1)} / 10`,'hi',stealthScore],['Agility',a=>`${a.agil} / 10`,'hi',a=>a.agil],['Electronic warfare',a=>`${a.ew} / 10`,'hi',a=>a.ew]);
  if(FIGHTS&&L.length===2&&armed(L[0])&&armed(L[1])){const [a,b]=L,p=pDog(a,b),key=a.id+'-'+b.id,r=H2H[key]||(H2H[key]=bvrSim(a,b,3000)),far=a.radar||b.radar||a.bvr||b.bvr;
    R.push(['Head to head (scoring model)'],['Dogfight win chance',(x,i)=>`${Math.round((i?1-p:p)*100)}%`,'hi',(x,i)=>i?1-p:p],...(far?[['Long-range win chance',(x,i)=>r?`${Math.round((i?r.pB:r.pA)*100)}%`:'–','hi',(x,i)=>r?(i?r.pB:r.pA):0],['Detects the other at',(x,i)=>{const d=i?detect(b,a):detect(a,b);return d?`~${fmt(d)} km`:'By eye only'},'hi',(x,i)=>i?detect(b,a):detect(a,b)]]:[['Long-range fight',()=>'– (no radar or long-range missiles)']]));}
  return R}
function pro(L){const R=proRows(L);
  return`<div class="pro"><div class="scrollx"><table><thead><tr><th scope="col">Figure</th>${L.map((a,i)=>`<th scope="col"><img alt="" src="${pic(a)}"><span style="border-color:${SLOT[i]}">${esc(a.name)}</span></th>`).join('')}</tr></thead><tbody>${R.map(([lab,fn,dir,val])=>{
    if(!fn)return`<tr class="grp"><th colspan="${L.length+1}" scope="rowgroup">${lab}</th></tr>`;
    const v=val?L.map((a,i)=>+val(a,i)||0):null,best=v&&new Set(v).size>1?(dir==='lo0'?Math.min(...v):dir==='lo'?Math.min(...v.filter(x=>x>0)):Math.max(...v)):null;
    return`<tr><th scope="row">${lab}</th>${L.map((a,i)=>`<td class="${best!=null&&v[i]===best?'best':''}">${esc(fn(a,i))}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>
    <p class="foot"><span>“Top” marks the best figure in each row (the lowest for takeoff run, lift-off speed, time to lift-off and radar cross-section, where less is better). Approximate public figures; planned aircraft use announced targets. Mach is worked out from top speed at 11 km altitude, where sound travels at about 1,062 km/h. Takeoff figures are estimates at maximum weight.${FIGHTS?' The head-to-head rows come from the same simple scoring model as the simulator, not from real combat data.':''}</span><button class="btn btn-secondary btn-sm" id="csv">${ic('download','ico ico-sm')}Download this table (CSV)</button></p></div>`}
function csv(L){const R=proRows(L),q=s=>`"${String(s).replace(/"/g,'""')}"`;
  const rows=[['Figure',...L.map(a=>a.name)],...R.filter(r=>r[1]).map(([lab,fn])=>[lab,...L.map((a,i)=>fn(a,i))])].map(r=>r.map(q).join(',')).join('\r\n');
  const u=URL.createObjectURL(new Blob(['\ufeff'+rows],{type:'text/csv'})),x=document.createElement('a');x.href=u;x.download='hangar360-compare.csv';x.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('#bars').addEventListener('click',e=>{if(e.target.closest('#csv'))csv(cmp.map(byId))});

/* ---------- home: today's puzzle (two planes, one question, guess first) ---------- */
const PZQ={ruler:'Which is longer?',wings:'Which has wider wings?',speed:'Which is faster?',up:'Which can fly higher?',globe:'Which can fly farther without stopping?',weight:'Which is heavier?',people:'Which carries more people?',cake:'Which is older?'};
const PZ=[['speed','SR-71 Blackbird','Concorde'],['ruler','An-225 Mriya','Airbus A380-800'],['up','U-2 Dragon Lady','Boeing 747-400'],['weight','B-52H Stratofortress','Boeing 777-300ER'],['cake','Spitfire','Douglas DC-3'],
  ['people','Airbus A380-800','Boeing 747-8'],['wings','B-2 Spirit','Boeing 737-800'],['speed','F-22 Raptor','MiG-25 Foxbat'],['globe','Bombardier Global 7500','C-17 Globemaster III'],['ruler','AH-64E Apache','Cessna 172 Skyhawk'],
  ['up','Concorde','SR-71 Blackbird'],['speed','Wright Flyer','Mi-24 Hind'],['weight','V-22 Osprey','F-35B Lightning II'],['globe','MQ-9 Reaper','P-51 Mustang'],['cake','Bf 109','Wright Flyer']]
  .map(([e,x,y])=>({e,q:QS.find(q=>q.e===e),L:[x,y].map(n=>A.find(a=>a.name===n))})).filter(p=>p.q&&p.L.every(Boolean));
let pzI=(Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5))%PZ.length,pzG=null;
function drawPz(){const P=PZ[pzI%PZ.length],el=$('#puzzle');if(!P||!el)return;el.hidden=false;const R=results(P.L).find(r=>r.q.e===P.e),win=R.win,ok=pzG!=null&&pzG>=0&&win[pzG];
  $('#pzQ').textContent=PZQ[P.e];$('#pzSub').textContent=pzG==null?'Tap the one you think. Then see if you were right!':ok?'You got it!':pzG<0?'Here is the answer.':'Good guess! Not this time.';
  $('#pzO').innerHTML=P.L.map((a,i)=>`<button type="button" class="pz-b${pzG==null?'':win[i]?' win':' lose'}${pzG===i?' mine':''}" data-pz="${i}"${pzG==null?'':' disabled'} style="--sc:${SLOT[i]}"><img alt="" src="${pic(a)}" width="360" height="220"><b>${esc(a.name)}</b>
    ${pzG==null?'':`<span class="pz-v">${SV[P.e](a)}</span><span class="pz-say">${esc(P.q.say(a))}</span>${win[i]?`<span class="win">${ic('trophy')}${R.tie?'Tie':'Winner'}</span>`:''}${pzG===i?'<span class="mine">Your guess</span>':''}`}</button>`).join('<span class="vs" aria-hidden="true">or</span>');
  $('#pzA').innerHTML=pzG==null?'<button type="button" class="qc-skip" id="pzSkip">Just show me the answer</button>':`<div class="acts"><button type="button" class="btn btn-primary" id="pzCmp">${ic('compare')}See them side by side in 3D</button><button type="button" class="btn btn-secondary" id="pzNext">${ic('shuffle')}Another puzzle</button></div>`;
  const sk=$('#pzSkip');if(sk)sk.onclick=()=>{pzG=-1;drawPz();say(P.L.map(a=>a.name+': '+SV[P.e](a)).join('. ')+'.');$('#pzQ').focus()};
  const c=$('#pzCmp');if(c)c.onclick=()=>{cmp=P.L.map(a=>a.id);syncCmp();go('compare')};const n=$('#pzNext');if(n)n.onclick=()=>{pzI++;pzG=null;drawPz();$('#pzQ').focus()}}
$('#pzO').addEventListener('click',e=>{const b=e.target.closest('[data-pz]');if(!b||pzG!=null)return;pzG=+b.dataset.pz;drawPz();const P=PZ[pzI%PZ.length],R=results(P.L).find(r=>r.q.e===P.e);say(`${R.win[pzG]?'You got it!':'Good guess! Not this time.'} ${P.L.map(a=>a.name+': '+SV[P.e](a)).join('. ')}.`);$('#pzQ').focus()});
drawPz();

/* ---------- loop + routing ---------- */
function loop(){requestAnimationFrame(loop);const dt=clock.getDelta(),t=clock.getElapsedTime();
  if(orb.spin){if(mode==='compare')orb.yaw+=dt*.35;else orb.th+=dt*.35}placeCam();
  if(mode==='compare')models.forEach(g=>g.rotation.y=orb.yaw);
  {const k=orb.go;if(k){const f=reduce?1:Math.min(1,dt*4);orb.tgt.lerp(k.tgt,f);orb.d+=(k.d-orb.d)*f;if(orb.tgt.distanceTo(k.tgt)<.01&&Math.abs(orb.d-k.d)<.01)orb.go=null}}
  hsMove(t);
  LT.key.castShadow=shadowR>0;if(shadowR)LOOK.aim(LT.key,orb.tgt,shadowR);
  if(anim){if(paused)t0+=dt;const b4=t0;anim(t-t0);if(t0!==b4&&reduce){t0=b4;setPause(true)}
    if(revealP&&mode==='simulate'&&t-t0>=simAt){const r=revealP,o=$('#result');revealP=null;o.classList.remove('veiled');delete o.dataset.wait;feedback(r.a,r.b,r.i)}}
  models.forEach(g=>{g.userData.props.forEach(p=>{if(p.userData.vertical)p.rotation.y+=dt*25*(p.userData.dir||1);else p.rotation.x+=dt*40});
    if(vulOn)g.traverse(o=>{if(o.userData&&o.userData.pulse)o.material.emissiveIntensity=.4+.35*Math.sin(t*5)})});
  const W=view.clientWidth,H=view.clientHeight,v=new T.Vector3();
  const TG=[];  models.forEach(g=>{const d=g.userData.tag;if(!d)return;g.getWorldPosition(v);v.y+=g.userData.lift;v.project(cam);d.hidden=v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1;
    TG.push({el:d,x:(v.x+1)/2*W,y:(1-v.y)/2*H});const s=g.userData.spd,al=g.userData.alt;
    const txt=`<b>${esc(g.userData.a.name)}</b>${s==='hit'?'<span>Hit!</span>':s==null?(g.userData.cap?`<span>${g.userData.cap}</span>`:''):`<span>${fmt(s)} km/h${al>1?` · ${fmt(al)} m up`:''}</span>`}`;if(d._t!==txt){d.innerHTML=txt;d._t=txt}});
  refTags.forEach(r=>{v.copy(r.pos).project(cam);r.el.hidden=v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1;TG.push({el:r.el,x:(v.x+1)/2*W,y:(1-v.y)/2*H})});
  // tags that would overlap are stacked upwards, so every name stays readable
  {const L=TG.filter(t=>!t.el.hidden).sort((a,b)=>a.x-b.x),pl=[];L.forEach(t=>{t.w=t.el.offsetWidth;t.h=t.el.offsetHeight;
    for(let k=0;k<6;k++){const hit=pl.find(p=>Math.abs(p.x-t.x)<(p.w+t.w)/2+4&&t.y>p.y-p.h-2&&t.y-t.h<p.y+2);if(!hit)break;t.y=hit.y-hit.h-4}pl.push(t)});
   TG.forEach(t=>t.el.style.transform=`translate(${Math.round(t.x)}px,${Math.round(t.y)}px) translate(-50%,-100%)`);TG.length=0}
  pads.forEach(p=>{const c=p.userData.cheer;if(c==null)return;const u=t-c;if(u>2.4){p.scale.setScalar(1);p.material.opacity=.9;p.userData.cheer=null;return}if(reduce){p.scale.setScalar(1.05);p.material.opacity=1;return}p.scale.setScalar(1+.06*Math.sin(u*9)*(1-u/2.4));p.material.opacity=.6+.4*Math.abs(Math.sin(u*6))});
  world.children.forEach(o=>{const b=o.userData.boom;if(b){b.t+=dt;const s=b.size*Math.min(1,b.t*3);o.scale.setScalar(s);o.material.opacity=Math.max(0,1-b.t/1.5)}});
  if(world.userData.n!==world.children.length){world.userData.n=world.children.length;LOOK.fix(world)}
  if(mode!=='home')R3.render(scene,cam)}
function go(m){location.hash=m}
let lastMode=null;
function route(){const h=location.hash.slice(1),known=['viewer','compare','simulate','home'].includes(h);if(!known&&h&&lastMode)return;mode=known?h:'home';const moved=lastMode&&lastMode!==mode;
  if($('#picker').open)endPick(null);$('#home').hidden=mode!=='home';$('#app').hidden=mode==='home';
  if(mode==='home'){$$('header nav a').forEach(a=>a.dataset.m===mode?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));ver++;clear();$('#real').innerHTML='';$('#real').dataset.k='';$('#real').hidden=true;if(lastMode!==mode)scrollTo(0,0);lastMode=mode;if(moved)$('#potdName').focus({preventScroll:true});return}
  if(lastMode!==mode)scrollTo(0,0);lastMode=mode;
  $('#cmpslots').hidden=mode!=='compare';$('#stage').dataset.mode=mode;
  $('#run').hidden=$('#bPause').hidden=mode!=='simulate';if(mode==='simulate')$('#shape').hidden=true;
  hsClear();revealP=null;if(moved)showInfo.id=null;$('#guess').hidden=true;$('#dyk').hidden=mode!=='viewer';$('#result').classList.remove('veiled');
  $$('header nav a').forEach(a=>a.dataset.m===mode?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));$$('.pane').forEach(p=>p.hidden=p.id!=='p-'+mode);
  setVul(false);realOn=false;$('#bMore').hidden=mode==='simulate';$('#tools').setAttribute('aria-label',mode==='simulate'?'Game buttons':'Cockpit switches');setMore(false);if(mode!=='viewer'){$('#paint').hidden=true;$('#bFight').hidden=true}
  if(mode==='viewer'){setSpin(!reduce);showViewer()}else if(mode==='compare'){if(cmp.length<2){const n=x=>A.findIndex(a=>a.name===x);cmp=[sel,n(byId(sel).name==='Concorde'?'F-22 Raptor':'Concorde')]}syncCmp();showCompare();setSpin(!reduce)}
  else{const id=n=>A.findIndex(a=>a.name===n);if(!$('#sa').dataset.set){$('#sa').value=real(byId(sel))?sel:id('F-22 Raptor');$('#sa').dataset.set=1}
    if(!$('#sb').dataset.set||$('#sa').value==$('#sb').value){$('#sb').value=+$('#sa').value===id('Su-57 Felon')?id('F-22 Raptor'):id('Su-57 Felon');$('#sb').dataset.set=1}runSim()}
  legend();renderList();if(moved)$('#ttl').focus({preventScroll:true})}
$('.skip').onclick=e=>{e.preventDefault();const h=$(mode==='home'?'#homeT':'#ttl');h.focus()};
addEventListener('hashchange',route);resize();route();loop();
}
