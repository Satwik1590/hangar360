// Loads the converted FlightGear aircraft in fg/*.js (GPL, see fg/CREDITS.html) and builds THREE groups.
// Axes: x forward, y up, z right, like model.js. Works from file:// because each aircraft is a plain script.
(function(){
const keyOf=a=>window.FGMAP&&FGMAP[a.name]?FGMAP[a.name].k:null;
window.fgKey=keyOf;window.hasFG=()=>false;window.needFG=()=>Promise.resolve();
if(!window.THREE)return; // 3D engine missing: app.js shows a message
const T=THREE,wait={};window.FG=window.FG||{};
window.loadFG=key=>FG[key]?Promise.resolve(FG[key]):wait[key]=wait[key]||new Promise((ok,no)=>{const s=document.createElement('script');s.src='fg/'+key+'.js';
  s.onload=()=>FG[key]?ok(FG[key]):no(new Error(key));s.onerror=()=>{delete wait[key];s.remove();no(new Error(key))};document.head.append(s)});
// resolves when every aircraft in L that has a real model is loaded (failures fall back to the simple shape)
window.needFG=L=>Promise.all(L.map(keyOf).filter(Boolean).map(k=>loadFG(k).catch(()=>null)));
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
function prep(d){if(d.geo)return d;
  d.tx=d.tex.map(t=>{const x=new T.Texture(),im=new Image();x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=4;im.onload=()=>{x.image=im;x.needsUpdate=true};im.src=t.d;return x});
  d.geo=d.parts.map(p=>{const g=new T.BufferGeometry();
    const q=new Int16Array(bytes(p.p)),f=new Float32Array(q.length);for(let k=0;k<q.length;k++)f[k]=q[k]/32767;g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(p.n)),3,true));
    if(p.u)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bytes(p.u)),2));
    const i=bytes(p.i);g.setIndex(new T.BufferAttribute(p.w===4?new Uint32Array(i):new Uint16Array(i),1));g.computeBoundingSphere();g.userData.keep=1;
    p.p=p.n=p.u=p.i=null;return g});
  d.tex.forEach(t=>t.d=null);return d}
const REG={eng:'engine',cock:'cockpit',sens:'sensor',tail:'tail',fuel:'fuel'};
const ball=new T.SphereGeometry(1,20,14);ball.userData.keep=1;
window.hasFG=a=>{const k=keyOf(a);return!!(k&&FG[k])};
window.buildFG=function(a){const key=keyOf(a),d=prep(FG[key]),G=new T.Group(),gear=new T.Group(),body=new T.Group(),props=[],spin={},parts={engine:[],cockpit:[],sensor:[],tail:[],fuel:[]};G.add(body,gear);
  d.parts.forEach((p,j)=>{const clear=p.tr>.05,al=p.t>=0&&d.tex[p.t].a;
    const m=new T.MeshStandardMaterial({color:new T.Color(...p.rgb).multiplyScalar(.85),map:p.t>=0?d.tx[p.t]:null,metalness:clear?.9:.18,roughness:clear?.05:.5,side:T.DoubleSide,transparent:clear,opacity:clear?Math.max(.25,1-p.tr):1,depthWrite:!clear,alphaTest:al&&!clear?.3:0});
    const me=new T.Mesh(d.geo[j],m);
    if(p.c.startsWith('prop')){let h=spin[p.c];if(!h){h=spin[p.c]=new T.Group();h.position.set(...p.o);props.push(h);body.add(h)}me.position.set(-h.position.x,-h.position.y,-h.position.z);h.add(me)}
    else{(p.c==='gear'?gear:body).add(me);if(p.v&&REG[p.v])parts[REG[p.v]].push(me)}});
  // regions the model's part names don't cover get a marker at the usual place, shown only in the weak-spot view
  const hx=d.size[0]/d.S/2,hy=d.size[1]/d.S/2,hz=d.size[2]/d.S/2,big=a.len>30;
  const mark=(k,x,y,sx,sy,sz)=>{if(parts[k].length)return;const me=new T.Mesh(ball,new T.MeshStandardMaterial());me.position.set(x*hx,y*hy,0);me.scale.set(sx*hx,sy*hx,sz*hx);me.visible=false;body.add(me);parts[k].push(me)};
  mark('sensor',.93,0,.06,.05,.05);mark('cockpit',big?.86:.55,big?.1:.3,big?.06:.12,.04,.04);mark('engine',-.82,.05,.12,.06,.12);mark('fuel',-.05,0,.25,.03,Math.min(.6,hz/hx*.6));
  G.scale.setScalar(a.len/(2*hx));
  const R=new T.Group();R.add(G);R.userData={parts,props,gear,body,fg:d,R:a.len/2};return R};
})();
