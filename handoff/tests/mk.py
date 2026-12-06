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
im=cv2.imread('ph/orig-back.png',cv2.IMREAD_UNCHANGED);c=np.array((443.7,589.6));d=np.array((.55,.83));d/=np.linalg.norm(d)
graft('ph/orig-back.png','ph/g-backL.png',c,d,width_at(im,c,d),Fr,Fw,extra=700,fade=40)
print(cv2.imread('ph/g-backL.png',cv2.IMREAD_UNCHANGED).shape)
