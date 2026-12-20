# Fetch raw wikitext for player articles in parallel (3 workers). Usage: fetch_players.py outdir < titles
import sys, os, threading, queue, time, re, urllib.request, urllib.parse, urllib.error
out = sys.argv[1]; q = queue.Queue()
for t in sorted(set(l.strip() for l in sys.stdin if l.strip())):
    if not os.path.exists(os.path.join(out, t.replace('/', '_') + '.txt')): q.put(t)
print('to fetch', q.qsize(), flush=True)
def get(t):
    u = 'https://en.wikipedia.org/w/index.php?action=raw&title=' + urllib.parse.quote(t.replace(' ', '_'))
    for a in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'gaa-research-script/1.0'}), timeout=30).read().decode()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(5 * (a + 1))
        except Exception: time.sleep(5 * (a + 1))
def work():
    while True:
        try: t = q.get_nowait()
        except queue.Empty: return
        txt = get(t)
        m = txt and re.match(r'#REDIRECT\s*\[\[([^\]#]*)', txt, re.I)
        if m: txt = get(m.group(1))
        if txt: open(os.path.join(out, t.replace('/', '_') + '.txt'), 'w').write('#TITLE ' + t + '\n' + txt)
        time.sleep(0.2)
ts = [threading.Thread(target=work) for _ in range(3)]
[x.start() for x in ts]; [x.join() for x in ts]
print('done', flush=True)
