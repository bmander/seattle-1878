"""Block 28, between the two halls and the Occidental.

Metres in the town grid. 203 and 222 are the western tips of ridges.
188 is the far end of the south eave of the first roof. All other
dimensions interpret Glover's 1878 view, early prints and the later plat.
"""
from math import ceil
from seattle.builders.residences import Front, shell, W, S, E
from seattle.builders.measured import flue
from seattle.builders.middle_distance import tree


def lettering(f, text, z, width, height=.55, depth=-.29):
    f.start(1)
    f.b(13, 0, depth+.065, z-height/2-.055, width+.12, .118, height+.11)
    f.t.bins[f.t.tile][2].append([text, *f.xy(0, depth-.008), z, 'S', width, height, f.a])


def canopy(f, width, height, bays, paint, depth=3.08):
    # No continuous collision box. The planked footway passes under the roof.
    f.start()
    a = width/2
    f.face(15, (-a,-depth,height),(a,-depth,height),(a,0,height+.32),(-a,0,height+.32))
    f.b(paint,0,-depth,height-.23,width,.15,.24)
    for end in (-a,a):
        f.line(16,(end,-depth,height-.1),(end,0,height+.22),.105,n=4)
    for j in range(bays+1):
        u = (width-.26)*(j/bays-.5)
        ground = f.t.land(*f.xy(u,-depth+.16))
        f.b(paint,u,-depth+.16,ground-.25,.15,.15,height-ground+.23)
        # Keep the walk clear even where a post sits beside a signboard.
        f.t.rotate()
        f.t.block(*f.xy(u,-depth+.16),.17,.17)
        f.start(1)
        f.b(paint,u,-depth+.16,height-.42,.23,.21,.27)
        f.line(paint,(u,-depth+.16,height-.85),(u,-depth+.89,height-.07),.062,n=4)
        for side in (-1,1):
            if 0 <= j+side <= bays:
                f.line(paint,(u,-depth+.16,height-.72),(u+.55*side,-depth+.16,height-.19),.054,n=4)
        f.start()
    f.start(1)
    for j in range(ceil(width/.53)):
        f.line(16,(j*.53-a,0,height+.2),(j*.53-a,-depth,height-.14),.057,n=4)


def display(f, w, floor, trim, lit):
    f.door(0, floor, trim, True)
    for side in (-1,1):
        u = side*(w/4+.32)
        span = w/2-1.26
        f.window(u,floor+.56,span,2.01,lit or (side==1 and w>5.9),trim,16,3 if w>6 else 2,2,False)
        f.b(trim,u,-.125,floor+.082,span+.23,.145,.31)
        f.b(12,u,-.21,floor+.134,span-.014,.043,.196)
    f.b(trim,0,-.15,floor+2.73,w,.24,.131)


def hall(t):
    x,y,ridge = t.CP[203]
    rear,edge,eave = t.CP[188]
    # Roof geometry in shell projects .265 m past each end wall.
    f = Front(t,x+.265,y,W)
    w = 2*(y-edge-.342)
    d = rear-x-.53
    z = -49.16
    _,side,back,north = shell(f,w,d,z,eave+.122,ridge,18,4)
    display(f,w,z,4,True)
    for j in (-1,0,1):
        f.window(j*2.21,z+4.48,1.12,2.26,j==0,4,2,2,4,True)
    # AK and AM show the contrasting rake, three upper openings and
    # uneven south wall spacing. A flight is visible in H and on the plat.
    for u in (-4.71,.11,2.03,5.9):
        side.window(u,z+4.43,.89,2.1,u<0,4,2)
    for u in (-4.58,.24,4.92):
        north.window(u,z+4.4,.89,2.13)
    for u in (-2.2,0,2.2):
        back.window(u,z+4.47,.93,2.03,u==0)
    back.door(1.9,z+1.41)
    # H shows the shops at this end of the block behind a platform level with
    # their floors, on posts at its outer edge. One step leads down to the walk.
    f.start()
    f.block(0,-1.4,w-.1,2.8)
    f.b(43,0,-1.22,z-.17,w-.1,2.4,.15)
    for u in range(5):f.b(22,(w-.4)*(u/4-.5),-2.3,z-.95,.16,.16,.78)
    f.b(16,0,-2.4,z-.3,w-.1,.08,.15)
    f.b(22,0,-2.6,z-.9,w-.1,.36,.62)
    lettering(f,"W. G. JAMIESON",z+3.11,5.87,.57)
    canopy(f,w+.12,z+3.49,3,4,5.02)
    f.start()
    a = -w/2-1.05
    f.block(a,3.62,1.48,7.19)
    for j in range(21):
        v = .18+j*.29
        f.b(22,a,v,z+.185*j-.18,1.43,.305,.18)
        f.b(2,a,v-.142,z+.185*j-.043,1.47,.063,.05)
    for k in (-.68,.68):
        for j in (0,5,10,15,20):
            f.b(20,a+k,j*.29+.18,z+.185*j-.32,.1,.1,1.26)
        for h in (.22,.95):
            f.line(20,(a+k,.18,z+h),(a+k,5.98,z+h+3.7),.057,n=4)
        f.line(16,(a+k,.18,z-.27),(a+k,5.98,z+3.43),.145,n=4)
    f.b(22,a,8.02,z+3.72,1.75,3.86,.165)
    for v in (7.6,9.8):f.b(20,a-.68,v,t.land(*f.xy(a-.68,v))-.4,.14,.14,z+4.7-t.land(*f.xy(a-.68,v))+.4)
    f.b(20,a-.68,8.02,z+4.7,.1,3.86,.08)
    f.b(20,a,9.9,z+4.7,1.5,.08,.08)
    # The landing goes on past the window to the door of the hall.
    north.door(d/2-9.1,z+3.89,4)
    flue(f,.9,11.83,ridge+.8)


def butler(t):
    x,y,peak=t.CP[222]
    f = Front(t,x+.265,y,W)
    z = -46.31
    _,side,back,north = shell(f,6.18,9.62,z,peak-1.91,peak,4,2)
    f.window(0,z+3.04,.72,1.15,False,2,16,2,3,False)
    for u in (-1.81,1.81):
        f.window(u,z+.62,.86,1.53,u>0,2,16,2,3)
    f.door(0,z,2)
    f.steps(0,0,z,1.56)
    for u in (-3,.2,3.21):
        side.window(u,z+.68,.86,1.51,u<0)
        north.window(u,z+.68,.86,1.51,u>2)
    back.window(0,z+.75,.82,1.41)
    flue(f,.36,5.9,peak+.88,2.7)


def upper_roof(t):
    """Second roof over the walk before both fronts of S202.

    E, January 1878, looks at its north end. The roof falls from -43.7 at the
    wall to -44.2 at 4.35 m out, and its dark underside ends where these two
    fronts end. A narrow boarded end with small panes stands under it at Cherry.
    The rail behind the first roof shows at the south end only. Its run along the
    street and the posts are estimates.
    """
    north, south, out = -515.15, -527.55, 4.35
    f = Front(t, -306.1, (north+south)/2, W)
    a, wall, edge = (north-south)/2, -43.68, -44.2
    f.start()
    f.face(15, (-a,-out,edge),(a,-out,edge),(a,0,wall),(-a,0,wall))
    f.face(16, (-a,0,wall-.1),(a,0,wall-.1),(a,-out,edge-.1),(-a,-out,edge-.1))
    f.b(16, 0, -out, edge-.24, 2*a, .1, .25)
    for u in (-a, a):
        f.line(16, (u,-out,edge-.1), (u,0,wall-.1), .1, n=4)
    # It stands on the outer part of the first roof, which falls .32 m in 5.69.
    deck = lambda u: t.land(-306.1, -518.4 if u < 0 else -524.65)+.36+3.36+.32*(1-out/5.69)
    posts = [-a+.1, -a/3, a/3, a-.1]
    for u in posts:
        f.b(16, u, -out+.1, deck(u)-.15, .12, .12, edge-deck(u)+.1)
    for u, v in zip(posts, posts[1:]):
        f.line(16, (u,-out+.1,deck(u)+.75), (v,-out+.1,deck(v)+.75), .04, n=4)
    for h in (.4, .75):
        f.line(16, (a-.1,-out+.1,deck(a)+h), (a-.1,-.05,deck(a)+h+.2), .035, n=4)
    foot = t.land(*f.xy(-a, -.4))
    f.b(22, -a+.05, -.4, foot-.1, .1, .8, wall-foot-.05)
    f.b(4, -a+.05, -.4, wall-.35, .16, .88, .22)
    end = f.offset(-a, -.4, W)
    end.start()
    for h in (foot+1.6, wall-1.35):
        end.b(46, 0, -.03, h, .4, .06, .85)
    f.block(-a+.05, -.4, .12, .8)


def shop(t, y, w, depth, height, paint, trim, name="", upper=False, x=-308.27, sashes=None):
    f = Front(t,x,y,W)
    z = t.land(f.x,y)+.36
    eave = z+(6.76 if upper else 3.39)
    _,side,back,north = shell(f,w,depth,z,eave,z+height-.31,paint,trim,falsefront=True)
    f.start()
    f.b(paint,0,.06,eave-.13,w,.21,z+height-eave+.13)
    for b,h,d in [(0,.135,.27),(-.29,.16,.2),(-.54,.064,.12)]:
        f.b(trim,0,-.075,z+height+b,w+.13,d,h)
    display(f,w,z,trim,False)
    if upper:
        # E shows a blank front above the upper roof of S202, and none of its windows.
        for u in sashes or ():
            f.window(u,-44.95,.95,.98,False,trim)
    if name:
        lettering(f,name,z+3.04 if upper else z+height-.99,w-.66,.54)
    canopy(f,w+.08,z+3.36,max(2,round(w/2.72)),trim,3.52+x+308.27)
    floor = max(z,t.land(*back.xy(0,0))+.16)
    back.door(0,floor)
    for u in (-1,1):
        back.window(u*w*.32,floor+.54,.78,1.31)
    if upper:
        for u in (-3.91,0,3.91):
            side.window(u,z+4.2,1.05,1.78,u==0)
    flue(f,.67,depth-2.78,z+height+.63)


def dispatch(t):
    f=Front(t,-262.55,-586.08,S)
    z=-45.96
    _,east,back,west=shell(f,8.5,16.84,z,z+6.94,z+8.89,18,2,brackets=True)
    for j in (-1,0,1):
        f.window(j*2.57,z+4.21,1.21,1.91,j==1,2)
        if j: f.window(j*2.57,z+.75,1.42,1.88,True,2)
        back.window(j*2.52,z+4.13,1,1.88)
    f.door(0,z,2,True)
    back.door(1,z+.95)
    back.steps(1,0,z+.95,1.4)
    for i in range(5):
        west.window(-6.32+i*3.16,z+4.18,.97,1.95,i==3,2)
        east.window(-6.32+i*3.16,z+4.18,.97,1.95,i==1,2)
        if i in (0,1,3):
            west.window(-6.32+i*3.16,z+1.1,1.14,1.67,i==3)
    canopy(f,8.66,z+3.43,3,2,4.42)
    lettering(f,"D I S P A T C H",z+3.83,6.45)
    flue(f,-1.31,12,z+9.52)


def office(t,x,w,depth,paint):
    f=Front(t,x,-586.46,S)
    z=t.land(x,-586.46)+.29
    _,side,back,_=shell(f,w,depth,z,z+3.49,z+4.88,paint,4,falsefront=True)
    f.start()
    f.b(paint,0,.08,z+3.36,w,.2,1.78)
    f.b(4,0,0,z+5.04,w+.2,.37,.165)
    f.b(2,0,-.11,z+4.73,w,.2,.13)
    f.door(-1,z,4,True)
    f.window(.91,z+.76,1.19,1.93,paint==1)
    back.window(0,z+1.08,1.01,1.67)
    canopy(f,w,z+3.28,2,4,3.58)
    flue(f,-.66,depth-1,z+5.47)


def dwelling(t,x,y,angle,w,d,paint,upper):
    f=Front(t,x,y,angle)
    z=t.land(x,y)+.52
    h=6.32 if upper else 3.66
    _,side,back,north=shell(f,w,d,z,z+h,z+h+2.04,paint,4)
    for k in (-1,1):
        f.window(k*w*.31,z+.79,.93,1.69,k<0)
        if upper: f.window(k*w*.31,z+4.09,1.01,1.64,k>0)
        back.window(k*w*.29,z+1.08,.86,1.45)
        for g in (side,north):
            g.window(k*d*.32,z+.91,.9,1.55,k<0)
            if upper:g.window(k*d*.32,z+4.05,.9,1.59)
    f.door(0,z)
    if upper:
        f.gallery(0,z,w-.46,1.87,3.09,3,4)
        f.steps(0,-1.87,z,1.73)
    else:
        f.window(0,z+3.86,.78,1.11)
        f.steps(0,0,z,1.57)
    flue(f,-.86,d*.62,z+h+2.74)


def shed(t,x,y,w,d,high):
    f=Front(t,x,y,W)
    z=t.land(x,y)+.31
    e=z+(4.44 if high else 2.78)
    _,side,back,_=shell(f,w,d,z,e,e+1.47,22,16)
    f.start()
    f.b(5,0,-.062,z,2.93,.18,2.61)
    for j in range(14):
        f.b(13 if j%3 else 22,(j-6.5)*.194,-.167,z+.04,.185,.09,2.36)
    for a in (-1,1):
        f.line(20,(a*1.31,-.239,z+.18),(a*.08,-.239,z+2.31),.057,n=4)
    if high:
        f.window(0,e-.93,1.03,1.42)
        side.window(0,z+2.33,.85,1.31)


def build(t):
    # Site order matches the evidence register. The two doorway ranges
    # on James each have a separate roof and a separate inspector entry.
    hall(t)                                      # S500
    butler(t)                                    # S501
    dwelling(t,-285.15,-546.64,W,7.56,8.98,2,False)
    dispatch(t)                                  # S503
    office(t,-255.34,4.73,9.17,1)
    office(t,-250.19,4.65,8.41,22)
    # The corner hall's western section meets the existing CP211 shell. E and H
    # show two fronts here, the south one higher with an open frame on top.
    for y,w,top in ((-518.4,6.55,-41.9),(-524.65,5.85,-40.35)):
        z=t.land(-306.1,y)+.36
        shop(t,y,w,10.2,top-z,18 if y>-520 else 1,4,upper=True,x=-306.1,sashes=(-1.7,) if y>-520 else ())  # S202
    upper_roof(t)
    f=Front(t,-306.1,-524.65,W)
    for u in (-2.6,2.6):f.line(4,(u,.1,-40.35),(u,.1,-38.9),.05,n=4)
    f.line(4,(-2.6,.1,-38.9),(2.6,.1,-38.9),.05,n=4)
    shop(t,-529.92,4.26,13.97,4.98,22,2)         # S506
    shop(t,-534.66,5.18,24.34,5.61,2,4)
    shop(t,-539.34,3.54,12.41,4.73,18,2)
    shop(t,-554.91,5.93,16.18,4.98,2,4)
    shop(t,-561.02,5.69,15.65,5.46,18,2)
    shop(t,-567.82,7.23,14.69,5.77,22,4)         # S511
    dwelling(t,-235.94,-548.65,E,8.02,13.78,2,True)
    dwelling(t,-235.84,-558.68,E,7.46,11.38,18,False)
    shed(t,-266.4,-555.6,5.86,7.64,True)
    shed(t,-278.42,-561.72,4.65,5.48,False)
    t.rotate()
    t.chunk()
    grounds(t)


def grounds(t):
    s=t.street
    # A through alley links the two cross streets, with separate
    # plank walks along the right of way and under the shop awnings.
    # Pass on the building side of the measured Front Street pole (88).
    s.boards(-309.47,-512.8,-309.47,-525,1.81)
    s.boards(-309.47,-525,-310.02,-529,1.81)
    s.boards(-310.02,-529,-310.02,-574,1.89)
    s.boards(-310.02,-574,-312.8,-579,1.65)
    s.boards(-312.8,-579,-312.8,-589.25,1.68)
    s.boards(-309.47,-512.8,-305,-512.8,1.33)
    s.walk('James',1,-301,-230.25,1.64,8.18)
    # Clear the oblique south wall of Yesler’s house before turning up James.
    s.boards(-312.8,-589.25,-303,-589.25,1.64)
    s.boards(-303,-589.25,-301,-588.05,1.64)
    s.walk('Second',-1,-589.48,-513.42,1.53,8.4)
    s.boards(-233,-513.36,-230.23,-513.42,1.38)
    for lo,hi in [(-586,-563.7),(-561.74,-559.57),(-557.74,-549.56),
                  (-547.69,-528),(-525.7,-516)]:
        s.rail('Second',-1,lo,hi,2,'picket')
    for v,x in [(-548.65,-233.8),(-558.68,-235.22)]:
        s.boards(-230.26,v,x,v,1.12)
    s.panel(-253,-516,-253,-535.55,22,"rail")
    s.panel(-253,-535.55,-233,-535.55,2,"picket")
    s.panel(-252,-565,-233,-565,22,"rail")
    s.panel(-279,-551,-279,-555,22,"rail")
    # Broken lengths of paling, service gates and back walks. The central
    # through lane stays open to wagons and to both side yards.
    for a,b in [(-538,-529),(-553,-549),(-568,-565),(-583,-574)]:
        s.panel(-273.52,a,-273.52,b,22,"rail")
    for a,b in [(-548,-541),(-566,-559),(-532,-523)]:
        s.panel(-267.59,a,-267.59,b,16,"rail")
    s.boards(-270.7,-542.12,-286.82,-542.12,1.09)
    s.boards(-270.7,-567.36,-261.69,-567.36,1.22)
    s.boards(-246.26,-582.51,-246.26,-589.13,1.19)
    s.boards(-246.26,-582.51,-245.5,-582.51,1.19)
    s.panel(-287,-574,-299,-574,2,'picket')
    # A pale gap in H, the band of trees in E and Glover's yard between
    # the shops and Yesler's house. Individual stems are interpretive.
    # H shows the foot of the first by the walk near James, and E its crown, 13 m high.
    trees=[(-311.32,-590.5,13.4),(-309,-573.54,7.66),(-304.8,-574.8,7.3),(-297,-576,6.84),
           (-291,-574.92,8.28),(-283,-575,7.18),(-281,-568,5.3),
           (-250,-565.8,6.4),(-252,-543.9,7.73),(-254,-538,6.86),
           (-240,-533,5.8),(-249,-527,7.7),(-256,-522,6.27),
           (-277.6,-532.85,6.52),(-287.2,-552.6,5.12),(-243,-572.3,6.44)]
    for j,(x,y,h) in enumerate(trees):
        tree(t,x,y,h,j%8,.38)
    tree(t,-311.59,-584.5,9.5,3,.2)     # A slim one beside it in H, bare below the shared crown
    t.rotate()
    t.chunk()
