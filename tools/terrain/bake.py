# 把投影结果压成灰度条带：法线x、法线y、远近与轮廓、陡度，最后一条是东西两侧山影角（半宽并排）
import numpy as np,cv2,sys
from PIL import Image
def bake(p,W,H,keep,out,q):
    a=np.fromfile(p,np.float32);o=a[:W*H*6].reshape(H,W,6)[:keep];hw=a[W*H*6:].reshape(H,W)[:keep]
    cov=o[...,5]>0; m=(~cov).astype(np.uint8)
    def fill(c):  # 把山体的值向天空外扩，避免压缩后轮廓发虚
        c=c.copy()
        for x in range(W):
            k=np.argmax(cov[:,x]); c[:k,x]=c[k,x]
        return c
    b=lambda c,l,h:np.clip((c-l)/(h-l)*255,0,255).astype(np.uint8)
    nx=b(fill(o[...,0]),-1,1);ny=b(fill(o[...,1]),-1,1);st=b(np.clip(fill(o[...,3]),0,2),0,2)
    d=np.where(cov,105+np.clip(o[...,5]-1,0,1)*150,0).astype(np.uint8)
    half=lambda c:cv2.resize(b(np.clip(fill(c),0,2),0,2),(W//2,keep//2),interpolation=cv2.INTER_AREA)
    sh=np.hstack([half(o[...,4]),half(hw)])
    im=np.vstack([nx,ny,d,st,sh]); Image.fromarray(np.dstack([im]*3)).save(out,quality=q,method=6)
    import os;print(out,im.shape,os.path.getsize(out)//1024,'KB')
bake('/tmp/cache/m23.bin',2048,520,416,'art/massif.webp',86)
bake('/tmp/cache/f.bin',2048,300,240,'art/far.webp',82)
