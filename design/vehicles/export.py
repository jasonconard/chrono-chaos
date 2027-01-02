"""Les vehicules du jeu : un .glb par modele, avec deux maillages, neuf et abime.
Blender -b --factory-startup --python export.py [-- noms]   (ecrit dans src/assets/vehicles)
Positions sur 16 bits, normales sur 8. La couleur est celle du sommet, puissance 1/2,2 (l'image du grain compte 256 par tour) ; sa transparence dit ce qui brille :
0 mat, 26 chrome et verre, au-dela de 51 une lumiere, de plus en plus forte (voir cars-view.ts)."""
import json,os,struct,sys
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); OUT=os.path.join(HERE,'..','..','src','assets','vehicles'); os.makedirs(OUT,exist_ok=True)
import bpy,models,ras
GLOW=[0,1.6,.7,4,.5]
def shape(o):
    me=o.data; me.calc_loop_triangles(); M=o.rotation_euler.to_matrix(); tint=me.color_attributes['tint'].data; uv=me.uv_layers['UVMap'].data; N=me.corner_normals; seen={}; V=[]; I=[]
    for t in me.loop_triangles:
        k=t.material_index; a=26 if k==5 else round(51+204*GLOW[k]/4) if k else 0
        for l in t.loops:
            p=M@me.vertices[me.loops[l].vertex_index].co; n=M@N[l].vector; c=tint[l].color_srgb; u=uv[l].uv
            key=(round(p.x*4096),round(p.z*4096),round(-p.y*4096),*(round(max(-1,min(1,q))*127) for q in(n.x,n.z,-n.y)),*(round(max(0,min(1,q))*255) for q in c[:3]),a,round(u[0]*256)%16384,round(u[1]*256)%16384)
            if key not in seen: seen[key]=len(V); V.append(key)
            I.append(seen[key])
    I=np.array(I,'<u2'); V,left=ras.lifted(np.array(V),I); print('AU RAS',round(left*1e4),'cm2'); return V,I,len(I)//3
names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else list(models.ALL)
for name in names:
    body=b''; views=[]; acc=[]; meshes=[]; nodes=[]; tris=[]
    def put(d,target,**a):
        global body
        views.append(dict(buffer=0,byteOffset=len(body),byteLength=len(d),target=target,**({} if target==34963 else dict(byteStride=len(d)//a['count'])))); body+=d+b'\0'*(-len(d)%4); acc.append(dict(bufferView=len(views)-1,**a)); return len(acc)-1
    for k,state in enumerate(('neuf','abime')):
        o=models.ALL[name](bool(k)); v,i,n=shape(o); bpy.data.objects.remove(o); tris.append(n); c=len(v); assert c<65536
        z=np.zeros(c,int); pos=v[:,:3]
        at=dict(POSITION=put(np.c_[pos,z].astype('<i2').tobytes(),34962,count=c,componentType=5122,type='VEC3',min=[int(q) for q in pos.min(0)],max=[int(q) for q in pos.max(0)]),
            NORMAL=put(np.c_[v[:,3:6],z].astype('i1').tobytes(),34962,count=c,componentType=5120,normalized=True,type='VEC3'),
            COLOR_0=put(v[:,6:10].astype('u1').tobytes(),34962,count=c,componentType=5121,normalized=True,type='VEC4'),
            TEXCOORD_0=put(v[:,10:12].astype('<i2').tobytes(),34962,count=c,componentType=5122,type='VEC2'))
        meshes.append(dict(name=state,primitives=[dict(attributes=at,indices=put(i.tobytes(),34963,count=len(i),componentType=5123,type='SCALAR'))])); nodes.append(dict(name=state,mesh=k,scale=[1/4096]*3))
    j=dict(asset=dict(version='2.0',generator='design/vehicles/export.py'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0,1])],nodes=nodes,meshes=meshes,accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(body))])
    h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); f=os.path.join(OUT,name+'.glb')
    open(f,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(h)+len(body),len(h),0x4E4F534A)+h+struct.pack('<II',len(body),0x004E4942)+body); print('GLB',name,tris,os.path.getsize(f)//1024,'Ko')
