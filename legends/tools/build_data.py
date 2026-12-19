"""Build data/football.js and data/hurling.js from Wikipedia wikitext gathered in /tmp/wk.

Sources (all English Wikipedia, read Dec 2026):
  - List of All Stars Awards winners (football) / (hurling): every All Star XV 1971-2025, plus the
    Cú Chulainn awards 1963-67.
  - "<year> All-Ireland Senior Football/Hurling Championship final" articles: starting XVs where listed.
  - "Category:<County> inter-county Gaelic footballers/hurlers" and each player's infobox
    (county, position, inter-county years, All-Ireland/provincial/league medals).
  - GAA Football Team of the Century/Millennium, Hurling Team of the Century/Millennium.
  - Texaco and All Stars Footballer/Hurler of the Year lists.
"""
import re, json, os, glob, math, sys
from collections import defaultdict
W = '/tmp/wk'
COUNTIES = "Antrim Armagh Carlow Cavan Clare Cork Derry Donegal Down Dublin Fermanagh Galway Kerry Kildare Kilkenny Laois Leitrim Limerick Longford Louth Mayo Meath Monaghan Offaly Roscommon Sligo Tipperary Tyrone Waterford Westmeath Wexford Wicklow".split()
# position groups: GK, CB (corner-back), FB, WB (wing-back), HB (centre-back), M, WF, CF, CO (corner-fwd), FF
ASPOS = dict(GK='GK', RCB='CB', LCB='CB', FB='FB', RWB='WB', LWB='WB', CB='HB', MD='M', RWF='WF', LWF='WF', CF='CF', RCF='CO', LCF='CO', FF='FF')
NUMPOS = {1:'GK',2:'CB',3:'FB',4:'CB',5:'WB',6:'HB',7:'WB',8:'M',9:'M',10:'WF',11:'CF',12:'WF',13:'CO',14:'FF',15:'CO'}
def text_pos(s):
    s = s.lower().replace('-', ' ').replace('half back', 'back').replace('half forward', 'forward')
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
    out = []
    for part in re.split(r'<br ?/?>|,|/|\band\b|;', s):
        p = part.strip()
        if not p: continue
        if 'goal' in p: out.append('GK')
        elif 'corner back' in p: out.append('CB')
        elif 'full back' in p: out.append('FB')
        elif 'wing back' in p: out.append('WB')
        elif 'centre back' in p or 'center back' in p: out.append('HB')
        elif 'midfield' in p: out.append('M')
        elif 'wing forward' in p: out.append('WF')
        elif 'centre forward' in p or 'center forward' in p: out.append('CF')
        elif 'corner forward' in p: out.append('CO')
        elif 'full forward' in p: out.append('FF')
        elif p in ('back', 'defender', 'half back', 'right back', 'left back'): out.append('WB')
        elif p in ('forward', 'half forward', 'right forward', 'left forward'): out.append('WF')
    return out
def strip_links(s):
    s = re.sub(r'<ref[^>]*/>|<ref.*?</ref>', '', s, flags=re.S)
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'\{\{[^{}]*\}\}', '', s)
    return re.sub(r"<[^>]+>|'''?", ' ', s).strip()
def disp(title):
    return re.sub(r'\s*\([^)]*\)$', '', title).strip()

def infobox(txt):
    m = re.search(r'\{\{\s*Infobox (?:Gaelic|GAA)[^\n]*\n(.*?)\n\}\}', txt, re.S | re.I)
    if not m: return None
    f = {}
    for line in m.group(1).split('\n'):
        mm = re.match(r'\s*\|\s*([\w ]+?)\s*=\s*(.*)$', line)
        if mm: f[mm.group(1).strip().lower()] = mm.group(2).strip()
    return f
def num(s):
    m = re.match(r'\s*(\d+)', strip_links(s or ''))
    return int(m.group(1)) if m else 0
def years(s):
    s = strip_links(s or '').replace('present', '2026')
    ys = [int(y) for y in re.findall(r'(1[89]\d\d|20[0-2]\d)', s)]
    if not ys: return None
    if re.search(r'[–-]\s*$', s): ys.append(min(2026, ys[-1] + 3))
    return min(ys), max(ys)

class P:
    def __init__(s, pid):
        s.id = pid; s.name = disp(pid); s.county = defaultdict(int); s.pos = defaultdict(int)
        s.years = set(); s.yr = None; s.allstars = 0; s.cuch = 0; s.finals = 0; s.ai = 0; s.prov = 0; s.lg = 0
        s.poty = []; s.elite = []
players = {'football': {}, 'hurling': {}}
def norm(pid):
    pid = pid.replace('_', ' ').strip()
    return pid[:1].upper() + pid[1:]
def get(code, pid):
    pid = norm(pid); d = players[code]
    if pid not in d: d[pid] = P(pid)
    return d[pid]

# 1. All Stars and Cu Chulainn
for code, f in (('football', 'fb.json'), ('hurling', 'hu.json')):
    for r in json.load(open(f'{W}/{f}')):
        p = get(code, r['id']); p.name = r['name'] if len(r['name']) > 2 else p.name
        p.county[r['county']] += 3; p.pos[ASPOS[r['pos']]] += 3; p.years.add(r['year'])
        if r['award'] == 'allstar': p.allstars += 1
        else: p.cuch += 1
# 2. Finals (team labels are checked against category membership: a side whose players mostly
#    belong to the opponent's county category is relabelled)
cat_raw = defaultdict(set)
for line in open(f'{W}/cats.tsv'):
    c, t = line.rstrip('\n').split('\t')
    m = re.match(r'Category:(\w+) inter-county (hurlers|Gaelic footballers)', c)
    cat_raw[('hurling' if m.group(2) == 'hurlers' else 'football', norm(t))].add(m.group(1))
fixed = 0
for code, f in (('football', 'ffin.json'), ('hurling', 'hfin.json')):
    rows = json.load(open(f'{W}/{f}'))
    groups = defaultdict(list)
    for r in rows: groups[(r['year'], r['county'])].append(r)
    for (y, c), rs in groups.items():
        opp = rs[0]['opp']
        vc = sum(1 for r in rs if c in cat_raw.get((code, norm(r['id'])), ()))
        vo = sum(1 for r in rs if opp in cat_raw.get((code, norm(r['id'])), ()))
        if vo > vc:
            fixed += 1
            for r in rs: r['county'] = opp
    for r in rows:
        if not r['county'] or r['county'] not in COUNTIES: continue
        p = get(code, r['id']); p.county[r['county']] += 2; p.pos[NUMPOS[r['num']]] += 1
        p.years.add(r['year']); p.finals += 1
print('final sides relabelled', fixed, file=sys.stderr)
# 3. Category membership
cat_county = defaultdict(set)
for line in open(f'{W}/cats.tsv'):
    c, t = line.rstrip('\n').split('\t')
    m = re.match(r'Category:(\w+) inter-county (hurlers|Gaelic footballers)', c)
    code = 'hurling' if m.group(2) == 'hurlers' else 'football'
    cat_county[(code, t)].add(m.group(1))
    get(code, t)
# 4. Elite teams
def elite_table(path, label, code):
    txt = open(path).read()
    names = re.findall(r"positions\|[^\]]*\]\]\s*\n\|\s*'''\[\[([^\]|]*)", txt)
    if len(names) < 15:
        names = re.findall(r"\[\[([^\]|]*)(?:\|[^\]]*)?\]\]\s*<br ?/?>\s*\(\[\[\w+ county", txt)
    for i, n in enumerate(names[:15]):
        p = get(code, n.strip()); p.elite.append(label); p.pos[NUMPOS[i + 1]] += 3
    return len(names)
for fn, label, code in [('GAA Football Team of the Century', 'Football Team of the Century', 'football'),
                        ('GAA Football Team of the Millennium', 'Football Team of the Millennium', 'football'),
                        ('Hurling Team of the Century', 'Hurling Team of the Century', 'hurling'),
                        ('Hurling Team of the Millennium', 'Hurling Team of the Millennium', 'hurling')]:
    print(label, elite_table(f'{W}/toc/{fn}.txt', label, code), file=sys.stderr)
# 5. Player of the year
for fn, label, code in [('Texaco Footballer of the Year', 'Footballer of the Year', 'football'),
                        ('All Stars Footballer of the Year', 'Footballer of the Year', 'football'),
                        ('Texaco Hurler of the Year', 'Hurler of the Year', 'hurling'),
                        ('All Stars Hurler of the Year', 'Hurler of the Year', 'hurling')]:
    txt = open(f'{W}/county/{fn}.txt').read()
    for row in re.split(r'\n\|-', txt):
        ym = re.search(r'\b(19[5-9]\d|20[0-2]\d)\b', row)
        lm = re.findall(r'\[\[([^\]|]*)(?:\|[^\]]*)?\]\]', row)
        lm = [x for x in lm if not re.search(r'GAA|county|Championship|File:|Image:|\d{4}|club|Football|Hurling|Camogie', x)]
        if ym and lm:
            p = players[code].get(lm[0].strip())
            if p is not None and ym.group(1) not in p.poty: p.poty.append(ym.group(1))
# 6. Infoboxes
noinfo = 0
for code, d in players.items():
    for pid, p in d.items():
        fn = f'{W}/players/{pid.replace("/", "_")}.txt'
        if not os.path.exists(fn): noinfo += 1; continue
        ib = infobox(open(fn).read())
        if not ib: noinfo += 1; continue
        icode = (ib.get('code', '') + ib.get('sport', '')).lower()
        same = (code == 'hurling') == ('hurl' in icode) or not icode
        if 'football' in icode and 'hurl' in icode: same = True
        sfx = '_h' if code == 'hurling' else '_f'
        def gk(base):
            for k in (base + sfx, base):
                if ib.get(k): return ib[k]
            return ''
        has_sfx = any(k.endswith(sfx) for k in ib)
        if same or has_sfx:
            for g in text_pos(gk('ic_position')): p.pos[g] += 2
            yr = years(ib.get('ic_years') or ib.get('icyears1') or '')
            if yr: p.yr = yr
            p.ai = max(p.ai, num(gk('ic_all_ireland'))); p.prov = num(gk('ic_province'))
            p.lg = num(ib.get('nhl') if code == 'hurling' else ib.get('nfl'))
        if pid in [k[1] for k in []]: pass
        nm = strip_links(ib.get('name', ''))
        if nm and 2 < len(nm) < 40 and not p.name: p.name = nm
        for c in cat_county.get((code, pid), ()): p.county[c] += 1
        cm = strip_links(ib.get('counties', '') or ib.get('county', ''))
        for c in COUNTIES:
            if c in cm and (code, pid) in cat_county and c in cat_county[(code, pid)]: p.county[c] += 1
print('no infobox', noinfo, file=sys.stderr)

ADJ = dict(GK=[], CB=['FB'], FB=['CB'], WB=['HB'], HB=['WB'], M=['HB', 'CF'], WF=['CF'], CF=['WF'], CO=['FF'], FF=['CO'])
def build(code):
    out = []
    for pid, p in players[code].items():
        for c in cat_county.get((code, pid), ()): p.county[c] += 1
        if not p.county: continue
        cats = cat_county.get((code, pid))
        cands = {c: v for c, v in p.county.items() if not cats or c in cats} or p.county
        county = max(cands, key=cands.get)
        if county not in COUNTIES: continue
        if not p.pos: continue
        top = max(p.pos.values())
        groups = [g for g, v in sorted(p.pos.items(), key=lambda x: -x[1]) if v >= top / 3][:3]
        ys = set(p.years)
        if p.yr: ys |= set(range(p.yr[0], p.yr[1] + 1))
        if not ys: continue
        lo, hi = min(ys), max(ys)
        if hi - lo > 25: continue  # bad parse guard
        decs = defaultdict(int)
        for y in ys: decs[y // 10 * 10] += 1
        honour_dec = {y // 10 * 10 for y in p.years}
        decades = sorted(d for d, n in decs.items() if n >= 2 or d in honour_dec)
        if not decades: decades = sorted(decs)
        stars = p.allstars + p.cuch
        early = 1.5 * p.ai + 0.4 * p.prov if lo < 1965 else 0  # no All Stars existed for them
        score = early + 4 * stars + 2.5 * p.ai + 0.7 * p.prov + 0.4 * p.lg + 6 * len(p.poty) + 10 * len(p.elite) + 0.8 * p.finals
        rating = round(52 + 47 * (1 - math.exp(-score / 24)))
        hon = []
        if p.elite: hon.append(' & '.join(sorted(set(p.elite))))
        if p.poty: hon.append(('Footballer' if code == 'football' else 'Hurler') + ' of the Year ' + ', '.join(sorted(p.poty)))
        if p.ai: hon.append(f'{p.ai}× All-Ireland')
        if p.allstars: hon.append(f'{p.allstars} All Star' + ('s' if p.allstars > 1 else ''))
        if p.cuch: hon.append(f'{p.cuch} Cú Chulainn')
        if p.prov: hon.append(f'{p.prov}× provincial')
        if p.lg: hon.append(f'{p.lg}× league')
        if p.finals and not p.ai: hon.append(f'{p.finals} All-Ireland final' + ('s' if p.finals > 1 else ''))
        yrs = f'{lo}–{hi}' if hi > lo else str(lo)
        if p.yr and p.yr[1] >= 2026: yrs = f'{lo}–'
        out.append([p.name, county, ' '.join(groups), ' '.join(str(d) for d in decades), rating, yrs, ' · '.join(hon), pid])
    out.sort(key=lambda r: (r[1], -r[4], r[0]))
    return out
os.makedirs(sys.argv[1], exist_ok=True)
for code in ('football', 'hurling'):
    rows = build(code)
    with open(os.path.join(sys.argv[1], f'{code}.js'), 'w') as fh:
        fh.write(f'// Generated by tools/build_data.py from English Wikipedia (read Dec 2026). Do not edit by hand.\n')
        fh.write('// [name, county, positions, decades, rating, inter-county years, honours, wikipedia title]\n')
        fh.write('export default [\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n];\n')
    from collections import Counter
    pools = Counter((r[1], d) for r in rows for d in r[3].split())
    print(code, len(rows), 'pools>=8:', sum(1 for v in pools.values() if v >= 8), 'ratings>=90:', sum(1 for r in rows if r[4] >= 90), file=sys.stderr)
