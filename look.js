// Shared look for every 3D render (site and plane pictures): colour handling, soft studio light,
// sky reflections and soft shadows. Needs three.js r128.
(function(){
if(!window.THREE)return;
const T=THREE,L=window.LOOK={};
L.renderer=R=>{R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.0;
  R.shadowMap.enabled=true;R.shadowMap.type=T.VSMShadowMap};
// colours in the code are sRGB hex values; the renderer works in linear light, so convert each material once
const lin=c=>c&&c.isColor&&c.convertSRGBToLinear();
L.fix=root=>root.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if(m.userData.lin)return;m.userData.lin=1;
  if(!(m.isShadowMaterial))lin(m.color);lin(m.emissive);if(m.map)m.map.encoding=T.sRGBEncoding;if(m.map)m.needsUpdate=true})});
L.col=hex=>new T.Color(hex).convertSRGBToLinear();
// a soft studio sky, blurred for reflections: bright horizon band, blue top, grey floor, two soft-box panels
L.env=R=>{const s=new T.Scene(),g=new T.SphereGeometry(40,48,24),p=g.attributes.position,c=[];
  const top=L.col(0x9cc3f0),hor=L.col(0xf6f8fb),bot=L.col(0x6d7685),tmp=new T.Color();
  for(let i=0;i<p.count;i++){const y=p.getY(i)/40;y>0?tmp.copy(hor).lerp(top,Math.pow(y,.6)):tmp.copy(hor).lerp(bot,Math.min(1,-y*2.2));c.push(tmp.r,tmp.g,tmp.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  const box=(w,h,x,y,z,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  box(30,12,10,30,14,5);box(16,10,-24,14,-18,2.2);box(40,4,0,4,-36,1.6);
  const pm=new T.PMREMGenerator(R),rt=pm.fromScene(s,.035);pm.dispose();g.dispose();return rt.texture};
// light rig: soft sky fill + warm key that casts the shadow + cool rim
L.lights=scene=>{const hemi=new T.HemisphereLight(L.col(0xeaf2ff),L.col(0x8c93a0),.55),key=new T.DirectionalLight(L.col(0xfff6ea),1.5),rim=new T.DirectionalLight(L.col(0xd8e6ff),.55);
  key.position.set(18,34,14);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.03;key.shadow.radius=12;
  rim.position.set(-22,12,-24);scene.add(hemi,key,key.target,rim);return{hemi,key,rim}};
// keep the shadow box tight around what is on screen
L.aim=(key,tgt,r)=>{key.target.position.copy(tgt);key.position.set(tgt.x+r*1.1,tgt.y+r*2.1,tgt.z+r*.85);const c=key.shadow.camera;
  if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.near=.5;c.far=r*6;c.updateProjectionMatrix()}};
L.cast=root=>root.traverse(o=>{if(o.isMesh&&!(o.material&&o.material.transparent&&o.material.opacity<.6))o.castShadow=true});
})();
