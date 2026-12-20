# Fetch raw wikitext via action=raw, following #REDIRECT. Usage: fetch_raw.py outdir < titles
import urllib.request, urllib.parse, urllib.error, sys, os, time, re
out = sys.argv[1]
def get(t):
    u = 'https://en.wikipedia.org/w/index.php?action=raw&title=' + urllib.parse.quote(t.replace(' ', '_'))
    for a in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'gaa-research-script/1.0'})).read().decode()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(5 * (a + 1))
for t in (l.strip() for l in sys.stdin):
    if not t: continue
    fn = os.path.join(out, t.replace('/', '_') + '.txt')
    if os.path.exists(fn): continue
    txt = get(t)
    m = txt and re.match(r'#REDIRECT\s*\[\[([^\]#]*)', txt, re.I)
    if m: txt = get(m.group(1)); 
    if txt: open(fn, 'w').write('#TITLE ' + t + '\n' + txt)
    time.sleep(0.3)
