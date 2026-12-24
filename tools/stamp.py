#!/usr/bin/env python3
"""Stamp a version on every module import so browsers fetch fresh files after each deploy.
Run before committing: python3 tools/stamp.py"""
import re, pathlib, time
root = pathlib.Path(__file__).resolve().parent.parent
v = time.strftime('%Y%m%d%H%M%S')
pat = re.compile(r"""((?:from|import)\s*\(?\s*['"])(\.{1,2}/[^'"?]+\.js)(\?v=\w+)?(['"])""")
for f in list(root.glob('*.js')) + list(root.glob('data/*.js')):
    s = f.read_text(); n = pat.sub(lambda m: f"{m.group(1)}{m.group(2)}?v={v}{m.group(4)}", s)
    if n != s: f.write_text(n)
idx = root / 'index.html'; s = idx.read_text()
idx.write_text(re.sub(r'src="(?:app|main)\.js(\?v=\w+)?"', f'src="main.js?v={v}"', s))
print('stamped', v)
