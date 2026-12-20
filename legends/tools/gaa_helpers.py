import re
from collections import defaultdict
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

