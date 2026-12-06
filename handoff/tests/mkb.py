import sys;sys.path.insert(0,'.')
import numpy as np,cv2
from graft import *
Fr,Fw=forearm()
def width_at(im,c,d):
    a=im[:,:,3]>128;n=np.array([-d[1],d[0]]);h,w=a.shape;r=[]
    for s in range(-500,501):
        x,y=int(round(c[0]+n[0]*s)),int(round(c[1]+n[1]*s))
        if 0<=x<w and 0<=y<h and a[y,x]:r.append(s)
    return max(r)-min(r)
im=cv2.imread('ph/orig-fistback.png',cv2.IMREAD_UNCHANGED);d=np.array((.55,.83));d/=np.linalg.norm(d)
c0=np.array((470.,330.));c,wd=pick_cut(im,d,c0+d*80,minoff=6,maxoff=300)
print(c,wd)
o=graft('ph/orig-fistback.png','ph/g-fistbackL.png',c,d,wd,Fr,Fw,extra=700,fade=40)
print(o,cv2.imread('ph/g-fistbackL.png',cv2.IMREAD_UNCHANGED).shape)
from PIL import Image
i=Image.open('ph/g-fistbackL.png');bg=Image.new('RGBA',i.size,(60,60,90,255));bg.alpha_composite(i);bg.thumbnail((500,500));bg.convert('RGB').save('gfb.jpg')
