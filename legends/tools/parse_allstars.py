import re, sys, json
POS = {'GK','RCB','FB','LCB','RWB','CB','LWB','MD','RWF','CF','LWF','RCF','FF','LCF'}
def clean(s):
    s = re.sub(r'<ref[^>]*/>|<ref.*?</ref>', '', s, flags=re.S)
    s = re.sub(r'\[\[(?:File|Image):[^\]]*\]\]', '', s)
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r"'''?", '', s)
    s = re.sub(r'<sup>.*?</sup>|<[^>]+>|\{\{[^}]*\}\}', '', s)
    s = re.sub(r'^style="[^"]*"\s*\|', '', s.strip())
    return s.strip().strip('|').strip()
def parse(path, award):
    txt = open(path).read()
    out = []
    secs = re.split(r'\n===\s*(\d{4})\s*===', txt)
    for i in range(1, len(secs), 2):
        year = int(secs[i]); body = secs[i+1].split('\n==')[0]
        # stop body at next level-2 heading
        m = re.search(r'\{\|.*?\n\|\}', body, re.S)
        if not m: continue
        tbl = m.group(0)
        for row in re.split(r'\n\|-[^\n]*', tbl):
            cells = []
            for line in row.split('\n'):
                line=line.strip()
                if not line.startswith('|') or line.startswith('|}') or line.startswith('{|'): continue
                cells += [c for c in line[1:].split('||')]
            raw = cells[:]
            cells = [clean(c) for c in cells]
            if len(cells) >= 3 and cells[0] in POS:
                county = cells[2] if not cells[2].isdigit() else cells[3]
                lm = re.search(r'\[\[(?!File:|Image:)([^\]|]*)', raw[1])
                out.append(dict(year=year, pos=cells[0], name=cells[1], id=(lm.group(1).strip() if lm else cells[1]), county=county, award=award))
    return out
if __name__ == '__main__':
    f = sys.argv[1]; txt = open(f).read()
    k = txt.find('==Cú Chulainn Awards==')
    e = len(txt)
    if k > 0:
        m = re.search(r'\n==[^=]', txt[k+5:])
        e = k + 5 + m.start() if m else len(txt)
    rest = txt[:k] + txt[e:] if k > 0 else txt
    open('/tmp/a.txt','w').write(rest)
    rows = parse('/tmp/a.txt','allstar')
    if k>0:
        open('/tmp/b.txt','w').write(txt[k:e]); rows += parse('/tmp/b.txt','cuchulainn')
    json.dump(rows, open(sys.argv[2],'w'), ensure_ascii=False, indent=0)
    from collections import Counter
    c = Counter((r['award'],r['year']) for r in rows)
    print(len(rows), [ (k,v) for k,v in sorted(c.items()) if v!=15])
    print(sorted(Counter(r['county'] for r in rows).items(), key=lambda x:-x[1]))
