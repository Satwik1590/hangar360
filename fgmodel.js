// Loads the converted FlightGear aircraft in fg/*.js (GPL, see fg/CREDITS.html) and builds THREE groups.
// Axes: x forward, y up, z right, like model.js. Works from file:// because each aircraft is a plain script.
(function(){
const keyOf=a=>window.FGMAP&&FGMAP[a.name]?FGMAP[a.name].k:null;
// fgKey: the plane has its own model. modelKey: its own, or the stand-in of the same kind (standin.js)
const modelKey=a=>keyOf(a)||(window.STANDIN&&STANDIN[a.name]?keyOf({name:STANDIN[a.name]}):null);
window.fgKey=keyOf;window.modelKey=modelKey;window.hasFG=window.badFG=()=>false;window.needFG=()=>Promise.resolve();
if(!window.THREE)return; // 3D engine missing: app.js shows a message
const T=THREE,wait={},BAD={};window.badFG=a=>!!BAD[modelKey(a)]; // its model file could not be loaded
window.FG=window.FG||{};
// A download that fails is tried again twice; one that hangs gets a second try after 30 s and is given up after 90 s, so the page never waits for ever.
const more={};window.retryFG=L=>L.map(modelKey).forEach(k=>more[k]&&more[k]());
window.loadFG=key=>FG[key]?Promise.resolve(FG[key]):wait[key]=wait[key]||new Promise((ok,no)=>{let n=0,open=0,done=false;
  const end=(f,v)=>{if(done)return;done=true;clearTimeout(t1);clearTimeout(t2);delete more[key];delete wait[key];f(v)};
  const get=()=>{if(done||n>4)return;const s=document.createElement('script'),i=n++;open++;s.src='fg/'+key+'.js'+(i?'?try='+i:'');
    s.onload=()=>{open--;s.remove();FG[key]?end(ok,FG[key]):bad()};s.onerror=()=>{open--;s.remove();bad()};document.head.append(s)};
  const bad=()=>{if(done||open)return;n<3?setTimeout(get,1200*n):end(no,new Error(key))};
  const t1=setTimeout(get,30000),t2=setTimeout(()=>end(no,new Error(key)),90000);more[key]=get;get()});
// resolves when every aircraft in L that has a real model is loaded (failures fall back to the simple shape)
window.needFG=L=>Promise.all(L.map(modelKey).filter(Boolean).map(k=>loadFG(k).then(d=>{delete BAD[k];return d},()=>{BAD[k]=1;return null})));
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
function prep(d){if(d.geo)return d;
  d.tx=d.tex.map(t=>{const x=new T.Texture(),im=new Image();x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=4;x.lv={value:.3};im.onload=()=>{x.image=im;if(window.PAINT)PAINT.level(im,x.lv);x.needsUpdate=true};im.src=t.d;return x});
  d.geo=d.parts.map(p=>{const g=new T.BufferGeometry();
    const q=new Int16Array(bytes(p.p)),f=new Float32Array(q.length);for(let k=0;k<q.length;k++)f[k]=q[k]/32767;g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(p.n)),3,true));
    if(p.u)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bytes(p.u)),2));
    const i=bytes(p.i);g.setIndex(new T.BufferAttribute(p.w===4?new Uint32Array(i):new Uint16Array(i),1));g.computeBoundingSphere();g.userData.keep=1;
    p.p=p.n=p.u=p.i=null;return g});
  d.tex.forEach(t=>t.d=null);return d}
const REG={eng:'engine',cock:'cockpit',sens:'sensor',tail:'tail',fuel:'fuel'};
const ball=new T.SphereGeometry(1,20,14);ball.userData.keep=1;
window.hasFG=a=>{const k=modelKey(a);return!!(k&&FG[k])};
// Wings of a look-alike are stretched or shortened to the plane's real span; the body (|z| < r) keeps its shape.
// SWEPT: swing-wing planes whose model has the wings folded back, so they get their folded-back span.
const SWEPT={'Tu-160 Blackjack':35.6,'Tu-22M3 Backfire':23.3};
function fitWings(a,key,d){if(a.cat==='Helicopter'||keyOf(a)&&a.name!=='Lockheed Constellation')return null;
  const hx=d.size[0]/d.S/2,hz=d.size[2]/d.S/2,to=(SWEPT[a.name]||a.span)/a.len*hx,r=key==='b2'?0:hx*(/Fighter|Attack|Interceptor|Trainer|Electronic|Drone|Experimental/.test(a.cat)&&key!=='u2'&&key!=='mq9'?.2:.1),k=(to-r)/(hz-r);
  if(!(k>0)||Math.abs(to/hz-1)<.03)return null;
  const f=z=>Math.abs(z)<=r?z:Math.sign(z)*(r+(Math.abs(z)-r)*k);
  d.fit=d.fit||{};const geo=d.fit[a.id]=d.fit[a.id]||d.geo.map((g,j)=>{const P=d.parts[j];if(P.c.startsWith('prop')||P.c==='gear')return g;const n=g.clone(),p=n.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,f(p.getZ(i)));n.userData={keep:1};n.boundingBox=null;n.computeBoundingSphere();return n});
  return{geo,f}}
window.buildFG=function(a){const key=modelKey(a),d=prep(FG[key]),G=new T.Group(),gear=new T.Group(),body=new T.Group(),props=[],spin={},parts={engine:[],cockpit:[],sensor:[],tail:[],fuel:[]},fit=fitWings(a,key,d),geo=fit?fit.geo:d.geo,blind=!a.crew&&!keyOf(a);G.add(body,gear);
  d.parts.forEach((p,j)=>{const clear=p.tr>.05&&!blind, // a drone has no window to look through
    al=p.t>=0&&d.tex[p.t].a;
    const m=new T.MeshStandardMaterial({color:new T.Color(...p.rgb).multiplyScalar(.85),map:p.t>=0?d.tx[p.t]:null,metalness:clear?.9:.18,roughness:clear?.05:.5,side:T.DoubleSide,transparent:clear,opacity:clear?Math.max(.25,1-p.tr):1,depthWrite:!clear,alphaTest:al&&!clear?.3:0});
    const me=new T.Mesh(geo[j],m);
    if(p.c.startsWith('prop')){let h=spin[p.c];if(!h){h=spin[p.c]=new T.Group();h.position.set(...p.o);if(fit)h.position.z=fit.f(p.o[2]);props.push(h);body.add(h)}me.position.set(-p.o[0],-p.o[1],-p.o[2]);h.add(me)}
    else{(p.c==='gear'?gear:body).add(me);if(p.v&&REG[p.v])parts[REG[p.v]].push(me)}});
  // regions the model's part names don't cover get a marker at the usual place, shown only in the weak-spot view
  const hx=d.size[0]/d.S/2,hy=d.size[1]/d.S/2,hz=d.size[2]/d.S/2,big=a.len>30;
  const mark=(k,x,y,sx,sy,sz)=>{if(parts[k].length)return;const me=new T.Mesh(ball,new T.MeshStandardMaterial());me.position.set(x*hx,y*hy,0);me.scale.set(sx*hx,sy*hx,sz*hx);me.visible=false;body.add(me);parts[k].push(me)};
  mark('sensor',.93,0,.06,.05,.05);mark('cockpit',big?.86:.55,big?.1:.3,big?.06:.12,.04,.04);mark('engine',-.82,.05,.12,.06,.12);mark('fuel',-.05,0,.25,.03,Math.min(.6,hz/hx*.6));
  // radar planes carry their big radar on their back: a round dish, or a long bar
  const dish=/^(E-3|A-50|KJ-500)/.test(a.name),bar=/^(E-7|GlobalEye)/.test(a.name);
  if(dish||bar){const dm=new T.MeshStandardMaterial({color:0x3a4a63,roughness:.5,metalness:.1}),x=dish?-hx*.18:-hx*.12;let y=0; // y: top of the body there
    d.parts.forEach((p,j)=>{if(p.c!=='body')return;const q=geo[j].attributes.position;for(let i=0;i<q.count;i++)if(Math.abs(q.getX(i)-x)<hx*.12&&Math.abs(q.getZ(i))<hx*.05)y=Math.max(y,q.getY(i))});
    const dk=new T.Mesh(dish?new T.CylinderGeometry(hx*.2,hx*.2,hx*.035,48):new T.BoxGeometry(hx*(/^E-7/.test(a.name)?.36:.5),hx*.035,hx*.03),dm);
    dk.position.set(x,y+hx*(dish?.1:/^E-7/.test(a.name)?.1:.05),0);
    if(dish)[1,-1].forEach(s=>{const l=new T.Mesh(new T.BoxGeometry(hx*.05,hx*.12,hx*.012),dm);l.position.set(x,y+hx*.04,s*hx*.045);body.add(l)});
    else{const l=new T.Mesh(new T.BoxGeometry(hx*(/^E-7/.test(a.name)?.3:.44),hx*.1,hx*.014),dm);l.position.set(x,y+hx*(/^E-7/.test(a.name)?.05:.01),0);body.add(l)}
    dk.userData.noPaint=1;body.add(dk);parts.sensor=[dk]}
  G.scale.setScalar(a.len/(2*hx));
  const R=new T.Group();R.add(G);R.userData={parts,props,gear,body,fg:d,R:a.len/2};return R};
})();
