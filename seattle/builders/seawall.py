"""Log seawall below Front."""
from seattle.builders import waterfront_1878

def build(t):
 # Log seawall, seen in the panorama looking east.
 for y,length in [(-358.05,66.9),(-414,41)]:
  waterfront_1878.log_wall(t,y,length)
