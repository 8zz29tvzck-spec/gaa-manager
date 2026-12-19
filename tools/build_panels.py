#!/usr/bin/env python3
"""Builds data/panels.js from tools/panels_raw.txt (one line per county: ID|source|XV 1-15|subs).
Checks: 15 starters per county, no duplicate names within a county, every county in data/counties.js covered.
Run: python3 tools/build_panels.py"""
import json, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
rows, errs, retired = {}, [], []
lines = (root / 'tools/panels_raw.txt').read_text().splitlines()
for ln in lines:
    if ln.startswith('RETIRED|'): retired.append(ln.split('|')[1:3])
for ln in lines:
    if not ln.strip() or ln.startswith('#') or ln.startswith('RETIRED|'): continue
    cid, src, xv, subs = ln.split('|')
    xv = [n.strip() for n in xv.split(';') if n.strip()]
    subs = [n.strip() for n in subs.split(';') if n.strip()]
    if len(xv) != 15: errs.append(f'{cid}: {len(xv)} starters')
    seen, clean = set(xv), []
    for s in subs:
        if s not in seen: clean.append(s); seen.add(s)
    if len(set(xv)) != 15: errs.append(f'{cid}: duplicate starter')
    rows[cid] = {'src': src, 'xv': xv, 'subs': clean}
for cid, name in retired:
    r = rows[cid]
    if name in r['xv']:
        # A retired starter is replaced by the first named substitute.
        i = r['xv'].index(name); r['xv'][i] = r['subs'].pop(1 if len(r['subs']) >= 8 else 0)  # skip the reserve keeper
    elif name in r['subs']: r['subs'].remove(name)
    else: errs.append(f'retired not found: {cid} {name}')
ids = re.findall(r"\{ id: '(\w+)'", (root / 'data/counties.js').read_text())
missing = [i for i in ids if i not in rows]
if missing: errs.append('missing: ' + ', '.join(missing))
if errs: print('\n'.join(errs)); sys.exit(1)
out = ['// Real players from published 2026 championship team lists (built by tools/build_panels.py from tools/panels_raw.txt).',
       '// xv is positions 1-15 as named; subs are the named or used substitutes. Names as printed by the source.',
       '// Ratings, ages and attributes for these players are game estimates. Panels are topped up with generated players.',
       'export const PANELS = {']
for cid in ids:
    out.append(f'  {cid}: {json.dumps(rows[cid], ensure_ascii=False)},')
out.append('};')
(root / 'data/panels.js').write_text('\n'.join(out) + '\n')
print('panels', len(rows), 'retired', len(retired), 'players', sum(15 + len(r['subs']) for r in rows.values()))
