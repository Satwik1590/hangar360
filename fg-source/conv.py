import re,json,base64,io,os,sys,math,posixpath as P
import numpy as np
from PIL import Image
PARTS=json.load(open('fgparts.json'));OUT='../fg';os.makedirs(OUT,exist_ok=True)
CFG=json.load(open('fgcfg.json')) if os.path.exists('fgcfg.json') else {}
DROP=re.compile(r'shadow|flame|reheat|afterburner|burner|contrail|vapou?r|cockpit|seat|panel|\bhud|hud-|hud[A-Z_]|^HDR|console|screen[0-9]|pilot|instrument|convexhull|ladder|enginecover|compass|mirror|disc$|disk|blur|highspeed|fast$|lightcone|beam|glow|halo|marker|tracer|smoke|chute|parking|chock|wiper|tank|mk-?8[0-9]|pylon.*bomb|gbu|strobe|flash|hotspot|pick|click|interior|inside|ejection|manche|tableau|siege|boule|horizon|gauge|knob|lever|switch|pedal|stick|yoke|throttle',re.I)
GEAR=re.compile(r'gear|wheel|tyre|tire|strut|oleo|bogie|\broue|^roue|^axe(?!speed|A$|AB|AH)|articul|^porte|amort|jambe|shock|scissor|landing|retract|truck|tread|torque|train\b|nosedoor|wheelwell|maindoor|main door|nose door',re.I)
REG=[('eng',r'engine|^eng|nozzle|tuyere|moteur|bruleur|turbine|exhaust|echapp|intake|inlet|entree|air-?int|nacelle|cowl|^fan|fan[lr]?$|fanr|fanl|f119|combustion|reverser|merlin|petal|thruster|vector|louver|gill|cooler|spirale|anneau|heat|^le?fan|pod(casing|lining)'),('cock',r'canop|verriere|vitre|glass|windshield|windscreen'),('sens',r'radome|radar|nose|^nez|^cone|pitot|probe|antenn|antena|eots|irst|flir|scanner'),('tail',r'rudder|elevator|elevon|stab|^fin|fin$|tail|derive|direction|profondeur|aileron|flap|volet|canard|slat|flaperon|spoiler|queue|empennage'),('fuel',r'^ailes?[dg]?$|wing|fuel|reservoir|tank')]
REG=[(k,re.compile(v,re.I)) for k,v in REG]
PROP=re.compile(r'prop(?!el.*disc)|blade|spinner|helice',re.I)
def parse(fn):
  L=open(fn,'r',encoding='latin1').read().split('\n');i=[1];mats=[]
  def nxt():
    s=L[i[0]].strip();i[0]+=1;return s
  def vec(s):return [float(x) for x in s.split()[1:]]
  def obj(first):
    o=dict(type=first.split()[1],name='',tex=None,loc=np.zeros(3),rot=np.eye(3),rep=(1,1),off=(0,0),crease=45.,v=np.zeros((0,3)),s=[],kids=[])
    while i[0]<len(L):
      s=nxt()
      if not s:continue
      k=s.split(None,1)[0]
      if k=='name':o['name']=s[4:].strip().strip('"')
      elif k=='data':
        while not re.match(r'\s*(texture|texrep|texoff|rot|loc|crease|subdiv|numvert|numsurf|kids|url|hidden|locked|folded|data|name)\b',L[i[0]]):i[0]+=1
      elif k=='texture':o['tex']=re.match(r'texture\s+"?([^"]+)"?',s).group(1).strip()
      elif k=='texrep':o['rep']=vec(s)
      elif k=='texoff':o['off']=vec(s)
      elif k=='rot':o['rot']=np.array(vec(s)).reshape(3,3)
      elif k=='loc':o['loc']=np.array(vec(s))
      elif k=='crease':o['crease']=float(s.split()[1])
      elif k=='numvert':
        n=int(s.split()[1]);o['v']=np.array([[float(x) for x in L[i[0]+j].split()[:3]] for j in range(n)]).reshape(-1,3);i[0]+=n
      elif k=='numsurf':
        for _ in range(int(s.split()[1])):
          f=0;m=0;r=[]
          while True:
            t=nxt()
            if t.startswith('SURF'):f=int(t.split()[1],16)
            elif t.startswith('mat'):m=int(t.split()[1])
            elif t.startswith('refs'):
              n=int(t.split()[1]);r=[L[i[0]+j].split() for j in range(n)];i[0]+=n;break
          if f&0xF==0 and len(r)>2:o['s'].append((f,m,[int(x[0]) for x in r],[(float(x[1]),float(x[2])) for x in r]))
      elif k=='kids':
        for _ in range(int(s.split()[1])):
          while i[0]<len(L) and not L[i[0]].strip().startswith('OBJECT'):i[0]+=1
          if i[0]>=len(L):break
          o['kids'].append(obj(nxt()))
        return o
    return o
  root=None
  while i[0]<len(L):
    s=nxt()
    if s.startswith('MATERIAL'):
      g=lambda k,n:[float(x) for x in re.search(r'\b'+k+r'\s+'+r'\s+'.join([r'([-\d.eE+]+)']*n),s).groups()]
      mats.append((g('rgb',3),g('trans',1)[0]))
    elif s.startswith('OBJECT'):root=obj(s);break
  return mats,root
def chainM(chain):
  M=np.eye(4)  # column vector matrix in FG frame; chain outer..inner, innermost first
  for x,y,z,p,r,h in chain:
    p,r,h=[math.radians(a) for a in (p,r,h)]
    Ry=np.array([[math.cos(p),0,math.sin(p)],[0,1,0],[-math.sin(p),0,math.cos(p)]])
    Rx=np.array([[1,0,0],[0,math.cos(r),-math.sin(r)],[0,math.sin(r),math.cos(r)]])
    Rz=np.array([[math.cos(h),-math.sin(h),0],[math.sin(h),math.cos(h),0],[0,0,1]])
    N=np.eye(4);N[:3,:3]=Rz@Rx@Ry;N[:3,3]=[x,y,z];M=N@M
  return M
def conv(key):
  cfg=CFG.get(key,{});xd=re.compile(cfg['drop'],re.I) if cfg.get('drop') else None;kp=re.compile(cfg['keep'],re.I) if cfg.get('keep') else None
  xg=re.compile(cfg['gear'],re.I) if cfg.get('gear') else None
  only=cfg.get('only');G={};PO={};texs={};names=[]
  fx=re.compile(cfg['acdrop'],re.I) if cfg.get('acdrop') else None
  for pi,part in enumerate(PARTS[key]['parts']):
    b=part['ac'].split('/')[-1]
    if (only and b not in only) or (fx and fx.search(b)) or re.search('wiper|chock|marker|mkgru|detail-cpt',b):continue
    mats,root=parse('fgraw/'+P.normpath(part['ac']));M=chainM(part['chain'])
    DEC=[(re.compile(a,re.I),c) for a,c in cfg.get('decim',[])]
    # optional rest-pose fixes: FlightGear rotate animations [object-name regex, centre x,y,z (m), axis x,y,z, degrees], innermost first
    AN=[(re.compile(a[0]),np.array(a[1:4],float),np.array(a[4:7],float)/np.linalg.norm(a[4:7]),math.radians(a[7])) for a in cfg.get('anim',[])]
    def rec(o,R,t,gear,prop,reg='',dec=0,an=()):
      nm=o['name'];t=R@o['loc']+t;R=R@o['rot'].T if False else R@o['rot'].T
      if o['type']!='world' and nm:
        keep=kp and kp.search(nm)
        if not keep and (DROP.search(nm) or (xd and xd.search(nm))):return
        if GEAR.search(nm) or (xg and xg.search(nm)):gear=True
        if PROP.search(nm) and not cfg.get('noprop'):prop=True
        for dx,dc in DEC:
          if dx.search(nm) or dx.search(b):dec=dc;break
        for rk,rx in ([(k,re.compile(v,re.I)) for k,v in cfg.get('reg',[])]+REG):
          if rx.search(nm):reg=rk;break
        an=an+tuple(j for j,x in enumerate(AN) if x[0].search(nm) and j not in an)
      if re.search('gear',b,re.I):gear=True
      pp=prop or ('propeller' in b.lower())
      if o['s']:
        w=o['v']@R.T+t                       # ac frame
        f=np.stack([w[:,0],-w[:,2],w[:,1]],1) # fg frame
        for j in sorted(an):
          c0,ax,th=AN[j][1],AN[j][2],AN[j][3];K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);Rr=np.eye(3)+math.sin(th)*K+(1-math.cos(th))*K@K;f=(f-c0)@Rr.T+c0
        f=f@M[:3,:3].T+M[:3,3]
        q=np.stack([-f[:,0],f[:,2],f[:,1]],1) # ours
        if cfg.get('scale'):q=q*np.array(cfg['scale'],float)  # optional fix for a model built out of proportion
        tri=[];uv=[];mt=[];sm=[]
        for fl,m,r,u in o['s']:
          for j in range(1,len(r)-1):
            tri.append((r[0],r[j],r[j+1]));uv.append((u[0],u[j],u[j+1]));mt.append(m);sm.append(fl&0x10)
        tri=np.array(tri);uv=np.array(uv,float);mt=np.array(mt);sm=np.array(sm)>0
        if dec:  # simplify very dense small parts (tyres etc.) by merging vertices closer than dec metres
          kq,inv=np.unique(np.round(q/dec).astype(np.int64),axis=0,return_inverse=True);inv=inv.reshape(-1)
          nq=np.zeros((len(kq),3));np.add.at(nq,inv,q);nq/=np.bincount(inv,minlength=len(kq))[:,None];q=nq;tri=inv[tri]
          ok=(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2]);tri,uv,mt,sm=tri[ok],uv[ok],mt[ok],sm[ok]
          if not len(tri):return
        fn=np.cross(q[tri[:,1]]-q[tri[:,0]],q[tri[:,2]]-q[tri[:,0]]);ln=np.linalg.norm(fn,axis=1);ok=ln>1e-12
        tri,uv,mt,sm,fn,ln=tri[ok],uv[ok],mt[ok],sm[ok],fn[ok],ln[ok]
        if not len(tri):return
        fu=fn/ln[:,None];cr=math.cos(math.radians(min(max(o['crease'],30),89)))
        inc=[[] for _ in range(len(q))]
        for a,t3 in enumerate(tri):
          for x in t3:inc[x].append(a)
        nn=np.zeros((len(tri),3,3))
        for a,t3 in enumerate(tri):
          for c,x in enumerate(t3):
            if sm[a] and len(inc[x])<60:
              I=np.array(inc[x]);k=fu[I]@fu[a]>=cr;v=fn[I[k]].sum(0);l=np.linalg.norm(v);nn[a,c]=v/l if l>0 else fu[a]
            else:nn[a,c]=fu[a]
        tex=None
        TS=cfg.get('texsub',{})  # optional: use the aircraft's default livery texture instead of the base one
        if o['tex'] and P.basename(o['tex'].replace('\\','/')) in TS and os.path.exists('fgraw/'+TS[P.basename(o['tex'].replace('\\','/'))]):tex=P.normpath(TS[P.basename(o['tex'].replace('\\','/'))])
        elif o['tex']:
          for c in (P.join(P.dirname(part['ac']),o['tex'].replace('\\','/')),P.join(P.dirname(part['ac']),P.basename(o['tex'].replace('\\','/'))),*[P.join(td,P.basename(o['tex'].replace('\\','/'))) for td in cfg.get('texdir',[])]):
            if os.path.exists('fgraw/'+P.normpath(c)):tex=P.normpath(c);break
        uv=uv*np.array(o['rep'][:2])+np.array(o['off'][:2])
        for m in np.unique(mt):
          k=mt==m;rgb,tr=mats[m] if m<len(mats) else ([.8]*3,0)
          cat='gear' if gear else 'prop%d_%s'%(pi,'') if pp else 'body'
          if cat.startswith('prop') and cfg.get('propsplit'):
            pts=q[tri[k]].reshape(-1,3);PO.setdefault((pi,id(o)),dict(pi=pi,lo=pts.min(0),hi=pts.max(0),it=[]))['it'].append(((tex,tuple(round(x,3) for x in rgb),round(tr,2)),(q[tri[k]],nn[k],uv[k])));continue
          g=G.setdefault((cat,reg if cat=='body' else '',tex,tuple(round(x,3) for x in rgb),round(tr,2)),[]);g.append((q[tri[k]],nn[k],uv[k]))
        names.append((nm,len(tri),cat+':'+reg,[round(float(x),1) for x in (*q[tri].reshape(-1,3).min(0),*q[tri].reshape(-1,3).max(0))]))
      for kk in o['kids']:rec(kk,R,t,gear,prop,reg,dec,an)
    rec(root,np.eye(3),np.zeros(3),False,False)
  if PO:
    obs=list(PO.values());par=list(range(len(obs)))
    def fd(a):
      while par[a]!=a:par[a]=par[par[a]];a=par[a]
      return a
    for a in range(len(obs)):
      for b in range(a+1,len(obs)):
        A,B=obs[a],obs[b]
        if A['pi']==B['pi'] and np.all(A['lo']-.05<=B['hi']) and np.all(B['lo']-.05<=A['hi']):par[fd(a)]=fd(b)
    ids={}
    for a,ob in enumerate(obs):
      c=ids.setdefault(fd(a),len(ids))
      for (tex,rgb,tr),data in ob['it']:G.setdefault(('prop%d-%d_'%(ob['pi'],c),'',tex,rgb,tr),[]).append(data)
  allp=np.concatenate([x[0].reshape(-1,3) for g in G.values() for x in g]);lo,hi=allp.min(0),allp.max(0);cen=(lo+hi)/2;S=float((hi-lo).max()/2)
  parts=[];tl=[];nt=0
  for (cat,reg,tex,rgb,tr),g in G.items():
    p=np.concatenate([x[0].reshape(-1,3) for x in g]);n=np.concatenate([x[1].reshape(-1,3) for x in g]);u=np.concatenate([x[2].reshape(-1,2) for x in g]);nt+=len(p)//3
    d=dict(c=cat.split('_')[0],v=reg,rgb=list(rgb),tr=tr,t=-1)
    if tex:
      if tex not in tl:tl.append(tex)
      d['t']=tl.index(tex)
    pc=np.zeros(3)
    if cat.startswith('prop'):  # split per propeller later on client by centre; here single piece
      pc=(p.min(0)+p.max(0))/2
    Q=np.round((p-cen)/S*32767).astype('<i2');N=np.round(n*127).astype('i1');V=u.astype('<f4')
    key_=np.concatenate([Q.view('u1').reshape(len(Q),-1),N.view('u1').reshape(len(Q),-1),V.copy().view('u1').reshape(len(Q),-1)],1)
    _,first,inv=np.unique(key_.view([('',key_.dtype)]*key_.shape[1]).ravel(),return_index=True,return_inverse=True)
    b64=lambda a:base64.b64encode(a.tobytes()).decode()
    d.update(p=b64(Q[first]),n=b64(N[first]),u=b64(V[first]) if tex else '',i=b64(inv.astype('<u4' if len(first)>65535 else '<u2')),w=4 if len(first)>65535 else 2)
    if cat.startswith('prop'):d['o']=[round(float(x),5) for x in (pc-cen)/S]
    parts.append(d)
  imgs=[]
  for t in tl:
    im=Image.open('fgraw/'+t);alpha=im.mode in('RGBA','LA') or 'transparency' in im.info;im=im.convert('RGBA' if alpha else 'RGB')
    if alpha and np.asarray(im)[:,:,3].min()>250:im=im.convert('RGB');alpha=False
    sz=[2**round(math.log2(min(x,CFG.get(key,{}).get('maxtex',2048)))) for x in im.size]
    if tuple(sz)!=im.size:im=im.resize(sz,Image.LANCZOS)
    bio=io.BytesIO();im.save(bio,'WEBP',quality=84);imgs.append(dict(a=int(alpha),d='data:image/webp;base64,'+base64.b64encode(bio.getvalue()).decode()))
  js='(window.FG=window.FG||{})[%s]=%s;'%(json.dumps(key),json.dumps(dict(S=S,size=[float(x) for x in hi-lo],parts=parts,tex=imgs),separators=(',',':')))
  open(f'{OUT}/{key}.js','w').write(js)
  json.dump(names,open(f'names_{key}.json','w'))
  print(key,'tris',nt,'size(m) L,H,W',np.round(hi-lo,1),'parts',len(parts),'tex',len(tl),'KB',len(js)//1000,'regions',{r:sum(x[1] for x in names if x[2]=='body:'+r) for r in ('eng','cock','sens','tail','fuel','')},'gear',sum(x[1] for x in names if x[2].startswith('gear')),'prop',sum(x[1] for x in names if x[2].startswith('prop')),flush=True)
if __name__=='__main__':
  for k in (sys.argv[1:] or [k for k in PARTS if PARTS[k]['parts']]):
    try:conv(k)
    except Exception as e:import traceback;print('FAIL',k,repr(e));traceback.print_exc(limit=3)
