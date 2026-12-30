"""Barrels, crates and wagons on the streets and wharves."""
from math import cos, pi, sin

def build(t):
 chunk,box,pole,block=t.chunk,t.box,t.pole,t.block
 land,U=t.land,t.U
 # Bits of street furniture and maritime freight
 for x,y in [(-326,-455),(-310,-467),(-326,-497),(-306.1,-575.37),(-353,-584),(-367,-574),(-382,-564)]:
  z=land(x,y);chunk(x,y,2);block(x,y,1.45,1.07)
  for i in range(2):
   X=x-.36+i*.74;Y=y+U(-.17,.17);r=U(.25,.35);h=U(.82,1.16)
   for m,lo,hi,ra,rb in [(22,0,.46,.83,1),(23,.46,1,1,.83),(5,.08,.14,.89,.91),(5,.42,.47,1.03,1.03),(5,.86,.92,.92,.89)]:
    pole(m,(X,Y,z+lo*h),(X,Y,z+hi*h),r*ra,r*rb,12)
   for j in range(12):
    a=j*pi/6
    pole(13,(X+r*.85*cos(a),Y+r*.85*sin(a),z),(X+r*cos(a),Y+r*sin(a),z+.46*h),.007,.007,4)
    pole(13,(X+r*cos(a),Y+r*sin(a),z+.46*h),(X+r*.85*cos(a),Y+r*.85*sin(a),z+h),.007,.007,4)
 t.spend_words(24)
 for x,y in [(-325,-441),(-305.5,-573.39),(-390,-558),(-347,-584)]:
  z=land(x,y);chunk(x,y,2);block(x,y,1.6,2.45)
  for j in range(2):
   X=x+j*.64
   box(23,X,y,z,.91,1.12,1.17-j*.36)
   for i in [-1,1]:
    box(20,X,y+i*.565,z+.047,1,.07,.1)
    box(20,X,y+i*.565,z+1-j*.36,1,.07,.12)
    pole(22,(X-.47,y+i*.61,z+.07),(X+.47,y+i*.61,z+1-j*.36),.09,.09,4)
 # The first stands at the edge of the planks on Front, clear of them.
 for x,y in [(-320.95,-426),(-311,-493),(-386,-561),(-430,-553)]:
  z=land(x,y);chunk(x,y,2);block(x,y,2.45,4.8)
  box(22,x,y,z+.62,1.86,2.95,.18)
  for a in [-1,1]:
   for i in range(4):box(23,x+.88*a,y,z+.83+i*.16,.1,2.91,.133)
   for end in [-1,1]:
    X=x+1.06*a;Y=y+end*1.12
    pole(5,(x-1.22,Y,z+.61),(x+1.22,Y,z+.61),.105)
    for j in range(18):
     def pt(i):return (X,Y+.59*cos(i*pi/9),z+.61+.59*sin(i*pi/9))
     pole(5,pt(j),pt(j+1),.053,.053,5)
     if j%2==0:pole(22,(X,Y,z+.61),pt(j),.032,.032,5)
    box(13,x+.936*a,Y,z+.8,.09,.11,.77)
   pole(22,(x+.74*a,y+1.2,z+.71),(x+.56*a,y+3.73,z+.45),.053)
 # Kellog's pole stays on the outer edge of the walk. The tree beside
 # the exterior stair now uses the same foliage as the rest of block 28.
 chunk(-311.7,-529.6,1)
 pole(22,(-311.7,-529.6,-51.73),(-311.7,-529.6,-34.9),.091,.066)
 block(-311.7,-529.6,.19,.19)
 # Hanging grocery board under the transom, visible looking south.
 t.mask=128
 box(1,-327.89,-527,-45.23,3.64,.12,.8)
 t.bins[t.tile][2].append(['GROCERIES',-327.89,-526.926,-44.83,'N',3.6,.78,0])
 for j in [-326.51,-329.44]:pole(5,(j,-527,-44.49),(j,-527,-43.23),.037)
 pole(22,(-329.96,-527,-43.23),(-326.14,-527,-43.23),.087)
 t.mask=0
