import bpy,numpy as np,sys
a=sys.argv[sys.argv.index('--')+1:]; out,step=a[0],int(a[1]); R=[]
for p in a[2:]:
    i=bpy.data.images.load(p); w,h=i.size; q=np.empty(w*h*4,np.float32); i.pixels.foreach_get(q); R.append(q.reshape(h,w,4)[::step,::step])
w=max(r.shape[1] for r in R); R=[np.pad(r,((0,0),(0,w-r.shape[1]),(0,0))) for r in R][::-1]; M=np.concatenate(R); o=bpy.data.images.new('o',w,M.shape[0]); o.pixels.foreach_set(M.astype(np.float32).ravel()); o.filepath_raw=out; o.file_format='PNG'; o.save()
