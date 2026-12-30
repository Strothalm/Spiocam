# Aus den Blender-Bildern werden Punktzeichnungen: Kanten als dichte Linien, Flaechen als feines Raster nach Helligkeit
import OpenEXR,numpy as np,glob,os,sys
from PIL import Image
from scipy import ndimage as nd
KLEIN=len(sys.argv)>1; W,H=(384,216) if KLEIN else (512,288); rg=np.random.default_rng(5)
def lies(f):
    c=OpenEXR.File(f).channels(); g=lambda e:next(np.asarray(v.pixels,float) for k,v in c.items() if k.endswith(e))
    return g('Combined') if any(k.endswith('Combined') for k in c) else None,g('Normal') if any(k.endswith('Normal') for k in c) else None,c
def kanal(c,*N):
    for k,v in c.items():
        if any(k.endswith(n) for n in N): return np.nan_to_num(np.asarray(v.pixels,float),posinf=1e4)
    raise KeyError(list(c))
aus=[];bild=[]
for f in sorted(glob.glob('bl-aus/*.exr')):
    n=os.path.basename(f)[:-4]; c=OpenEXR.File(f,separate_channels=True).channels()
    rgb=np.stack([kanal(c,'Combined.'+q) for q in 'RGB'],-1); al=kanal(c,'Combined.A'); no=np.stack([kanal(c,'Normal.'+q) for q in 'XYZ'],-1); z=kanal(c,'Depth.Z','Depth.V'); ix=np.round(kanal(c,'IndexOB.X','Object Index.X'))
    l=np.clip(rgb@[.3,.59,.11],0,None); l=(l*1.15/(1+l*.55)); lage=np.asarray(Image.open('bl-ein/'+n+'.png').convert('L'),float)/255
    # Kanten aus Tiefe und Normalen
    zz=np.log(np.clip(z,.05,900)); e1=np.abs(np.diff(zz,axis=0,prepend=zz[:1]))+np.abs(np.diff(zz,axis=1,prepend=zz[:,:1])); e2=sum(np.abs(np.diff(no[...,q],axis=0,prepend=no[:1,:,q]))+np.abs(np.diff(no[...,q],axis=1,prepend=no[:,:1,q])) for q in range(3))
    ding=ix==1; nah=nd.binary_dilation(ding,iterations=1); k=np.clip((e1-.035)*14,0,1)+np.clip((e2-.55)*1.3,0,1); al2=nd.gaussian_filter(np.clip(l,0,1),.7); e3=np.abs(np.diff(al2,axis=0,prepend=al2[:1]))+np.abs(np.diff(al2,axis=1,prepend=al2[:,:1])); k+=np.clip((e3-.045)*9,0,.8)*ding; k=np.clip(k,0,1)*np.where(nah,1,np.where(nd.binary_dilation(ix==2,iterations=1)&(e1>.12),.8,0))
    fl=np.where(ding,l**.8,0)*.74+np.where(ix==2,l**.9*.3,0); lage=np.where(ix==3,np.clip(lage*1.5-.22,0,1),lage); fl=np.where(ix==3,0,fl)+lage**(.6 if 'kette' in n else 1.15)*(1.6 if 'kette' in n else .75)
    kl=(lambda a:np.asarray(Image.fromarray(a.astype('float32')).resize((W,H),Image.BOX),float)) if KLEIN else (lambda a:a.reshape(H,2,W,2).mean((1,3))); K=kl(k); F=kl(fl)
    # Flaechen: Fehlerverteilung mit etwas Zufall, ergibt gleichmaessig verteilte Punkte
    d=np.clip(F,0,1)**1.35*.36; P=np.zeros((H,W)); r=d.copy()+rg.normal(0,.03,d.shape)*(d>.004)
    for y in range(H):
        s=1 if y%2 else -1
        for x in (range(W) if s==1 else range(W-1,-1,-1)):
            v=r[y,x]; o=v>.5; P[y,x]=o; q=v-o
            if 0<=x+s<W: r[y,x+s]+=q*7/16
            if y+1<H:
                r[y+1,x]+=q*5/16
                if 0<=x-s<W: r[y+1,x-s]+=q*3/16
                if 0<=x+s<W: r[y+1,x+s]+=q/16
    h=P*(.32+.6*np.clip(F,0,1))
    kante=(K>.2)&(rg.random(K.shape)<np.clip(K*1.25,0,.8)); h=np.maximum(h,kante*(.62+.38*np.clip(K+F*.4,0,1)))
    if not (ix==0).mean()<.02 and n[3:] in ('raumschiff','dragon','satellit','kette','netz','mars','mond','roadster','start','landung','motoren','cyber','laden','eintritt'):
        fr=(kl((ix==0).astype(float))>.99)&(F<.02); s=(rg.random(fr.shape)<.0032)&fr; h=np.maximum(h,s*rg.uniform(.2,.95,fr.shape))
    q=np.where(h>0,np.clip(np.ceil(h*4),1,4),0).astype(int); aus.append(q); bild.append((n,int((q>0).sum())))
print(bild,sum(b for _,b in bild))
# Packen: je Punkt ein Byte, sechs Bit Abstand zum vorigen Punkt und zwei Bit Helligkeit. 63 = nur weiterspringen.
B=bytearray()
for q in aus:
    v=q.ravel(); I=np.flatnonzero(v); p=-1
    for i in I:
        d=int(i-p-1)
        while d>=63: B.append(63<<2); d-=63
        B.append(d<<2|int(v[i])-1); p=int(i)
    B+=b'\xff'                                  # 63<<2|3 beendet die Szene
open('punkte-klein.txt' if KLEIN else 'punkte.txt','wb').write(B); import gzip; print(len(B),'Bytes, gepackt',len(gzip.compress(bytes(B),9)))
A=Image.new('L',(W*4+24,H*7+48),70)
for i,q in enumerate(aus): A.paste(Image.fromarray((q*63.75).astype('uint8')),(i%4*(W+8),i//4*(H+8)))
A.save('punkte-klein.png' if KLEIN else 'punkte.png')
