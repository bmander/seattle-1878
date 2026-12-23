"""Trace Sanborn 1884 on Viewfinder's native XYZ layer. Pixel picks are in
the 512 px tiles at z16, relative to (10496,22887) plus (300,70)."""
from math import cos,sin,radians,atan,sinh,degrees,pi
import json
def inv(x,y):
 a,b=(x+300)/512+10496,(y+70)/512+22887
 lat=degrees(atan(sinh(pi*(1-b*2/(2**16)))))
 lng=a*360/65536-180
 e,n=(lng+122.33430300313955)*75191,(lat-47.60791294304874)*111182
 s=sin(radians(32.5));c=cos(radians(32.5))
 return [round(c*e+s*n,2),round(-s*e+c*n,2)]
# Front to Fifth. The campus interrupts Fourth and Fifth.
cross=[
 [(221,350),(321,285),(425,222)],
 [(277,449),(381,385),(486,320),(589,256),(690,192)],
 [(339,547),(443,484),(547,419),(650,355),(751,290)],
 [(400,645),(504,582),(608,518),(711,454),(814,389)],
 [(462,744),(565,680),(669,616),(772,551),(875,486)],
 [(523,842),(626,779),(729,714),(832,651),(938,587)],
 [(583,942),(685,878),(790,812),(893,749),(995,685)],
 [(644,1038),(747,975),(850,910),(953,847),(1057,784)]]
roads=[]
def road(name,w,pts):
 roads.append(dict(name=name,clearance=w,pixels=pts,points=[inv(*p) for p in pts]))
for j,n in enumerate(['University','Seneca','Spring','Madison','Marion','Columbia','Cherry','James']):
 road(n,6.6,cross[j])
for i,n in enumerate(['Front','Second','Third','Fourth','Fifth']):
 p=[r[i] for r in cross if len(r)>i]
 if i<2:p.extend([[(654,1056)],[(796,1055)]][i])
 road(n,8.35 if not i else 6.8,p)
road('Mill',8.5,[(222,1067),(396,1062),(518,1058),(593,1057),(654,1056),(718,1057),(796,1055),(1095,1059)])
road('Commercial',7.5,[(593,1057),(594,1134),(592,1193)])
road('South Second',6.4,[(716,1058),(718,1193)])
road('Washington',6.6,[(484,1171),(594,1170),(718,1169),(1014,1168)])
# Tie the guide to the same bends. Start on the existing campus path and stop by the mill.
path=[[-38,5],[-62,13],[-115.6,13]]+[inv(*p) for p in [cross[1][2],cross[2][2],cross[3][2],cross[3][1],cross[4][1],cross[4][0],cross[5][0],cross[6][0],cross[7][0],(654,1056),(627,1056),(593,1057),(535,1058)]]
# North of the campus. Same XYZ pixels as above. The 1884 sheet
# stops north of Pike. Use the 1888 mosaic past that edge and for
# the cross-street extensions east of Third. The diagonal at Stewart
# marks the start of the other plat. Do not continue Second through it.
union=[(139,204),(243,144),(342,80),(449,12),(551,-47)]
pike=[(49,77),(148,13),(251,-50),(356,-116),(463,-179)]
pine=[(-37,-65),(69,-123),(174,-190),(276,-255),(378,-317)]
stewart=[(-94,-116),(6,-221),(92,-317),(165,-393)]
for line,name,edition in [(union,'Union',1884),(pike,'Pike',1884),(pine,'Pine',1888),(stewart,'Stewart',1888)]:
 road(name,6.9,line)
 roads[-1].update(edition=edition)
 if edition==1884:roads[-1]['eastExtension']=1888
for i in range(5):
 r=roads[8+i]
 pts=([stewart[i]] if i in (1,2) else [])+[pine[i],pike[i],union[i]]
 r['pixels']=pts+r['pixels'] if i<3 else pts
 r['points']=[inv(*p) for p in r['pixels']]
# Keep the historic downtown axis and provide a separate trail to
# the camera overlook. It rejoins the original path on Third.
denny=[[-160.7,568.6],[-169.7,557],[-193,536]]+[inv(*p) for p in [stewart[1],pine[1],pike[1],pike[2],union[2],cross[0][2]]]+path[2::-1]
from seattle.paths import PUBLIC
from seattle.streetscape import reserve
reserve(roads)
(PUBLIC/'survey/streets.json').write_text(json.dumps(dict(roads=roads,path=path,denny=denny),indent=2))
print(denny)
