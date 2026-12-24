"""Makes the player from MakeHuman's CC0 body: athletic build, 29 bones, and a playing kit cut from the body's own shape.
Usage: python3 body.py <makehuman data folder> <out.json>. Then mesh.mjs thins it out and packs it."""
import json, sys
from collections import defaultdict
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
SCALE = 0.1058  # MakeHuman works in tenths of a metre; this makes him 1.83 m

BONES = ['hips', 'spine', 'chest', 'neck', 'head'] + [n + s for s in 'LR' for n in ('clav', 'arm', 'fore', 'twist', 'hand', 'fing', 'tips', 'thumb', 'thigh', 'shin', 'foot', 'toe')]
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in 'LR':
    PARENT.update({'clav' + s: 'chest', 'arm' + s: 'clav' + s, 'fore' + s: 'arm' + s, 'twist' + s: 'fore' + s, 'hand' + s: 'fore' + s, 'fing' + s: 'hand' + s, 'tips' + s: 'fing' + s,
                   'thumb' + s: 'hand' + s, 'thigh' + s: 'hips', 'shin' + s: 'thigh' + s, 'foot' + s: 'shin' + s, 'toe' + s: 'foot' + s})


def to_bone(n):
    """Which of our bones each of MakeHuman's 163 belongs to."""
    b, side = (n[:-2], n[-1]) if n[-2:] in ('.L', '.R') else (n, '')
    if b in ('root', 'spine05', 'pelvis'): return 'hips'
    if b in ('spine04', 'spine03'): return 'spine'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    if b in ('neck01', 'neck02'): return 'neck'
    for k, v in (('clavicle', 'clav'), ('shoulder01', 'clav'), ('upperarm', 'arm'), ('lowerarm01', 'fore'), ('lowerarm02', 'twist'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shin')):
        if b.startswith(k): return v + side
    if b == 'finger1-1': return 'hand' + side
    if b.startswith('finger1'): return 'thumb' + side
    if b.startswith('finger'): return ('fing' if b.endswith('-1') else 'tips') + side
    if b == 'foot': return 'foot' + side
    if b.startswith('toe'): return 'toe' + side
    return 'head'


V, F, g = [], defaultdict(list), None
for l in open(SRC + '/3dobjs/base.obj'):
    if l[:2] == 'v ': V.append([float(x) for x in l.split()[1:4]])
    elif l[:2] == 'g ': g = l.split()[1]
    elif l[:2] == 'f ': F[g].append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(V)


def target(name, w, to):
    for l in open(f'{SRC}/targets/macrodetails/{name}.target'):
        if l[0] != '#' and l.strip():
            a = l.split(); to[int(a[0])] += w * np.array([float(x) for x in a[1:]])


target('universal-male-young-maxmuscle-averageweight', 0.8, V)
target('universal-male-young-averagemuscle-averageweight', 0.2, V)
target('proportions/male-young-maxmuscle-averageweight-idealproportions', 0.5, V)
for e in ('caucasian', 'african', 'asian'): target(e + '-male-young', 1 / 3, V)
BULK = np.zeros_like(V)  # what turns a back into a forward
target('universal-male-young-maxmuscle-maxweight', 0.62, BULK); target('universal-male-young-maxmuscle-averageweight', -0.62, BULK)

rig = json.load(open(SRC + '/rigs/default.mhskel'))
joint = {k: V[np.array(v)].mean(0) for k, v in rig['joints'].items()}
head = lambda b: joint[rig['bones'][b]['head']]; tail = lambda b: joint[rig['bones'][b]['tail']]
J = {'hips': (head('upperleg01.L') + head('upperleg01.R')) / 2, 'spine': head('spine04'), 'chest': head('spine02'), 'neck': head('neck01'), 'head': head('head')}
for s in 'LR':
    J.update({'clav' + s: head('clavicle.' + s), 'arm' + s: head('upperarm01.' + s), 'fore' + s: head('lowerarm01.' + s), 'twist' + s: head('lowerarm02.' + s), 'hand' + s: head('wrist.' + s), 'fing' + s: head('finger3-1.' + s),
              'tips' + s: head('finger3-2.' + s), 'thumb' + s: head('finger1-2.' + s), 'thigh' + s: head('upperleg01.' + s), 'shin' + s: head('lowerleg01.' + s), 'foot' + s: head('foot.' + s), 'toe' + s: head('toe2-1.' + s)})
TIP = {'head': J['head'] + [0, 1.9, 0], **{k + s: tail(b + '.' + s) for s in 'LR' for k, b in (('tips', 'finger3-3'), ('thumb', 'finger1-3'), ('toe', 'toe2-3'))}}

W = np.zeros((len(V), len(BONES))); IX = {b: i for i, b in enumerate(BONES)}
for b, ws in json.load(open(SRC + '/rigs/default_weights.mhw'))['weights'].items():
    for i, w in ws: W[i, IX[to_bone(b)]] += w

ground = V[np.unique(F['body'])][:, 1].min(); V[:, 1] -= ground; V *= SCALE; BULK *= SCALE
fix = lambda d: {k: ((v - [0, ground, 0]) * SCALE) for k, v in d.items()}
J, TIP = fix(J), fix(TIP)

# ---------- parts ----------
faces = np.array(F['body']); parts = []
near = lambda *b: W[:, [IX[x] for x in b]].sum(1)


def tidy(fs):
    """Only the points these faces use, as triangles."""
    used, inv = np.unique(fs, return_inverse=True); inv = inv.reshape(fs.shape)
    tri = np.concatenate([inv[:, [0, 1, 2]], inv[:, [0, 2, 3]]]) if fs.shape[1] == 4 else inv
    return used, tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]


def normals(p, t):
    n = np.zeros_like(p); c = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def border(t):
    e = defaultdict(int)
    for a, b, c in t:
        for i, j in ((a, b), (b, c), (c, a)): e[(i, j)] += 1
    return [(i, j) for i, j in e if (j, i) not in e]


def smooth(x, t, rounds, amount=0.5, hold=None):
    e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); n = len(x); deg = np.bincount(e.ravel(), minlength=n)[:, None]
    for _ in range(rounds):
        s = np.zeros_like(x); np.add.at(s, e[:, 0], x[e[:, 1]]); np.add.at(s, e[:, 1], x[e[:, 0]]); y = x + amount * (s / deg - x); x = y if hold is None else np.where(hold[:, None], x, y)
    return x


def even(x, edges, rounds):
    """Straighten a hem: smooth it along its own loop."""
    nb = defaultdict(list)
    for a, b in edges: nb[a].append(b); nb[b].append(a)
    k = [i for i in nb if len(nb[i]) == 2]
    for _ in range(rounds):
        y = x.copy()
        for i in k: y[i] = (x[i] * 2 + x[nb[i][0]] + x[nb[i][1]]) / 4
        x = y
    return x


def add(kind, p, t, w, bulk, lod=1.0, fade=None): parts.append(dict(kind=kind, p=p, t=t, w=w, b=bulk, lod=lod, d=np.ones(len(p)) if fade is None else fade))


def cut(f, *attrs):
    """Trim the body to where f is above zero, splitting triangles so the edge is clean. Returns the triangles and the attributes."""
    tri = np.concatenate([faces[:, [0, 1, 2]], faces[:, [0, 2, 3]]]); v = f[tri] > 0; out = [tri[v.all(1)]]; made, rows = {}, []
    def between(a, b):
        k = (min(a, b), max(a, b))
        if k not in made: made[k] = len(f) + len(rows); u = f[k[0]] / (f[k[0]] - f[k[1]]); rows.append((k[0], k[1], u))
        return made[k]
    extra = []
    for t, k in zip(tri[v.any(1) & ~v.all(1)], v[v.any(1) & ~v.all(1)]):
        i = int(np.argmax(k)) if k.sum() == 1 else int(np.argmin(k)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; p, q = between(a, b), between(a, c)
        extra += [[a, p, q]] if k.sum() == 1 else [[p, b, c], [p, c, q]]
    t = np.concatenate(out + ([np.array(extra)] if extra else [])); r = np.array([[i, j] for i, j, _ in rows], int).reshape(-1, 2); u = np.array([q for *_, q in rows])
    full = [np.concatenate([x, x[r[:, 0]] + ((x[r[:, 1]] - x[r[:, 0]]).T * u).T]) for x in attrs]; used, inv = np.unique(t, return_inverse=True)
    return (inv.reshape(-1, 3), *[x[used] for x in full])


def cloth(kind, f, gap, rounds, loose=None, hem=0.0, lod=1.0):
    """A piece of kit: a patch of the body, smoothed so it hangs rather than clings, kept outside the skin, with a turned-in hem."""
    t, p0, w, b, al = cut(f, V, W, BULK, along); edge = border(t); p = even(p0, edge, 45); lim = np.zeros(len(p), bool); lim[[i for e in edge for i in e]] = True
    p = smooth(p, t, rounds, hold=lim); n = smooth(normals(p, t), t, 6); n /= np.linalg.norm(n, axis=1, keepdims=True); out = ((p - p0) * n).sum(1); p = p + n * np.maximum(0, gap - out)[:, None]
    if loose is not None: p = p + n * loose(p, al)[:, None]
    p = smooth(p, t, 3); w = smooth(w, t, 8); b = smooth(b, t, 8); k = len(p); rim = sorted({i for e in edge for i in e}); inner = {v: k + j for j, v in enumerate(rim)}; tuck = p[rim] - n[rim] * 0.011
    up = np.sign(p[:, 1].mean() - p[rim][:, 1])[:, None] * np.array([[0, 1, 0]]) * hem
    add(kind, np.concatenate([p, tuck + up]), np.concatenate([t, np.array([[j, i, inner[i]] for i, j in edge] + [[j, inner[i], inner[j]] for i, j in edge])]), np.concatenate([w, w[rim]]), np.concatenate([b, b[rim]]), lod)


x, y, z = V.T; armL = near('armL', 'foreL', 'twistL', 'handL', 'fingL', 'tipsL', 'thumbL'); armR = near('armR', 'foreR', 'twistR', 'handR', 'fingR', 'tipsR', 'thumbR')
legs = near('thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'); feet = near('footL', 'footR', 'toeL', 'toeR')
along = np.zeros(len(V))  # how far down his arm (0 shoulder, 1 elbow, 2 wrist)
for s, m in (('L', armL), ('R', armR)):
    sel = m > 0.4; d = J['fore' + s] - J['arm' + s]; along = np.where(sel, ((V - J['arm' + s]) @ d) / (d @ d), along)
hip, knee, ankle, neck = J['thighL'][1], J['shinL'][1], J['footL'][1], J['neck'][1]; arm = along != 0
collar = neck - 0.012 + 0.32 * np.clip(-(z - J['neck'][2]), 0, 0.12) - 0.55 * np.clip(z - J['neck'][2] - 0.01, 0, 0.12)
shirt = np.minimum.reduce([y - (hip - 0.045), collar - y, (0.66 - along) * 0.28]); pants = np.where(arm, -0.1, np.minimum(hip + 0.045 - y, y - (hip - 0.235)))
sock = np.where(arm, -0.1, np.minimum(knee - 0.085 - y, y - (ankle - 0.03)))
hidden = np.maximum.reduce([np.minimum.reduce([y - (hip + 0.02), collar - 0.016 - y, (0.6 - along) * 0.28]), np.where(arm, -0.1, np.minimum(hip + 0.05 - y, y - (hip - 0.14))), np.where(arm, -0.1, knee - 0.115 - y)])
t, p, w, b = cut(-hidden, V, W, BULK); add('skin', p, t, w, b)
flare = lambda p, u: 0.004 + 0.022 * np.clip((hip + 0.02 - p[:, 1]) / 0.24, 0, 1)
hang = lambda p, u: 0.021 * np.clip((hip + 0.2 - p[:, 1]) / 0.2, 0, 1) + 0.010 * np.clip((u - 0.1) / 0.5, 0, 1) + 0.003
cloth('shirt', shirt, 0.0075, 18, hang, 0.012); cloth('shorts', pants, 0.008, 16, flare, 0.012); cloth('sock', sock, 0.004, 3, lambda p, u: 0.004 * np.clip((p[:, 1] - knee + 0.16) / 0.05, 0, 1), 0.0, 0.7)

# boots: rings from heel to toe around the shape of the foot, flat underneath, with a raised heel tab
bare = V[np.unique(faces)]; bw = W[np.unique(faces)]
for s, side in ((1, 'L'), (-1, 'R')):
    o = J['foot' + side]; ft = bare[(bare[:, 0] * s > 0) & (bare[:, 1] < ankle + 0.03) & (np.abs(bare[:, 1]) < 0.12)]; z0, z1 = ft[:, 2].min() - 0.006, ft[:, 2].max() + 0.004; rings, rw, SEG = [], [], 16
    for u in np.concatenate([[0], np.linspace(0.035, 0.94, 13), [0.985, 1.0]]):
        zz = z0 + (z1 - z0) * u; near_ = ft[(np.abs(ft[:, 2] - zz) < 0.02) & (ft[:, 1] < 0.075)]; mid_x = (near_[:, 0].min() + near_[:, 0].max()) / 2; half = (near_[:, 0].max() - near_[:, 0].min()) / 2 + 0.003
        hi = np.interp(u, [0, 0.05, 0.16, 0.3, 0.42, 0.55, 0.75, 0.92, 1], [0.05, 0.1, 0.112, 0.112, 0.098, 0.078, 0.058, 0.044, 0.026]); end = 1 - 0.55 * max(0, (u - 0.9) / 0.1) ** 2 - 0.45 * max(0, (0.06 - u) / 0.06) ** 2; half *= end
        if u < 0.45: half = min(half, 0.043)
        for k in range(SEG):
            a = 2 * np.pi * k / SEG; c, q = np.cos(a), np.sin(a); xx = np.sign(c) * abs(c) ** 0.8 * half * (1 - 0.28 * max(0, q) ** 2 * (1 if u < 0.5 else 0.4)); yy = 0.004 + (hi - 0.004) * (0.5 + 0.5 * np.sign(q) * abs(q) ** 0.75) + 0.014 * max(0, (u - 0.8) / 0.2) ** 2 * (1 - max(0, q)); rings.append([mid_x + xx, yy, zz])
            m = np.zeros(len(BONES)); e = np.clip((zz - J['toe' + side][2] + 0.02) / 0.04, 0, 1); lift = 0.5 * np.clip((yy - 0.085) / 0.03, 0, 1) * (u < 0.45); m[IX['toe' + side]] = e; m[IX['foot' + side]] = (1 - e) * (1 - lift); m[IX['shin' + side]] = (1 - e) * lift; rw.append(m)
    m = len(rings) // SEG; t = []
    for r in range(m - 1):
        for k in range(SEG): i, j = r * SEG + k, r * SEG + (k + 1) % SEG; t += [[i, j, i + SEG], [j, j + SEG, i + SEG]]
    for r, flip in ((0, 1), (m - 1, 0)):
        for k in range(1, SEG - 1): q = [r * SEG, r * SEG + k, r * SEG + k + 1]; t.append(q[::-1] if flip else q)
    add('boot', np.array(rings), np.array(t)[:, ::1], np.array(rw), np.zeros((len(rings), 3)), 0.8)

# short hair: the scalp, lifted a little on top and faded at the sides
top = bare[:, 1].max(); cz = J['head'][2]; front, side_, back = top - 0.058 - 0.55 * np.clip(np.abs(x) - 0.036, 0, 0.1) ** 1.0, top - 0.105, top - 0.172; a = np.clip((z - cz - 0.035) / 0.03, 0, 1); c = np.clip((cz - 0.012 - z) / 0.03, 0, 1); line = side_ * (1 - a) * (1 - c) + front * a + back * c
t, p, w, b = cut(np.where(near('head') > 0.4, y - line, -0.1), V, W, BULK); e = border(t); p = even(p, e, 14); n = normals(p, t); d = np.ones(len(p)); d[[i for q in e for i in q]] = 0.0; d = smooth(d[:, None], t, 4)[:, 0]
p = smooth(p, t, 2) + n * (0.0008 + 0.004 * d + 0.008 * d * np.clip((p[:, 1] - (top - 0.09)) / 0.06, 0, 1))[:, None]; add('hair', p, t, w, b, 0.7, np.clip(d * 1.25, 0, 1))
for g in ('helper-l-eye', 'helper-r-eye'):
    used, t = tidy(np.array(F[g])); w = np.zeros((len(used), len(BONES))); w[:, IX['head']] = 1; add('eye', V[used], t, w, BULK[used] * 0, 0.35)

json.dump(dict(bones=BONES, parent=[-1 if PARENT[b] is None else IX[PARENT[b]] for b in BONES], joints=[J[b].round(5).tolist() for b in BONES], tips={k: v.round(5).tolist() for k, v in TIP.items()}, eyes=[V[np.unique(np.array(F[g]))].mean(0).round(4).tolist() for g in ('helper-l-eye', 'helper-r-eye')],
               parts=[dict(kind=q['kind'], lod=q['lod'], p=q['p'].round(5).ravel().tolist(), t=q['t'].ravel().tolist(), n=normals(q['p'], q['t']).round(4).ravel().tolist(), w=q['w'].round(4).ravel().tolist(), b=q['b'].round(5).ravel().tolist(), d=q['d'].round(3).tolist()) for q in parts]), open(OUT, 'w'))
print({b: J[b].round(3).tolist() for b in BONES if b[-1] != 'R'}); print([(q['kind'], len(q['p']), len(q['t'])) for q in parts], 'top', top)
