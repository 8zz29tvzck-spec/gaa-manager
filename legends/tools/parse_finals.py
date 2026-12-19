# Parse All-Ireland final line-ups (starters 1-15) from Wikipedia wikitext.
import re, sys, json, glob, os
def clean(s):
    s = re.sub(r'<ref[^>]*/>|<ref.*?(</ref>|$)', '', s, flags=re.S)
    s = re.sub(r'\{\{(?:GG|GAA)\|([^|}]*)[^}]*\}\}', r'\1', s)
    s = re.sub(r'\[\[(?:File|Image):[^\]]*\]\]', '', s)
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'\{\{[^}]*\}\}', '', s)
    s = re.sub(r"'''?|<[^>]+>", '', s)
    return s.strip()
def name_from(rest):
    rest = re.sub(r'\(\s*\[\[[^\]]*\|c\]\]\s*\)|\(c\)|\(capt\.?\)|\(captain\)', '', rest, flags=re.I)
    m = re.search(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', rest)
    if m and not m.group(0).startswith(('[[File', '[[Image')):
        n = m.group(1)
        t = re.match(r'\[\[([^\]|]*)', m.group(0)).group(1).strip()
        return re.sub(r'\s+', ' ', n).strip(' ,.-–|'), t
    else:
        n = clean(rest.split('||')[0]).split('(')[0]
    n = re.sub(r'\s+', ' ', n).strip(' ,.-–|')
    return n, n
NUMLINE = re.compile(r"^[*:#|!\s]*(?:[A-Z]{1,3}\s*\|\|?\s*)?'*(\d{1,2})'*\.?\s*(?:\|\|)?\s*(.*)$")
def parse_file(path):
    txt = open(path).read()
    year = int(os.path.basename(path)[:4])
    t = re.findall(r'^\|\s*team([12])\s*=\s*(.+)$', txt, re.M)
    teams = []
    for _, v in t:
        c = clean(v).split('(')[0].strip()
        if c and c not in teams: teams.append(c)
    teams = teams[:2]
    if len(teams) < 2: return year, teams, []
    cur = None; groups = []; g = None; expect = 1
    for line in txt.split('\n'):
        low = clean(line)
        for tm in teams:
            if (line.startswith('=') or re.match(r'^\s*\|?\s*title\s*=', line) or line.startswith('!') or line.startswith(';')) and tm.lower() in low.lower():
                cur = tm
        m = NUMLINE.match(line)
        if not m: continue
        n = int(m.group(1)); rest = m.group(2)
        if not (1 <= n <= 15) or not rest.strip(): continue
        nm, pid = name_from(rest)
        if not nm or len(nm) < 3 or nm[0].isdigit(): continue
        if n == 1:
            g = {'team': cur, 'players': {}}; groups.append(g)
        if g is not None and n == len(g['players']) + 1:
            g['players'][n] = (nm, pid)
    good = [x for x in groups if len(x['players']) == 15]
    used = set()
    for i, x in enumerate(good[:2]):
        if x['team'] in used or x['team'] is None:
            rem = [tm for tm in teams if tm not in used]
            x['team'] = rem[0] if rem else None
        used.add(x['team'])
    return year, teams, good[:2]
if __name__ == '__main__':
    code = sys.argv[1]; out = []
    miss = []
    for f in sorted(glob.glob(f'/tmp/wk/finals/*Senior {code} Championship final.txt')):
        y, teams, gs = parse_file(f)
        if len(gs) < 2: miss.append((y, len(gs)))
        for x in gs:
            for n, (nm, pid) in x['players'].items():
                out.append(dict(year=y, num=n, name=nm, id=pid, county=x['team'], opp=[t for t in teams if t != x['team']][0] if len(teams) == 2 else None))
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    print(code, len(out), 'incomplete:', miss)
