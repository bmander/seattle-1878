"""Stewart Street. Roof measurements in original scan pixels from top left.

Positive u runs uphill along Stewart. Both southwest views separate
the west gables. The more frontal G gives eave drops and gallery spans.
All coordinates here are local to the two existing Viewfinder controls.
"""
from math import radians, sin, cos
from seattle.paths import PUBLIC

# The 1888 map bends from the street trace (13.8 degrees) to a slightly
# steeper line on block 208. The lot lines run perpendicular to Stewart.
angle = radians(16.8)
C,S = cos(angle),sin(angle)
spacing, wing, depth, rise = 11.9, 5.6, 8.1, 3.15
inset = 3.15
gallery_w, gallery_d, storey = 8.75, 13.0, 3.12
double_floor = -.65
gallery_floor = 8.49

# The two projecting wings leave a recessed shared entrance. The shallow
# lower strip at the back is an interpretation of the later survey.
lots = {
    'S273': [(depth/2, y, depth, wing) for y in (0,spacing)] + [
        ((depth+inset)/2,spacing/2,depth-inset,spacing-wing),
        (depth+1.26,spacing/2,2.52,spacing+wing)],
    'S274': [(gallery_w/2,gallery_d/2,gallery_w,gallery_d)],
    'S439': [(4.05,0,8.1,6.35),(9.8,0,3.4,4.35)],
    'S440': [(3.4,0,6.8,5.4),(7.4,1.,1.2,3.)],
}
# AY is the best evidence for the intervening gable. Its assumed
# setback fixes the range of the ray. Neither cottage is a survey fix.
# S440 meets the gallery house at the same corner in AY and in G. The two
# lines of sight put it farther back and make it shorter than first drawn.
origins = {'S273':270, 'S274':324, 'S439':(-265.6,535.,8.4),
           'S440':(-242.6,551.,14.42)}

def base(key, cp):
    anchor = origins[key]
    return cp[anchor] if isinstance(anchor,int) else anchor

def footprint(key, cp):
    x,y,_ = base(key,cp)
    return [[x+C*u-S*v,y+S*u+C*v,w,d,angle] for u,v,w,d in lots[key]]

picks = {
    'S273': {
        'G': {'North peak':(124,339.6), 'South ridge end':(170,337.5),
              'South eave':(143.7,350), 'North inner eave':(128,351.5)},
        'AC': {'North peak':(871,385), 'South eave':(885,389.5)},
        'AY': {'North peak':(120,217.1), 'South eave':(130,221.2)},
        'H': {'North peak':(1395,689.5)},
    },
    'S274': {
        'G': {'West return':(324.5,306.5), 'East end':(375,306),
              'Gallery corner':(342.8,318.6), 'Gallery end':(374.5,318)},
        'AC': {'West return':(964,369), 'East end':(994,368),
               'Gallery corner':(978,374.5)},
        'AY': {'West return':(176,207), 'East end':(191.5,206)},
        'H': {'West return':(1617,644)},
    },
}

def cages(runs,cp):
    from seattle.fits.fit_landmarks import Cage
    from seattle.builders import pioneer_place as district
    result = {}
    for key, name, walk, feature in [
        ('S273','Front Street double house','doublehouse','South peak'),
        ('S274','Second and Stewart galleries','stewart','Roof corner')]:
        x,y,z = base(key,cp)
        if key=='S273':
            size = depth,spacing+wing,z-rise-double_floor,rise
            centre = depth/2,spacing/2,double_floor
        else:
            size = gallery_w,gallery_d,z-gallery_floor,1.52
            centre = gallery_w/2,gallery_d/2,gallery_floor
        g = Cage(runs[key],name,walk,(*district.local(x,y),0),angle-district.angle,
                 centre,size,feature,'G AC AY H','H AY')
        if key=='S273':
            for prefix,v,j in [('South',0,-1),('North',spacing,1)]:
                g.add(prefix+' peak',0,v,z)
                g.add(prefix+' ridge end',depth,v,z)
                g.line(prefix+' peak',prefix+' ridge end')
                for side,k in [(' eave',j),(' inner eave',-j)]:
                    edge = prefix+side
                    b = v+k*(wing/2+.23)
                    g.add(edge,0,b,z-rise)
                    g.add(edge+' back',depth,b,z-rise)
                    g.add(edge+' base',0,v+k*wing/2,double_floor)
                    g.line(prefix+' peak',edge,edge+' back',prefix+' ridge end')
                    g.line(edge,edge+' base')
            g.line('South inner eave','North inner eave')
        else:
            for label,h in [('Roof',z),('Gallery',z-storey),('Floor',gallery_floor)]:
                g.add(label+' corner',0,0,h)
                left,right = ('West return','East end') if label=='Roof' else (label+' return',label+' end')
                g.add(left,0,gallery_d,h)
                g.add(right,gallery_w,0,h)
                g.line(left,label+' corner',right)
            g.add('Hip',gallery_w/2,5.1,z+size[3])
            g.line('Roof corner','Hip','East end')
            g.line('Roof corner','Gallery corner','Floor corner')
            g.line('West return','Gallery return','Floor return')
            g.line('East end','Gallery end','Floor end')
        for letter,pts in picks[key].items():
            for label,pt in pts.items():
                g.pick(letter,label,*pt)
        g.survey({origins[key]:feature}, 'G AC AY H')
        result[key] = g.spec
    return result

if __name__=='__main__':
    # Recover the peak separation and ridge depth without moving the
    # measured peaks. Fit G and AC, compare the independent AY and H picks.
    import numpy as np
    from math import tan
    from scipy.optimize import least_squares
    root = PUBLIC/'survey'
    from seattle.viewfinder import photos, sizes
    def errors(params, views):
        separation,length,slope,drop = params
        c,s = cos(radians(slope)),sin(radians(slope))
        points = {'North peak':(0,separation,0),'South ridge end':(length,0,0),
                  'South eave':(0,-3.03,-drop),'North inner eave':(0,separation-3.03,-drop)}
        residual = []
        for letter in views:
            q = photos[letter]
            mark = next(m for m in q['marks'] if m['i']==270)
            w,h = sizes[letter]
            f = .5/tan(radians(q['fov'])/2)
            def pixel(u,v,z):
                i,j,k = np.array(q['axes'])@(np.array(mark['xyz'])+[u*c-v*s,u*s+v*c,z]-q['cam'])
                return np.array([w*(.5+f*i/k),h*(.5-f*q['aspect']*j/k)])
            for name,xy in picks['S273'][letter].items():
                predicted = pixel(*points[name])-pixel(0,0,0)+np.array(mark['obs'])*[w,h]
                residual.extend(predicted-xy)
        return np.array(residual)
    priors = np.array([11.5,8,16.3,3])
    def loss(params):
        return np.r_[errors(params,['G','AC']),(params-priors)/[1.5,1,2,.5]]
    trial = least_squares(loss,priors,loss='soft_l1')
    print('Spacing, depth, bearing in degrees and roof rise',trial.x.round(2))
    for letter in ['G','AC','AY','H']:
        print(letter,'relative to 270',errors([spacing,depth,16.8,rise],[letter]).reshape(-1,2).round(2))
