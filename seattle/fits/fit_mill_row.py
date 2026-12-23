"""Pioneer Place, south side of Mill. Picks are in the viewer's 900 px frames.
u runs east along Mill and v north. All orientations and stations stay fixed.
The parapets have no independent depth. Their shared v comes from the street
line between the grocery and the tall gabled store. Roof picks for the low
gable are the outer trim, including the projection in front of the wall.
"""
from seattle.viewfinder import project
from seattle.builders.pioneer_place import world
import numpy as np
from scipy.optimize import least_squares

PARAPETS = {
    'S387': [(323,173),(410,150)], # east, west
    'S388': [(244,214),(318,199)],
}
GABLE = { # east rake end, peak, west rake end
    'E': [(505,389),(544,356),(582,390)],
    'K': [(475,566),(493,503),(509,556)],
}

def pixel(letter,u,v,h):
    return project(letter,[*world(u,v),h],900)

def solve(verbose=False):
    results={}
    def record(key,fit):
        rms=np.sqrt(np.mean(np.sum(fit.fun.reshape(-1,2)**2,axis=1)))
        results[key]=fit.x
        if verbose: print(key,fit.x.round(3),'point RMS',round(rms,2),'px',fit.fun.reshape(-1,2).round(1))
        assert fit.success and np.isfinite(rms),key
    for key,picks in PARAPETS.items():
        def residual(p):
            u,w,z=p
            return np.concatenate([pixel('I',u+s*w/2,-10.60,z)-pt for s,pt in zip((1,-1),picks)])
        record(key,least_squares(residual,[68,6,-44]))
    def residual(p):
        u,v,w,e,h=p
        return np.concatenate([pixel(letter,u+s*w/2,v,e if s else h)-pt
            for letter,picks in GABLE.items() for s,pt in zip((1,0,-1),picks)])
    record('S389',least_squares(residual,[45,-10.4,7,-47,-45]))
    return results

if __name__=='__main__':solve(True)

# The western rake is screened by the grocery in E. Use the visible
# eastern half with a symmetry assumption. The two jamb positions in K
# constrain glazing at a specified reveal, not a party line or a lot.
def western_picks():
    wall=-10.92
    def solve_point(letter,uv,v):
        def residual(p):
            return pixel(letter,p[0],v,p[1])-uv
        fit=least_squares(residual,[36,-48])
        assert fit.success and np.linalg.norm(fit.fun)<.01
        return fit.x
    u,ridge=solve_point('E',(626,366),wall+.265)
    east,rake=solve_point('E',(592,388),wall+.265)
    w=2*(east-u-.342)
    jambs=[solve_point('K',(x,662),wall+.18)[0] for x in (536,567)]
    return (u,wall,w,8.68,-51.32,rake+.122,ridge),jambs

if __name__=='__main__':
    plan,jambs=western_picks()
    print('S390  east part',np.round(plan,3),'entrance axes u',np.round(jambs,3))
