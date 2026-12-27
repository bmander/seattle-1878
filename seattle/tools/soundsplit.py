"""Cut the sound bank in two without encoding it again: birds.mp3, which sing in every year, and
town.mp3, which belongs to 1878. soundscape.py calls this at its end.
"""
import subprocess
import numpy as np

sr = 32000

def decoded(file):
    return np.frombuffer(subprocess.check_output(["ffmpeg","-v","error","-i",file,"-f","f32le","-"]),dtype="<f4")

def split(file, out, clips, last="wren0"):
    """last is the last clip of the birds. The start of each clip counts from its own file."""
    whole = decoded(file)
    seam = clips[last]["start"]+clips[last]["length"]
    after = min(c["start"] for name,c in clips.items() if name!="bark" and c["start"]>seam)
    # In the middle of the silence, so that no sound needs a frame of the other half.
    cut = (seam+after)/2
    subprocess.run(["ffmpeg","-v","error","-y","-i",file,"-t",str(cut),"-c","copy",out/"birds.mp3"],check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-ss",str(cut),"-i",file,"-c","copy",out/"town.mp3"],check=True)
    birds, town = decoded(out/"birds.mp3"), decoded(out/"town.mp3")
    # The cut falls between two frames, and the decoder leaves out some samples. See how many.
    k, n = round(after*sr), sr//2
    gone = min(range(round(cut*sr)-4000,k),
               key=lambda g: abs(town[k-g:k-g+n]-whole[k:k+n]).max())
    for name,clip in clips.items():
        clip["file"] = "bark" if name=="bark" else "birds" if clip["start"]<cut else "town"
        if name=="bark": continue
        first, length = round(clip["start"]*sr), round(clip["length"]*sr)
        part, start = (birds,first) if clip["file"]=="birds" else (town,first-gone)
        # A loop would click if it were off by a few samples.
        if start<0 or not np.array_equal(part[start:start+length],whole[first:first+length]):
            raise ValueError(f"{name} is not the same after the cut")
        if clip["file"]=="town": clip["start"] = round(clip["start"]-gone/sr,8)
