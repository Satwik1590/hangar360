# minimal 3DS -> AC3D (geometry only), coordinates: 3DS is FlightGear frame (z up); AC frame y up
import struct,sys
src,dst=sys.argv[1],sys.argv[2];b=open(src,'rb').read();objs=[]
def walk(o,e,cur=None):
  while o+6<=e:
    cid,ln=struct.unpack_from('<HI',b,o);body=o+6;end=o+ln
    if ln<6 or end>e:break
    if cid in(0x4D4D,0x3D3D):walk(body,end)
    elif cid==0x4000:
      z=b.index(b'\0',body);nm=b[body:z].decode('latin1');ob=dict(name=nm,v=[],f=[]);objs.append(ob);walk(z+1,end,ob)
    elif cid==0x4100 and cur is not None:walk(body,end,cur)
    elif cid==0x4110 and cur is not None:
      n,=struct.unpack_from('<H',b,body);cur['v']=[struct.unpack_from('<3f',b,body+2+12*i) for i in range(n)]
    elif cid==0x4120 and cur is not None:
      n,=struct.unpack_from('<H',b,body);cur['f']=[struct.unpack_from('<3H',b,body+2+8*i) for i in range(n)]
    o=end
walk(0,len(b))
objs=[x for x in objs if x['v'] and x['f']]
L=['AC3Db','MATERIAL "white" rgb 0.9 0.9 0.92  amb 0.2 0.2 0.2  emis 0 0 0  spec 0.5 0.5 0.5  shi 32  trans 0','OBJECT world','kids %d'%len(objs)]
for x in objs:
  L+=['OBJECT poly','name "%s"'%x['name'],'crease 45.0','numvert %d'%len(x['v'])]
  L+=['%g %g %g'%(vx,vz,-vy) for vx,vy,vz in x['v']]
  L+=['numsurf %d'%len(x['f'])]
  for a,c,d in x['f']:L+=['SURF 0x10','mat 0','refs 3','%d 0 0'%a,'%d 0 0'%c,'%d 0 0'%d]
  L+=['kids 0']
open(dst,'w').write('\n'.join(L)+'\n');print([(x['name'],len(x['v']),len(x['f'])) for x in objs])
