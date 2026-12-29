"""A merge driver for git: puts two branches together record by record in the files of data/.

These files have one record a line, and git merges lines. So two branches that each add a building
at the end of a list, or change different fields of one record, get a conflict. This merges by the
id and then by the field. Where both sides changed one field it keeps ours, names the record and
reports a conflict, but a sentence that one added to a text goes to the end of the other's. Where the
frame of a file differs it merges by the line, as git does.
data/later/years.json and public/survey/architecture.json are worked out from the others, so they
are left as they are. Make them anew after the merge: docs/ERAS.md, and python3 -m seattle.town.

    python3 -m seattle.tools.merge_records install       once in each clone
    git merge other-branch
    git config --remove-section merge.records            to be rid of it
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ATTRIBUTES = """data/**/*.json merge=records
data/later/years.json merge=mine
public/survey/architecture.json merge=mine
docs/research/README.md merge=union
docs/later-town.md merge=union
data/later/ground/README.md merge=union
src/survey/chapters.js merge=union
"""


def install():
    def git(*words):
        return subprocess.run(['git', *words], check=True, capture_output=True, text=True).stdout.strip()
    git('config', 'merge.records.driver', f'python3 {Path(__file__).resolve()} %O %A %B %P')
    git('config', 'merge.mine.driver', 'true')
    file = Path(git('rev-parse', '--git-path', 'info/attributes'))
    old = file.read_text() if file.exists() else ''
    file.parent.mkdir(exist_ok=True)
    file.write_text(old+''.join(l+'\n' for l in ATTRIBUTES.splitlines() if l not in old.splitlines()))


KEY = re.compile(r'^\s*(?:\{\s*"(?:id|letter)"\s*:\s*"([^"]+)"|"([^"]+)"\s*:)')


def read(file):
    """The records by (how many lines of the frame stand before it, its id), and the frame."""
    records, frame = {}, []
    for line in Path(file).read_text().split('\n'):
        text = line.rstrip()
        body = text.removesuffix(',')
        m = KEY.match(body)
        if m:
            try:
                json.loads(body if m[1] else '{'+body+'}')
            except ValueError:
                m = None
        if not m:
            frame.append(text)
            continue
        key = len(frame), m[1] or m[2]
        if key in records:
            raise ValueError(f'{key[1]} twice')
        records[key] = body
    return records, frame


def fields(line):
    """Its name if it is an entry of an object, and what it holds."""
    bare = line.lstrip().startswith('{')
    whole = json.loads(line if bare else '{'+line+'}')
    if bare:
        return None, whole
    (name, value), = whole.items()
    return name, value


def together(old, ours, theirs):
    """One record of the two, and the fields that both changed."""
    if ours == theirs or theirs == old:
        return ours, []
    if ours == old:
        return theirs, []
    if None in (old, ours, theirs):
        return ours if ours is not None else theirs, ['the record']
    (name, a), (_, b), (_, o) = map(fields, (ours, theirs, old))
    if not all(isinstance(x, dict) for x in (a, b, o)):
        return ours, ['the record']
    out, both = dict(a), []
    for f in dict.fromkeys([*b, *o]):
        va, vb, vo = a.get(f), b.get(f), o.get(f)
        if vb == vo or va == vb:
            continue
        if va == vo:
            if f in b:
                out[f] = vb
            else:
                out.pop(f, None)
        elif all(isinstance(v, list) and all(isinstance(x, str) for x in v) for v in (va, vb)):
            before = vo or []
            out[f] = [x for x in va if x in vb or x not in before]+[x for x in vb if x not in va and x not in before]
        elif all(isinstance(v, str) and v for v in (va, vb, vo)) and (va.startswith(vo+' ') or vb.startswith(vo+' ')):
            # One added a sentence to a text that the other wrote anew.
            out[f] = va+vb[len(vo):] if vb.startswith(vo+' ') else vb+va[len(vo):]
        elif f == 'why' and all(isinstance(v, str) and v for v in (va, vb)):
            # Both wrote it anew. The sentences of both stay, but not one that either took out.
            mine, yours, before = (re.split(r'(?<=[.])\s+(?=[^a-z])', v or '') for v in (va, vb, vo))
            out[f] = ' '.join([s for s in mine if s in yours or s not in before]+[s for s in yours if s not in mine and s not in before])
        else:
            both.append(f)
    if 'line' in both:
        # Heights and gauges go point by point with the line.
        for f in ('level', 'apart'):
            if f in a:
                out[f] = a[f]
            else:
                out.pop(f, None)
    marks = (', ', ': ') if '": ' in ours else (',', ':')
    text = json.dumps(out, ensure_ascii=False, separators=marks)
    lead = ours[:len(ours)-len(ours.lstrip())]
    return lead+(text if name is None else json.dumps(name, ensure_ascii=False)+marks[1]+text), both


def merge(base, ours, theirs, name):
    try:
        (o, *_), (a, frame), (b, other) = old, *_ = read(base), read(ours), read(theirs)
        if not old[1] == frame == other:
            raise ValueError('the frames differ')
        order = list(a)
        coming = list(b)
        for i, key in enumerate(coming):
            if key in a or key in o:
                continue
            before = next((k for k in reversed(coming[:i]) if k in order and k[0] == key[0]), None)
            at = order.index(before)+1 if before else next((j for j, k in enumerate(order) if k[0] >= key[0]), len(order))
            order.insert(at, key)
        lines, both = [], []
        for n in range(len(frame)+1):
            kept = []
            for key in [k for k in order if k[0] == n]:
                text, clash = together(o.get(key), a.get(key), b.get(key))
                both += [f'{key[1]}: {f}' for f in clash]
                if text is not None:
                    kept.append(text)
            after = frame[n].strip() if n < len(frame) else ''
            last = not after or after[0] in ']}'
            lines += [t+('' if last and i == len(kept)-1 else ',') for i, t in enumerate(kept)]
            lines += frame[n:n+1]
        text = '\n'.join(lines)
        json.loads(text)
    except ValueError as e:
        print(f'{name}: {e}, so it is merged by the line', file=sys.stderr)
        return subprocess.run(['git', 'merge-file', '-L', 'ours', '-L', 'base', '-L', 'theirs', ours, base, theirs]).returncode != 0
    Path(ours).write_text(text)
    if both:
        print(f'{name}: both sides changed {", ".join(both)}. Ours is kept, look at them.', file=sys.stderr)
    return bool(both)


if __name__ == '__main__':
    if sys.argv[1:] == ['install']:
        install()
    elif len(sys.argv) == 5:
        sys.exit(merge(*sys.argv[1:]))
    else:
        sys.exit(__doc__)
