#!/usr/bin/env python3
"""Builds data/panels.js from tools/panels_raw.txt (one line per county: ID|source|XV 1-15|subs)
and tools/clubs_raw.txt (ID|name|club|source). Clubs are matched on first initial + surname.
Checks: 15 starters per county, no duplicate names within a county, every county in data/counties.js covered.
Hurling: python3 tools/build_panels.py hurling reads tools/hpanels_raw.txt and tools/hclubs_raw.txt and writes data/hpanels.js.
In hurling an XV of "-" means the source gave a panel without positions; counties with no list are generated in the game.
Run: python3 tools/build_panels.py [hurling]"""
import json, pathlib, re, sys, unicodedata
root = pathlib.Path(__file__).resolve().parent.parent
H = len(sys.argv) > 1 and sys.argv[1] == 'hurling'
pre = 'h' if H else ''
rows, errs, retired, checks, pos = {}, [], [], {}, {}
lines = (root / f'tools/{pre}panels_raw.txt').read_text().splitlines()
for ln in lines:
    if ln.startswith('RETIRED|'): retired.append(ln.split('|')[1:3])
    if ln.startswith('CHECK|'): f = ln.split('|'); checks[f[1]] = int(f[2])
    if ln.startswith('POS|'): f = ln.split('|'); pos.setdefault(f[1], {})[f[2]] = f[3]
for ln in lines:
    if not ln.strip() or ln.startswith('#') or ln.startswith('RETIRED|') or ln.startswith('CHECK|') or ln.startswith('POS|'): continue
    cid, src, xv, subs = ln.split('|')
    xv = [] if H and xv.strip() == '-' else [n.strip() for n in xv.split(';') if n.strip()]
    subs = [n.strip() for n in subs.split(';') if n.strip()]
    if xv and len(xv) != 15: errs.append(f'{cid}: {len(xv)} starters')
    seen, clean = set(xv), []
    for s in subs:
        if s not in seen: clean.append(s); seen.add(s)
    if len(set(xv)) != len(xv): errs.append(f'{cid}: duplicate starter')
    rows[cid] = {'src': src, 'xv': xv, 'subs': clean}
for cid, name in retired:
    r = rows[cid]
    if name in r['xv']:
        # A retired starter is replaced by the first named substitute.
        i = r['xv'].index(name); r['xv'][i] = r['subs'].pop(1 if i and len(r['subs']) >= 8 else 0)  # the reserve keeper only replaces the keeper
        if i == 0: r['nogk'] = 1
    elif name in r['subs']: r['subs'].remove(name)
    else: errs.append(f'retired not found: {cid} {name}')
def key(name):
    s = ''.join(c for c in unicodedata.normalize('NFD', name) if unicodedata.category(c) != 'Mn').lower()
    s = re.sub(r"[’'.]", '', s).replace('-', ' ').split()
    sur = re.sub(r'^mac', 'mc', s[-1])
    return s[0][0] + ' ' + sur
clubs = {}
for ln in (root / f'tools/{pre}clubs_raw.txt').read_text().splitlines():
    if not ln.strip() or ln.startswith('#'): continue
    cid, name, club, _src = ln.split('|')
    clubs.setdefault(cid, {})[key(name)] = club
press = {}
if not H:
    for ln in (root / 'tools/press_ratings_raw.txt').read_text().splitlines():
        if not ln.strip() or ln.startswith('#'): continue
        cid, name, mark, game, _s = ln.split('|')
        w = 0.5 if '2025' in game else 1.0  # last season's marks count half
        press.setdefault(cid, {}).setdefault(key(name), []).append((float(mark), w))
nclub = 0
for cid, r in rows.items():
    pm = press.get(cid, {})
    r['press'] = {}
    for n in r['xv'] + r['subs']:
        ms = pm.get(key(n))
        if ms: r['press'][n] = [round(sum(m * w for m, w in ms) / sum(w for _, w in ms), 2), round(sum(w for _, w in ms), 2)]
    r['chk'] = checks.get(cid, 1)
    cm = {}
    for n in r['xv'] + r['subs']:
        c = clubs.get(cid, {}).get(key(n))
        if c: cm[n] = c
    if cm: r['clubs'] = cm; nclub += len(cm)
    for n, l in pos.get(cid, {}).items():
        if n not in r['subs']: errs.append(f'POS name not a sub: {cid} {n}')
        if l not in ('GK', 'FB', 'HB', 'MF', 'HF', 'FF'): errs.append(f'bad line {l}')
    if cid in pos: r['pos'] = {n: l for n, l in pos[cid].items() if n in r['subs']}
ids = re.findall(r"\{ id: '(\w+)'", (root / ('data/hurling.js' if H else 'data/counties.js')).read_text())
missing = [i for i in ids if i not in rows]
if missing and not H: errs.append('missing: ' + ', '.join(missing))
unknown = [i for i in rows if i not in ids]
if unknown: errs.append('unknown county: ' + ', '.join(unknown))
if errs: print('\n'.join(errs)); sys.exit(1)
out = [f'// Real players from published 2026 {"hurling" if H else "football"} team lists (built by tools/build_panels.py from tools/{pre}panels_raw.txt).',
       '// xv is positions 1-15 as named; subs are the named or used substitutes. Names as printed by the source.',
       '// chk = how many independent team lists the panel was checked against; clubs come from tools/clubs_raw.txt where a source gave them.',
       '// Ratings and attributes are game estimates, and so are ages except the birth years in data/ages.js. Panels are topped up with generated players.',
       f'export const {"H" if H else ""}PANELS = {{']
for cid in ids:
    if cid not in rows: continue
    out.append(f'  {cid}: {json.dumps(rows[cid], ensure_ascii=False)},')
out.append('};')
(root / f'data/{pre}panels.js').write_text('\n'.join(out) + '\n')
print('panels', len(rows), 'clubs', nclub, 'retired', len(retired), 'players', sum(15 + len(r['subs']) for r in rows.values()))
