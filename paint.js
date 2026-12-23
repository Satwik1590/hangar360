// Paint for the aircraft. Many real aircraft are plain grey, so this site shows them in calm made-up colours by
// default; "Real" always brings the real paint back. Planes that already have a colourful livery or camouflage start in
// their real paint. Panel lines, windows, markings and tyres of the model still show through the paint.
(function(){
const P=[
 {n:'Navy',c:'#28497C',a:'#E9E1CC'},{n:'Brick red',c:'#9E3B33',a:'#EFE8DA'},{n:'Sand',c:'#B58A4C',a:'#33435C'},
 {n:'Sage green',c:'#547A60',a:'#EADFC4'},{n:'Slate',c:'#4F6078',a:'#C98A4B'},{n:'Steel blue',c:'#5F8FB8',a:'#F0ECE2'},{n:'White',c:'#F1F4F9',a:'#28497C'}];
const WHITE=6,own=a=>typeof STANDIN==='undefined'||!STANDIN[a.name]; // own: not a stand-in
const FIX={ // chosen by hand; -1 = start in the real paint
 'F-22 Raptor':0,'F-35A Lightning II':4,'F-35B Lightning II':3,'F-15C Eagle':5,'F-16 Block 70 Viper':1,'F-4 Phantom II':2,'F-117 Nighthawk':4,'F-104 Starfighter':1,'F-86 Sabre':0,
 'A-10C Thunderbolt II':3,'SR-71 Blackbird':-1,'U-2 Dragon Lady':5,'B-2 Spirit':4,'B-52H Stratofortress':0,'B-1B Lancer':2,'C-130J Super Hercules':3,'V-22 Osprey':5,'MQ-9 Reaper':1,
 'AH-64E Apache':3,'UH-60 Black Hawk':1,'Su-57 Felon':2,'Su-27 Flanker':0,'MiG-29 Fulcrum':1,'MiG-21 Fishbed':3,'MiG-15':1,'Tu-95 Bear':5,'Il-76':0,'Mirage 2000':0,'Eurofighter Typhoon':1,'Gripen E':5,
 'Spitfire':-1,'Bf 109':-1,'P-51 Mustang':-1,'Me 262':-1,'B-17 Flying Fortress':-1,'Mi-24 Hind':-1,'Su-25 Frogfoot':-1,'Mirage III':-1,'Harrier GR.3':-1,'An-225 Mriya':-1,'BAE Hawk':1,
 'Wright Flyer':-1,'Boeing 737-800':6,'Boeing 747-8':6,'Bombardier CRJ900':6,'De Havilland Dash 8-400':6,'A6M Zero':-1};
const civil=a=>/Airliner|Regional|Business|General|Historic/.test(a.cat);
const def=a=>a.name in FIX&&own(a)?FIX[a.name]:civil(a)?(own(a)?-1:WHITE):a.id%WHITE;
// airliner models carry airline names: as look-alikes they keep only dark, colourless details such as windows (the 777 none: its airline name is dark too)
const livery=a=>!own(a)&&/^(Boeing|Airbus|Bombardier|De Havilland|Pilatus|Concorde)/.test(STANDIN[a.name]);
const API={list:P,def,own};
if(typeof module!=='undefined'&&module.exports)module.exports=API;
if(typeof window!=='undefined')window.PAINT=API;
if(typeof THREE==='undefined')return;
const T=THREE,lin=h=>new T.Color(h).convertSRGBToLinear();
// typical brightness of a texture, so that paint keeps the model's own light and dark details
API.level=(im,out)=>{try{const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.drawImage(im,0,0,48,48);const d=x.getImageData(0,0,48,48).data,L=[];
  for(let i=0;i<d.length;i+=4)if(d[i+3]>128){const f=v=>Math.pow(v/255,2.2);L.push(.2126*f(d[i])+.7152*f(d[i+1])+.0722*f(d[i+2]))}
  L.sort((p,q)=>p-q);if(L.length)out.value=Math.max(.012,L[Math.floor(L.length*.55)])}catch(e){}};
function hook(s){const U=this.userData.pu;for(const k in U)if(k[0]==='p')s.uniforms[k]=U[k];
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 pM;varying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(pM*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float pOn;uniform float pL;uniform float pS;uniform float pY;uniform vec3 pC;uniform vec3 pA;uniform vec3 pB;varying vec3 vP;')
  .replace('#include <map_fragment>',`#include <map_fragment>
  if(pOn>.5){vec3 s0=diffuseColor.rgb;float lu=dot(s0,vec3(.2126,.7152,.0722)),mx=max(s0.r,max(s0.g,s0.b)),mn=min(s0.r,min(s0.g,s0.b));
    float keep=smoothstep(.72,.9,(mx-mn)/max(mx,.001))*step(.06,mx)*step(pS,.5);
    vec3 q=vP/pB;float az=abs(q.z);
    float ac=step(.86,az);
    ac=max(ac,step(q.x,-.42)*step(.42,q.y));ac=max(ac,step(az,.17)*step(vP.y,pY));
    float win=step(pS,2.5)*smoothstep(.3,.1,lu/pL)*(1.-smoothstep(.25,.45,(mx-mn)/max(mx,.001)));
    float sh=pS<.5?clamp(.45+.6*lu/pL,.22,1.15):pS<1.5?clamp(.68+.34*lu/pL,.6,1.03):mix(1.,.4,win);
    vec3 c=mix(pC,pA,ac)*sh;
    diffuseColor.rgb=mix(c,s0,keep);}`)}
// prepares every painted part of one aircraft (root = the group from buildFG / buildAircraft, in metres)
API.fit=(root,a)=>{root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),U=[],skip=new Set();
  const b=new T.Box3(),t=new T.Box3(),D=root.userData;(D.props||[]).forEach(p=>p.traverse(o=>skip.add(o)));if(D.gear)D.gear.traverse(o=>skip.add(o));
  const L=[];root.traverse(o=>{if(!o.isMesh||skip.has(o)||!o.visible||o.userData.noPaint||!o.material||!o.material.isMeshStandardMaterial)return;const m=o.material;if(m.transparent)return;
    if(D.bodyMat?m!==D.bodyMat&&m!==D.accentMat:!m.map&&Math.max(m.color.r,m.color.g,m.color.b)<.1)return;L.push(o)});
  L.forEach(o=>{const M=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(t.copy(o.geometry.boundingBox).applyMatrix4(M))});
  const B=new T.Vector3(Math.max(b.max.x,.1),Math.max(b.max.y,.1),Math.max(b.max.z,-b.min.z,.1));
  L.forEach(o=>{const m=o.material=o.material.clone(),c=m.color,f=v=>Math.pow(v,2.2);
    const lv=m.map&&m.map.lv?m.map.lv:{value:Math.max(.012,.2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b))};
    const u={m,r:m.roughness,e:m.envMapIntensity,yb:b.min.y+B.x*.108,pOn:{value:0},pY:{value:-1e6},pS:{value:own(a)?0:livery(a)?(/777/.test(STANDIN[a.name])?3:2):1},pL:lv,pC:{value:new T.Color()},pA:{value:new T.Color()},pB:{value:B},pM:{value:new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)}};
    m.userData=Object.assign({},m.userData);Object.defineProperty(m.userData,'pu',{value:u,enumerable:false,configurable:true});m.onBeforeCompile=hook;U.push(u)});
  D.paint=U;D.pa=a;return root};
API.set=(root,i)=>{const a=root.userData.pa||{id:0},p=P[i]&&{c:P[i].c,a:i===WHITE?P[a.id%WHITE].c:P[i].a};(root.userData.paint||[]).forEach(u=>{u.pOn.value=p?1:0;u.m.roughness=p?.62:u.r;u.m.envMapIntensity=p?.62:u.e;u.pY.value=i===WHITE&&a.shape!=='bwb'?u.yb:-1e6;if(p){u.pC.value.copy(lin(p.c));u.pA.value.copy(lin(p.a))}})};
})();
