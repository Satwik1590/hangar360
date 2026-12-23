// Procedural low-poly aircraft. Axes: x forward (nose at +L/2), y up, z right.
// Returns a THREE.Group with userData.parts = {engine:[], cockpit:[], fuel:[], tail:[], sensor:[]} and userData.props (spinners)
(function(){
if(!window.THREE)return;
const T = THREE, D = Math.PI/180;
const SH = {
  al:{r:.052,wx:.52,wy:-.6,sw:28,rc:.2,tc:.3,tail:'conv',eng:'wing'},
  aj:{r:.06,wx:.5,wy:-.6,sw:37,rc:.22,tc:.28,tail:'conv',eng:'wing',hump:1},
  awacs:{r:.052,wx:.52,wy:-.6,sw:30,rc:.2,tc:.3,tail:'conv',eng:'wing',dome:1},
  at:{r:.055,wx:.56,wy:-.6,sw:25,rc:.18,tc:.35,tail:'T',eng:'rear'},
  at3:{r:.055,wx:.56,wy:-.6,sw:30,rc:.18,tc:.35,tail:'T',eng:'rear',eng3:1},
  bz:{r:.06,wx:.55,wy:-.6,sw:30,rc:.18,tc:.35,tail:'T',eng:'rear'},
  tr:{r:.08,wx:.55,wy:.85,sw:25,rc:.16,tc:.35,tail:'T',eng:'wing'},
  tp:{r:.06,wx:.55,wy:.85,sw:2,rc:.09,tc:.6,tail:'T',eng:'prop'},
  tp4:{r:.075,wx:.55,wy:.85,sw:3,rc:.12,tc:.55,tail:'conv',eng:'prop'},
  prop2:{r:.07,wx:.6,wy:-.6,sw:8,rc:.18,tc:.45,tail:'conv',eng:'prop'},
  prop1:{r:.08,wx:.62,wy:.9,sw:0,rc:.18,tc:.7,tail:'conv',eng:'nose'},
  ww2:{r:.07,wx:.62,wy:-.5,sw:4,rc:.22,tc:.55,tail:'conv',eng:'auto',canopy:1},
  ww2b:{r:.075,wx:.6,wy:-.2,sw:6,rc:.16,tc:.4,tail:'conv',eng:'prop'},
  tu95:{r:.06,wx:.52,wy:0,sw:35,rc:.14,tc:.35,tail:'conv',eng:'prop'},
  b52:{r:.055,wx:.55,wy:.85,sw:35,rc:.14,tc:.35,tail:'conv',eng:'wing',tallFin:1},
  f:{r:.06,wx:.42,wy:0,sw:42,rc:.36,tc:.25,tail:'twin',eng:'int',canopy:1,flat:.75},
  f1:{r:.065,wx:.45,wy:0,sw:38,rc:.33,tc:.3,tail:'conv',eng:'int',canopy:1,flat:.8},
  d:{r:.065,wx:.38,wy:0,sw:58,rc:.55,tc:.05,tail:'fin',eng:'int',canopy:1},
  cd:{r:.065,wx:.36,wy:0,sw:53,rc:.5,tc:.1,tail:'fin',eng:'int',canopy:1,canard:1},
  st:{r:.065,wx:.4,wy:0,sw:42,rc:.42,tc:.2,tail:'cant',eng:'int',canopy:1,flat:.6,stealth:1},
  st1:{r:.07,wx:.42,wy:0,sw:35,rc:.4,tc:.25,tail:'cant',eng:'int',canopy:1,flat:.65,stealth:1},
  stc:{r:.06,wx:.36,wy:0,sw:45,rc:.42,tc:.15,tail:'cant',eng:'int',canopy:1,flat:.6,canard:1,stealth:1,noStab:1},
  sw:{r:.06,wx:.5,wy:.2,sw:62,rc:.3,tc:.25,tail:'conv',eng:'int',canopy:1,flat:.85},
  sr:{r:.045,wx:.35,wy:0,sw:60,rc:.5,tc:.08,tail:'nac',eng:'nac',canopy:1},
  glider:{r:.05,wx:.55,wy:0,sw:0,rc:.12,tc:.5,tail:'conv',eng:'int',canopy:1},
  a10:{r:.065,wx:.55,wy:-.5,sw:0,rc:.16,tc:.6,tail:'twinH',eng:'rearTop',canopy:1},
  uav:{r:.06,wx:.55,wy:0,sw:2,rc:.09,tc:.5,tail:'V',eng:'pusher'},
  xjet:{r:.035,wx:.35,wy:-.3,sw:55,rc:.3,tc:.15,tail:'T',eng:'top',canopy:1},
  concorde:{r:.04,wx:.35,wy:-.6,sw:60,rc:.55,tc:.05,tail:'fin',eng:'box'},
  fw:{fw:1,sw:33,tc:.06,eng:'buried'},
  bwb:{fw:1,sw:38,tc:.1,eng:'topRear',bwb:1},
  biplane:{r:.03,wx:.5,wy:-.2,sw:0,rc:.15,tc:1,tail:'none',eng:'pusher2',bi:1},
  heli:{heli:1},tilt:{tilt:1}
};
const COL = {Fighter:0x8a939c,Interceptor:0x8a939c,Attack:0x7f8a78,Bomber:0x5f666e,Reconnaissance:0x2b2f33,'AEW&C':0xc9cdd1,Tanker:0xb9bec3,
  Transport:0x8f989c,'Electronic warfare':0x8a939c,Drone:0xb9bec3,Experimental:0xf2f2f2,Helicopter:0x6b7560,Trainer:0xe8e8e8,Historic:0xd8c9a3};
function mat(c,o={}){return new T.MeshStandardMaterial(Object.assign({color:c,metalness:.25,roughness:.42,side:T.DoubleSide},o))}
function wing(rx,rc,tc,sweep,s,th){ // planform in XY (y = span), extruded, then laid flat; returns right half
  const sh=new T.Shape(),dx=Math.tan(sweep*D)*s;
  sh.moveTo(rx,0);sh.lineTo(rx-dx,s);sh.lineTo(rx-dx-rc*tc,s);sh.lineTo(rx-rc,0);sh.lineTo(rx,0);
  const b=th*.4,d=th*.2,g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:Math.min(b,rc*.04),bevelSegments:3,curveSegments:4});g.rotateX(Math.PI/2);g.translate(0,d/2,0);return g;
}
function pair(g,m,parent,tag,parts){[1,-1].forEach(k=>{const me=new T.Mesh(g.clone(),m);if(k<0)me.scale.z=-1;parent.add(me);if(tag)parts[tag].push(me)});}
function fin(x0,c,h,sweep,th){const sh=new T.Shape(),dx=Math.tan(sweep*D)*h;
  sh.moveTo(x0,0);sh.lineTo(x0-dx,h);sh.lineTo(x0-dx-c*.45,h);sh.lineTo(x0-c,0);sh.lineTo(x0,0);
  const b=th*.4,d=th*.2,g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:Math.min(b,c*.04),bevelSegments:3});g.translate(0,0,-d/2);return g;}
function pod(len,r){const g=new T.CylinderGeometry(r,r*.85,len,28);g.rotateZ(Math.PI/2);return g;}
function prop(r,blades=4){const g=new T.Group();const bm=mat(0x222222);for(let i=0;i<blades;i++){const b=new T.Mesh(new T.BoxGeometry(r*.06,r*2,r*.12),bm);b.rotation.x=i*Math.PI/blades;g.add(b)}
  const disc=new T.Mesh(new T.CircleGeometry(r,24),new T.MeshBasicMaterial({color:0x999999,transparent:true,opacity:.12,side:T.DoubleSide}));disc.rotation.y=Math.PI/2;g.add(disc);return g;}

// The 1903 Wright Flyer, built by hand from its published sizes: two cloth wings, a double elevator in front,
// two pusher propellers and two rudders behind, and the pilot lying down on the lower wing.
function wright(a){
  const G=new T.Group(),gear=new T.Group(),parts={engine:[],cockpit:[],fuel:[],tail:[],sensor:[]},props=[],S=a.span/2;
  const cloth=mat(0xf1e4c6,{metalness:0,roughness:.85}),wood=mat(0xa8713a,{metalness:0,roughness:.6}),iron=mat(0x3a3f46,{metalness:.6}),suit=mat(0x2b4a7d,{metalness:0,roughness:.8}),skin=mat(0xe0a877,{metalness:0,roughness:.7});
  G.add(gear);
  const sheet=(c,s,y,x,tag)=>{const sh=new T.Shape();sh.moveTo(c/2,0);sh.bezierCurveTo(c*.42,c*.09,0,c*.085,-c/2,0);sh.bezierCurveTo(0,c*.06,c*.4,c*.06,c/2,0);
    const g=new T.ExtrudeGeometry(sh,{depth:s*2,bevelEnabled:false,curveSegments:16});g.translate(0,0,-s);const m=new T.Mesh(g,cloth);m.position.set(x,y,0);G.add(m);if(tag)parts[tag].push(m);return m};
  const rod=(p,q,r,m=wood,to=G)=>{const A=new T.Vector3(...p),B=new T.Vector3(...q),d=B.clone().sub(A),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());to.add(o);return o};
  const c=1.98,lo=-.6,hi=1.28;sheet(c,S,lo,0);sheet(c,S,hi,0);
  for(let i=-4;i<=4;i++){const z=i*S*.235;rod([c*.42,lo+.05,z],[c*.42,hi,z],.028);rod([-c*.38,lo+.05,z],[-c*.38,hi,z],.028);
    if(i<4&&i!==0&&i!==-1){const z2=(i+1)*S*.235;rod([c*.42,lo,z],[c*.42,hi,z2],.007,iron);rod([c*.42,hi,z],[c*.42,lo,z2],.007,iron)}}
  for(let i=0;i<=38;i++){const z=-S+i*S/19;[lo,hi].forEach(y=>{const r=new T.Mesh(new T.BoxGeometry(c*.96,.018,.02),wood);r.position.set(0,y+c*.062,z);G.add(r)})}
  // front elevator and its booms, on the landing skids
  [-1,1].forEach(k=>{rod([-1,-1.15,k*.75],[2.6,-1.15,k*.75],.045,wood,gear);rod([2.6,-1.15,k*.75],[3.05,-.1,k*.7],.04);rod([.8,lo,k*.75],[.8,-1.15,k*.75],.035,wood,gear);rod([-.8,lo,k*.75],[-.8,-1.15,k*.75],.035,wood,gear);rod([.83,hi,k*.75],[3.0,.35,k*.7],.03);rod([.83,lo,k*.75],[3.0,-.2,k*.7],.03)});
  sheet(.75,1.95,-.2,3.0);sheet(.75,1.95,.42,3.0);[-1.6,-.7,.7,1.6].forEach(z=>rod([3,-.2,z],[3,.44,z],.02));
  // twin rudders
  [-.28,.28].forEach(z=>{const r=new T.Mesh(new T.BoxGeometry(.6,1.75,.03),cloth);r.position.set(-2.75,.35,z);G.add(r);parts.tail.push(r);rod([-2.45,-.52,z],[-2.45,1.22,z],.02);[hi-.1,lo+.15].forEach(y=>rod([-c*.4,y,z*2.4],[-2.5,y*.8+.05,z],.022))});
  // two big slow propellers turned by chains
  [-1,1].forEach(k=>{const p=new T.Group();p.position.set(-1.45,.34,k*1.55);const b=new T.Mesh(new T.BoxGeometry(.05,2.55,.2),wood);b.rotation.y=.3;p.add(b);const h=new T.Mesh(new T.SphereGeometry(.07,12,8),iron);p.add(h);p.rotation.x=.5*k;G.add(p);props.push(p);rod([-c*.3,.34,k*1.55],[-1.45,.34,k*1.55],.035,iron);rod([-.2,-.35,.45],[-c*.35,.34,k*1.55],.012,iron)});
  const e=new T.Mesh(new T.BoxGeometry(.75,.32,.45),iron);e.position.set(-.05,lo+.33,.45);G.add(e);parts.engine.push(e);const rad=new T.Mesh(new T.BoxGeometry(.06,1.2,.16),iron);rad.position.set(.75,.35,.35);G.add(rad);
  // the pilot
  const b=new T.Mesh(new T.CylinderGeometry(.17,.14,.75,14),suit);b.rotation.z=Math.PI/2;b.position.set(.35,lo+.33,-.35);G.add(b);parts.cockpit.push(b);const hd=new T.Mesh(new T.SphereGeometry(.13,18,14),skin);hd.position.set(.88,lo+.43,-.35);G.add(hd);const cap=new T.Mesh(new T.SphereGeometry(.137,18,10,0,Math.PI*2,0,Math.PI/2),iron);cap.position.set(.87,lo+.45,-.35);G.add(cap);
  [-.45,-.25].forEach(z=>rod([0,lo+.3,z],[-.85,lo+.24,z],.07,suit));
  G.userData={bodyMat:cloth,parts,props,gear,R:.6};return G}
window.buildAircraft=function(a){
  if(a.shape==='biplane')return wright(a);
  const c=SH[a.shape]||SH.al, L=a.len, s=a.span/2, G=new T.Group(), parts={engine:[],cockpit:[],fuel:[],tail:[],sensor:[]}, props=[];
  const isCivil=/Airliner|Regional|Business|General/.test(a.cat);
  const body=mat(isCivil?0xf3f4f6:(c.stealth?0x4a5157:(COL[a.cat]||0x9aa3aa)));
  const dark=mat(0x2a2f35), glass=mat(0x16304a,{metalness:.95,roughness:.06,envMapIntensity:1.6}), accent=mat(isCivil?0x1f5fa8:0x5a6168), engM=mat(0x9097a0,{metalness:.7});
  const gear=new T.Group();G.add(gear);
  if(c.heli||c.tilt){return heli(a,c,G,parts,props,body,dark,glass,engM,gear)}
  const R=L*(c.r||.05), wy=(c.wy||0)*R;
  if(c.fw){ // flying wing / blended wing body
    const th=L*.09, w=wing(L*.5,L*.98,c.tc,c.sw,s,th*.35);
    pair(w,body,G,'fuel',parts);
    const cb=new T.Mesh(new T.SphereGeometry(1,48,24),body);cb.scale.set(L*.5,th*(c.bwb?1.4:1),s*.18);G.add(cb);
    const cp=new T.Mesh(new T.SphereGeometry(1,32,20),glass);cp.scale.set(L*.08,th*.5,s*.06);cp.position.set(L*.3,th*(c.bwb?1.1:.75),0);G.add(cp);parts.cockpit.push(cp);
    const n=Math.max(a.eng,1);
    for(let i=0;i<n;i++){const z=(n===1?0:((i/(n-1))-.5)*s*.5)||0;
      const e=new T.Mesh(pod(L*(c.bwb?.25:.35),th*.35),c.bwb?engM:body);e.position.set(c.bwb?-L*.22:-L*.05,th*(c.bwb?1.4:.6),z);G.add(e);parts.engine.push(e);
      const ex=new T.Mesh(new T.CircleGeometry(th*.3,12),dark);ex.rotation.y=-Math.PI/2;ex.position.set(e.position.x-L*(c.bwb?.125:.175),e.position.y,z);G.add(ex);}
    if(c.bwb){pair(fin(-L*.35,L*.15,L*.12,40,.15).translate(0,th*1.2,s*.15),body,G,'tail',parts)}
    addGear(gear,L,s*.25,-th*.4,dark);G.userData={bodyMat:body,parts,props,gear,R:th};return G;
  }
  // fuselage
  const pts=[],nose=c.stealth?.22:(c.r<.05?.2:.13),tl=.2;
  for(let i=0;i<=48;i++){const t=i/48;let r;
    if(t>1-nose){const u=(t-(1-nose))/nose;r=R*Math.sqrt(Math.max(0,1-u*u))*(c.stealth?(1-u*.5):1)}
    else if(t<tl){const u=t/tl;r=R*(.35+.65*Math.sin(u*Math.PI/2))}else r=R;
    if(c.eng==='int'&&t<.02)r=R*.75;
    pts.push(new T.Vector2(Math.max(r,.001),(t-.5)*L));}
  const fg=new T.LatheGeometry(pts,c.stealth?6:40);fg.rotateZ(-Math.PI/2);if(c.flat)fg.scale(1,c.flat,1);if(c.stealth)fg.rotateX(Math.PI/6);
  if(c.stealth){body.flatShading=true}const fus=new T.Mesh(fg,body);G.add(fus);parts.fuel.push(fus);
  if(c.hump){const h=new T.Mesh(new T.SphereGeometry(1,36,20),body);h.scale.set(L*.18,R*.9,R*.8);h.position.set(L*.3,R*.6,0);G.add(h)}
  if(isCivil||/Transport|Tanker|AEW/.test(a.cat)&&!c.canopy){ // cheat line + windows strip
    const st=new T.Mesh(new T.BoxGeometry(L*.8,R*.12,R*2.02),accent);st.position.set(-L*.02,-R*.15,0);G.add(st);
    if(a.pax){const wn=new T.Mesh(new T.BoxGeometry(L*.65,R*.08,R*2.01),dark);wn.position.set(0,R*.3,0);G.add(wn)}}
  // cockpit
  if(c.canopy){const cp=new T.Mesh(new T.SphereGeometry(1,36,20,0,Math.PI*2,0,Math.PI/2),glass);cp.scale.set(L*(a.crew>1?.14:.09),R*.85,R*.55);
    cp.position.set(L*(c.stealth?.25:.28),R*(c.flat||1)*.75,0);G.add(cp);parts.cockpit.push(cp);}
  else{const ws=new T.Mesh(new T.BoxGeometry(R*.4,R*.35,R*1.4),glass);ws.position.set(L*.5-L*nose*.45,R*.45,0);ws.rotation.z=-.5;G.add(ws);parts.cockpit.push(ws);}
  // radar nose
  if(a.radar>0){const rn=new T.Mesh(new T.ConeGeometry(R*.45,L*nose*.6,12),dark);rn.rotation.z=-Math.PI/2;rn.position.set(L*.5-L*nose*.25,c.stealth?0:0,0);rn.visible=false;G.add(rn);parts.sensor.push(rn);}
  // wings
  const wx=L*(.5-c.wx)+L*c.rc*.5, rc=L*c.rc, wth=Math.max(R*.18,.15);
  const wg=wing(wx,rc,c.tc,c.sw,s,wth);wg.translate(0,wy,0);pair(wg,body,G,'fuel',parts);
  if(c.bi){const w2=wing(wx,rc,c.tc,0,s,wth);w2.translate(0,wy+L*.3,0);pair(w2,body,G,null,parts)}
  if(c.canard){const cg=wing(L*.3,L*.1,.4,40,s*.35,wth*.7);pair(cg,body,G,null,parts)}
  if(/^(f|f1|st|st1)$/.test(a.shape)){const lx=wing(wx+L*.15,L*.2,.1,70,s*.25,wth);pair(lx,body,G,null,parts)} // LERX
  // tail
  const tx=-L*.5+L*.18, fh=(c.tallFin?2.2:1.6)*R+L*.08;
  if(c.tail==='conv'||c.tail==='T'){
    const f=new T.Mesh(fin(tx+L*.02,L*.13,fh,40,wth),body);f.position.y=R*.6;G.add(f);parts.tail.push(f);
    const hy=c.tail==='T'?R*.6+fh*.95:R*.1;pair(wing(tx-L*.03,L*.09,.45,32,s*.35,wth*.7).translate(0,hy,0),body,G,'tail',parts);}
  if(c.tail==='fin'){const f=new T.Mesh(fin(tx+L*.05,L*.2,fh,50,wth),body);f.position.y=R*.5;G.add(f);parts.tail.push(f);}
  if(c.tail==='twin'||c.tail==='cant'||c.tail==='twinH'){
    [1,-1].forEach(k=>{const f=new T.Mesh(fin(tx+L*.03,L*.14,fh*.85,40,wth),body);f.position.set(0,R*.4,k*(c.tail==='twinH'?s*.35:R*.9));if(c.tail==='cant')f.rotation.x=-k*25*D;if(c.tail==='twinH')f.position.y=R*.2;G.add(f);parts.tail.push(f)});
    if(!c.noStab)pair(wing(tx-L*.01,L*.12,.4,40,s*(c.tail==='twinH'?.38:.45),wth*.7).translate(0,0,0),body,G,'tail',parts);}
  if(c.tail==='V'){[1,-1].forEach(k=>{const f=new T.Mesh(fin(tx,L*.1,s*.25,30,wth),body);f.rotation.x=k*(180-45)*D+Math.PI;f.position.y=R*.3;G.add(f);parts.tail.push(f)})}
  if(c.tail==='nac'){[1,-1].forEach(k=>{const f=new T.Mesh(fin(-L*.25,L*.12,R*3,35,wth),body);f.position.set(0,R*.5,k*s*.45);f.rotation.x=-k*15*D;G.add(f);parts.tail.push(f)})}
  // engines
  const n=Math.max(a.eng,1), sweepAt=z=>wx-Math.tan(c.sw*D)*z;
  const spanPos=n<=2?[.35]:n===3?[.35]:n===4?[.33,.62]:[.3,.5,.7,.85];
  if(c.eng==='wing'||c.eng==='box'||(c.eng==='auto'&&n>1)){
    const big=c.eng==='box', er=big?R*.5:Math.max(R*(n>=4?.38:.55),.3), el=big?L*.2:L*(n>=4?.09:.12);
    spanPos.forEach(f=>{[1,-1].forEach(k=>{const z=k*s*f, pairN=n>4?2:1;
      for(let j=0;j<pairN;j++){const e=new T.Mesh(big?new T.BoxGeometry(el,R*.6,R*1.3):pod(el,er*(pairN>1?.7:1)),engM);
        e.position.set(sweepAt(Math.abs(z))-rc*.1+el*.2,wy-(c.wy>0?-er*.2:er*1.3),z+(pairN>1?(j-.5)*er*1.5:0));G.add(e);parts.engine.push(e);
        if(!big){const ri=new T.Mesh(new T.TorusGeometry(er*.95,er*.08,8,32),dark);ri.rotation.y=Math.PI/2;ri.position.copy(e.position);ri.position.x+=el/2;G.add(ri)}}})});
    if(c.eng3||n===3&&a.shape==='at3'){}
  }
  if(c.eng==='rear'||c.eng==='rearTop'){[1,-1].forEach(k=>{const e=new T.Mesh(pod(L*.13,R*.5),engM);e.position.set(-L*.26,R*(c.eng==='rearTop'?.9:.35),k*R*(c.eng==='rearTop'?1.1:1.55));G.add(e);parts.engine.push(e)});
    if(c.eng3){const e=new T.Mesh(pod(L*.12,R*.45),engM);e.position.set(-L*.3,R*1.25,0);G.add(e);parts.engine.push(e)}}
  if(c.eng==='int'||c.eng==='top'||c.eng==='nac'){
    for(let i=0;i<n;i++){const z=n===1?0:(i?1:-1)*(c.eng==='nac'?s*.45:R*.45);
      const e=new T.Mesh(pod(L*(c.eng==='nac'?.6:.25),R*(c.eng==='nac'?.6:n>1?.45:.6)),c.eng==='nac'?body:engM);
      e.position.set(c.eng==='nac'?-L*.1:-L*.38,c.eng==='top'?R*.9:0,z);if(c.eng==='int')e.visible=false;G.add(e);parts.engine.push(e);
      const ex=new T.Mesh(new T.CylinderGeometry(R*(n>1?.38:.5),R*(n>1?.42:.55),L*.04,12),dark);ex.rotation.z=Math.PI/2;ex.position.set(c.eng==='nac'?-L*.4:-L*.5,e.position.y,z);G.add(ex);parts.engine.push(ex);}}
  if(c.eng==='prop'||c.eng==='nose'||c.eng==='pusher'||c.eng==='pusher2'||(c.eng==='auto'&&n===1)){
    const pr=c.eng==='nose'||c.eng==='auto'?R*1.4:c.eng==='pusher'?R*1.2:Math.min(s*.16,R*1.8);
    const places=(c.eng==='prop')?(n===4?[.3,.6]:[.33]).flatMap(f=>[f,-f]):[0];
    places.forEach(f=>{const z=f*s;const x=(c.eng==='prop')?sweepAt(Math.abs(z))+L*.04:c.eng.startsWith('pusher')?-L*.5:L*.5+R*.1;
      if(c.eng==='prop'){const nc=new T.Mesh(pod(L*.12,R*.3),engM);nc.position.set(x-L*.05,wy+(c.wy>0?-R*.1:R*.1),z);G.add(nc);parts.engine.push(nc)}
      else{const nc=new T.Mesh(new T.SphereGeometry(R*.35,8,6),engM);nc.position.set(x,0,z);G.add(nc);parts.engine.push(nc)}
      const p=prop(pr,c.eng==='nose'?2:4);p.position.set(x+(c.eng.startsWith('pusher')?-R*.1:R*.1),c.eng==='prop'?wy+(c.wy>0?-R*.1:R*.1):0,z);G.add(p);props.push(p);});}
  if(c.eng==='topRear'){}
  if(c.dome){const d=new T.Mesh(new T.CylinderGeometry(L*.11,L*.11,R*.35,32),mat(0x333a42));d.position.set(-L*.12,R*2.1,0);G.add(d);parts.sensor.push(d);
    const strut=new T.Mesh(new T.BoxGeometry(L*.04,R*1.2,R*.2),body);strut.position.set(-L*.12,R*1.3,0);G.add(strut);}
  addGear(gear,L,Math.max(R*1.2,s*(c.wy>0?.12:.2)),-R*(c.flat||1)*1.1,dark);
  G.userData={bodyMat:body,parts,props,gear,R};return G;
};
function addGear(g,L,w,y,m){const leg=(x,z,h)=>{const s=new T.Mesh(new T.CylinderGeometry(.06*Math.sqrt(L),.06*Math.sqrt(L),h,6),m);s.position.set(x,y-h/2,z);g.add(s);
  const wh=new T.Mesh(new T.CylinderGeometry(.18*Math.sqrt(L)*.6,.18*Math.sqrt(L)*.6,.12*Math.sqrt(L),12),m);wh.rotation.x=Math.PI/2;wh.position.set(x,y-h,z);g.add(wh)};
  const h=L*.06;leg(L*.33,0,h);leg(-L*.05,w,h);leg(-L*.05,-w,h);g.userData.h=h-y;}
function heli(a,c,G,parts,props,body,dark,glass,engM,gear){
  const L=a.len,R=L*.09;
  if(c.tilt){const f=new T.Mesh(T.CapsuleGeometry?new T.CapsuleGeometry(R,L*.6,6,12):new T.CylinderGeometry(R,R,L*.8,12),body);f.rotation.z=Math.PI/2;G.add(f);parts.fuel.push(f);
    const w=new T.Mesh(new T.BoxGeometry(L*.12,R*.25,a.span*.75),body);w.position.y=R*1.1;G.add(w);parts.fuel.push(w);
    [1,-1].forEach(k=>{const n=new T.Mesh(pod(L*.25,R*.45),engM);n.rotation.z=0;n.position.set(0,R*1.1,k*a.span*.38);G.add(n);parts.engine.push(n);
      const p=prop(a.span*.3,3);p.rotation.z=Math.PI/2;p.position.set(0,R*1.1+L*.02,k*a.span*.38);p.userData.vertical=1;G.add(p);props.push(p)});
    [1,-1].forEach(k=>{const t=new T.Mesh(fin(-L*.32,L*.12,R*1.4,25,.15),body);t.position.z=k*R*1.2;t.position.y=R*.3;G.add(t);parts.tail.push(t)});
  }else{
    const f=new T.Mesh(new T.SphereGeometry(1,36,24),body);f.scale.set(L*.25,R*1.2,R*1.1);f.position.x=L*.15;G.add(f);parts.fuel.push(f);
    const boom=new T.Mesh(new T.CylinderGeometry(R*.18,R*.4,L*.55,8),body);boom.rotation.z=Math.PI/2;boom.position.set(-L*.25,R*.2,0);G.add(boom);parts.tail.push(boom);
    const t=new T.Mesh(fin(-L*.45,L*.08,R*1.6,30,.12),body);t.position.y=R*.2;G.add(t);parts.tail.push(t);
    const tr=prop(R*.9,2);tr.rotation.y=Math.PI/2;tr.position.set(-L*.5,R*1.2,R*.2);tr.userData.tail=1;G.add(tr);props.push(tr);
    const cp=new T.Mesh(new T.SphereGeometry(1,32,20),glass);cp.scale.set(L*.1,R*.7,R*.8);cp.position.set(L*.34,R*.4,0);G.add(cp);parts.cockpit.push(cp);
    const e=new T.Mesh(pod(L*.18,R*.4),engM);e.position.set(L*.05,R*1.2,0);G.add(e);parts.engine.push(e);
    const nR=a.shape==='heli'&&/Ka-52/.test(a.name)?2:1;
    for(let i=0;i<nR;i++){const p=prop(a.span/2,4);p.rotation.z=Math.PI/2;p.position.set(L*.1,R*1.7+i*R*.6,0);p.userData.vertical=1;p.userData.dir=i?-1:1;G.add(p);props.push(p)}
    if(a.cat==='Helicopter'&&a.radar>0){const s=new T.Mesh(new T.BoxGeometry(L*.12,R*.15,a.span*.25),dark);s.position.set(L*.12,0,0);G.add(s)}
  }
  addGear(gear,L,R*1.1,-R*1.1,dark);G.userData={bodyMat:body,parts,props,gear,R};return G;
}
})();
