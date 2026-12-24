"""Where things are, whatever folder a command is run from.

data/ holds what people edit, public/ what the walk loads (scans, baked
tiles, sounds), and build/ whatever the tools draw for a look. The
repository has the first two, but for public/coast/, which town.py bakes.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT/'data'
PUBLIC = ROOT/'public'
BUILD = ROOT/'build'
