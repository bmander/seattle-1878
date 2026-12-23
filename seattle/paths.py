"""Where things are, whatever folder a command is run from.

data/ holds what people edit, public/ what the walk loads (scans, baked
tiles, sounds), and build/ whatever the tools draw for a look. Only the
first two are in the repository.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT/'data'
PUBLIC = ROOT/'public'
BUILD = ROOT/'build'
