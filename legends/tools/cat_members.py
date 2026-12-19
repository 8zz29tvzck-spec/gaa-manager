# List article titles in Wikipedia categories. Usage: cat_members.py "Category:X" ... > titles
import urllib.request, urllib.parse, json, sys, time
def members(cat):
    cont = {}; out = []
    while True:
        p = dict(action='query', format='json', list='categorymembers', cmtitle=cat, cmlimit='500', cmnamespace='0', **cont)
        u = 'https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode(p)
        r = None
        for a in range(8):
            try:
                r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'gaa-research-script/1.0'}))); break
            except Exception: time.sleep(15 * (a + 1))
        if r is None: raise SystemExit('rate limited on '+cat)
        out += [m['title'] for m in r['query']['categorymembers']]
        if 'continue' not in r: return out
        cont = {'cmcontinue': r['continue']['cmcontinue']}; time.sleep(1)
done = set(l.split('\t')[0] for l in open('/tmp/wk/cats.tsv')) if __import__('os').path.exists('/tmp/wk/cats.tsv') else set()
for c in sys.argv[1:]:
    if c in done: continue
    ms = members(c); print(f'{c}\t{len(ms)}', file=sys.stderr)
    for m in ms: print(f'{c}\t{m}', flush=True)
    time.sleep(1)
