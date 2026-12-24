"""Reduit planet.glb de moitie : positions sur 16 bits (KHR_mesh_quantization), ni normales (faces planes : le jeu les deduit) ni second jeu d'UV (sauf s'il sert : extras).
La planche passe en WebP sans perte (cwebp).
Un meme pas de 2 mm pour tous les morceaux : pas de fente entre deux voisins. Les sommets que l'exportateur a dedoubles pour leurs normales sont ressoudes."""
import json,os,struct,subprocess,tempfile
import numpy as np
def pack(path,extras=None):
    """extras : des donnees pour le jeu, rangees dans la scene"""
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; views=[]; out=[b'']; acc=[]
    data=lambda v:B[v.get('byteOffset',0):][:v['byteLength']]
    def view(d,**more): views.append(dict(buffer=0,byteOffset=len(out[0]),byteLength=len(d),**more)); out[0]+=d+b'\0'*(-len(d)%4); return len(views)-1
    held={}; todo={}
    def accessor(a,d,**more): v=more.pop('view',{}); a=dict(a,**more); a.pop('byteOffset',None); acc.append(a); held[len(acc)-1]=(d,a['count']); todo[len(acc)-1]=v; return len(acc)-1
    data_=lambda i:held[i][0]
    where={nd['mesh']:nd for nd in j['nodes'] if 'mesh' in nd}
    for m,mesh in enumerate(j['meshes']):
        for r in mesh['primitives']:
            A=r['attributes']; new={}; get=lambda i:(j['accessors'][i],data(j['bufferViews'][j['accessors'][i]['bufferView']]))
            a,d=get(A['POSITION']); p=np.frombuffer(d,'<f4').reshape(-1,3).astype('f8'); lo,hi=p.min(0),p.max(0); mid=(lo+hi)/2; k=2.0**-9 if max(hi-lo)<120 else float(max(hi-lo))/2/32760; mid=np.rint(mid/k)*k; q=np.rint((p-mid)/k).astype('<i2'); where[m].update(translation=[float(v) for v in mid],scale=[k]*3)
            new['POSITION']=accessor(a,np.c_[q,np.zeros(len(q),'<i2')].astype('<i2').tobytes(),componentType=5122,min=[int(v) for v in q.min(0)],max=[int(v) for v in q.max(0)],view=dict(byteStride=8,target=34962))
            a,d=get(A['TEXCOORD_0']); new['TEXCOORD_0']=accessor(a,np.rint(np.clip(np.frombuffer(d,'<f4'),0,1)*65535).astype('<u2').tobytes(),componentType=5123,normalized=True,view=dict(byteStride=4,target=34962))
            if 'TEXCOORD_1' in A and extras: a,d=get(A['TEXCOORD_1']); c=np.frombuffer(d,'<f4').reshape(-1,2).copy(); c[:,1]=1-c[:,1]; c=np.rint(np.clip(c,0,1)*255).astype('u1'); new['TEXCOORD_1']=accessor(a,np.c_[c,np.zeros((len(c),2),'u1')].astype('u1').tobytes(),componentType=5121,normalized=True,view=dict(byteStride=4,target=34962))   # (un octet suffit ; l'exportateur retourne v)
            a,d=get(A['COLOR_0']); assert a['type']=='VEC4',a; c=np.frombuffer(d,'<u2' if a['componentType']==5123 else '<f4').astype('f8'); c=c/65535 if a['componentType']==5123 else c; new['COLOR_0']=accessor(a,np.rint(c*255).astype('u1').tobytes(),componentType=5121,normalized=True,view=dict(byteStride=4,target=34962))
            a,d=get(r['indices']); ix=np.frombuffer(d,{5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']])
            keys=list(new); cols=[np.frombuffer(data_(new[k]),'u1').reshape(len(q),-1) for k in keys]; w=[c.shape[1] for c in cols]; row=np.ascontiguousarray(np.concatenate(cols,1)); _,first,inv=np.unique(row.view(np.dtype((np.void,row.shape[1]))).ravel(),return_index=True,return_inverse=True)
            order=np.argsort(first); rank=np.empty_like(order); rank[order]=np.arange(len(order)); keep=first[order]; ix=rank[inv.ravel()][ix]; at=np.cumsum([0]+w)
            for n_,k in enumerate(keys): held[new[k]]=(row[keep][:,at[n_]:at[n_+1]].tobytes(),len(keep))
            big=len(keep)>65535; r['indices']=accessor(dict(a,componentType=5125 if big else 5123),ix.astype('<u4' if big else '<u2').tobytes(),view=dict(target=34963)); r['attributes']=new
    for i,(d,n_) in held.items(): acc[i].update(bufferView=view(d,**todo[i]),count=n_)
    for im in j['images']:
        with tempfile.TemporaryDirectory() as t:
            a,c=os.path.join(t,'a.png'),os.path.join(t,'a.webp'); open(a,'wb').write(data(j['bufferViews'][im['bufferView']])); subprocess.run(['/opt/homebrew/bin/cwebp','-quiet','-lossless','-z','9','-exact',a,'-o',c],check=True); im.update(bufferView=view(open(c,'rb').read()),mimeType='image/webp')
    for t in j['textures']: t['extensions']={'EXT_texture_webp':{'source':t.pop('source')}}
    j.update(bufferViews=views,accessors=acc)
    if extras: j['scenes'][0]['extras']=extras
    for key in('extensionsUsed','extensionsRequired'): j[key]=sorted({*j.get(key,[]),'KHR_mesh_quantization','EXT_texture_webp'})
    j['buffers']=[dict(byteLength=len(out[0]))]; h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
    open(path,'wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(h)+len(out[0]),len(h),0x4E4F534A)+h+struct.pack('<II',len(out[0]),0x004E4942)+out[0])
