"""Photo X, board shed visible just to the right of the paired vents.
Single-camera estimate. x,y,z are in scene metres. Keep the northing
assumption explicit so later correspondences can supersede it.
"""
import numpy as np
from scipy.optimize import least_squares
from viewfinder import photos, project

# Ridge ends, near right eave and far right eave. Full scan, top left origin.
PICKS=np.array([[710.6,444.5],[736.1,444.1],[726.1,464.7],[750.2,463.8]])

def solve(y=167.0):
    cam=photos['X']
    u,v=PICKS[0]
    ray=np.array([u-800,800/cam['aspect']-v,800/np.tan(np.radians(cam['fov']/2))])@cam['axes']
    p=cam['cam']+ray*((y-cam['cam'][1])/ray[1])
    def residual(params):
        w,d,rise=params
        corners=[p,p+[0,-d,0],p+[-w/2,0,-rise],p+[-w/2,-d,-rise]]
        return np.array([project('X',pt,900)*1600/900-pick for pt,pick in zip(corners,PICKS)]).ravel()
    fit=least_squares(residual,[4,5,2])
    w,d,h=fit.x
    return p,w-.46,d-.48,h-.1,np.sqrt(np.mean(fit.fun**2))
if __name__=='__main__':print(solve())
