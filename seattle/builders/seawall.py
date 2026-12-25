"""Log seawall below Front."""
import math

def build(t):
 chunk,pole=t.chunk,t.pole
 land,blend=t.land,t.blend
 # Log seawall, seen in the panorama looking east.
 for y,length in [(-358.05,66.9),(-414,41)]:
  chunk(-325,y,1)
  for j in range(16):
   def course(v):return (-325.1,v,blend(-54.52,land(-325,v)-.14,j/15))
   pole(39,course(y-length/2),course(y+length/2),.204,.213)
  for j in range(0,math.ceil(length),5):
   pole(22,(-325.37,y-length/2+j,-54.8),(-325.37,y-length/2+j,land(-325,y-length/2+j)+.12),.147)
