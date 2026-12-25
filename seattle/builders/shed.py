"""The shake shed on the shore below Front, and what stands around it."""
import math

# Fitted roof endpoints from Viewfinder. Small overhang included in length.
def roof(t,i,j,fit,base,n,kind='',paint=2):
 rotate=t.rotate
 CP,house=t.CP,t.house
 A,B=CP[i],CP[j];x,y=(A[:2]+B[:2])/2
 rotate(x,y,math.atan2(A[1]-B[1],A[0]-B[0]))
 house(x,y,fit['width'],fit['ridgeLength']-.7,'E',n,kind,color=paint,custom=(base,A[2],fit['rise']))
 rotate()

def build(t):
 chunk,box,pole=t.chunk,t.box,t.pole
 CP,owners,survey,house=t.CP,t.owners,t.survey,t.house
 roof(t,120,119,survey['photos'][1]['fit'],-53.41,1)
 chunk(-360,-436,1)
 x,y,h=CP[118];box(17,x,y,h-1.02,.38,.46,1.02)
 owners.start('wharf:yesler',loose=True)
 # Low wharf at the shed, just above the water.
 chunk()
 box(43,-358,-436,-53.79,14.7,9.9,.38)
 for i in range(6):
  for j in (-440.6,-436,-431.4):
   pole(39,(-364.9+i*2.7,j,-55),(-364.9+i*2.7,j,-53.5),.145)
 owners.stop()
 x,y,h=CP[114]
 house(x+2.5,y,5.6,4.8,'W',1,'barn',color=18,custom=(-51.55,h,.93))

def shore(t):
 chunk,pole=t.chunk,t.pole
 owners=t.owners
 owners.start('wharf:yesler')
 # Cross section of the exposed shore beside the shake shed
 for j in range(8):
  chunk()
  pole(39,(-365+.9*j,-441,-53.43),(-365+.9*j,-449,-53.43),.19)
 for y in [-441,-444,-447,-449]:
  for x in [-365,-359]:pole(22,(x,y,-55),(x,y,-53.35),.158)
 for j in range(3):
  pole(16,(-365,-448+j*2.5,-53.34),(-359,-448+j*2.5,-53.34),.23)
 owners.stop()

def addition(t):
 chunk,box,pole=t.chunk,t.box,t.pole
 house=t.house
 # Timber rear addition, low enough to see the shed beyond
 house(-338.86,-468,4.65,8.1,'S',1,color=2,custom=(-51.71,-43.91,1.54))
 chunk()
 box(18,-338.86,-473.2,-49.87,4.8,2.3,2.76)
 box(15,-338.86,-473.2,-47.11,5.02,2.56,.19)
 for x in [-341.12,-339.36,-336.7]:
  box(16,x,-474.21,-51.78,.16,.16,4.67)
 for j in range(8):box(24,-338.86,-474.39,-49.82+j*.31,4.87,.04,.24)
 pole(22,(-341,-474.3,-51.6),(-336.72,-474.3,-49.84),.1)
 box(17,-339.65,-469.6,-45.24,.79,.62,1.89)
