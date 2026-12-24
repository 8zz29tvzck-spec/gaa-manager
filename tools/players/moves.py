"""Turns CMU motion capture into the game's moves: fits each recording to our skeleton, cuts it, loops the strides and packs it.
Usage: python3 moves.py <bvh folder> <body.json> <out.bin>"""
import json, struct, sys
import numpy as np
import bvh

SRC, BODY, OUT = sys.argv[1:4]
D = json.load(open(BODY)); BONES, PAR = D['bones'], D['parent']; X0 = np.array(D['joints']); IX = {b: i for i, b in enumerate(BONES)}
USED = [b for b in BONES if b[:-1] not in ('twist', 'fing', 'tips', 'thumb')]
FROM = {'hips': 'Hips', 'spine': 'LowerBack', 'chest': 'Spine1', 'neck': 'Neck', 'head': 'Head'}
for s, n in (('L', 'Left'), ('R', 'Right')):
    FROM.update({'clav' + s: n + 'Shoulder', 'arm' + s: n + 'Arm', 'fore' + s: n + 'ForeArm', 'hand' + s: n + 'Hand', 'thigh' + s: n + 'UpLeg', 'shin' + s: n + 'Leg', 'foot' + s: n + 'Foot', 'toe' + s: n + 'ToeBase'})
NEXT = {k + s: (v + s, n) for s, side in (('L', 'Left'), ('R', 'Right')) for k, v, n in (('arm', 'fore', side + 'ForeArm'), ('fore', 'hand', side + 'Hand'), ('thigh', 'shin', side + 'Leg'), ('shin', 'foot', side + 'Foot'), ('foot', 'toe', side + 'ToeBase'))}


def turn(a, b):
    """The smallest rotation that takes direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


def quat(m):
    q = np.stack([np.sqrt(np.maximum(0, 1 + s[0] * m[:, 0, 0] + s[1] * m[:, 1, 1] + s[2] * m[:, 2, 2])) / 2 for s in ((1, -1, -1), (-1, 1, -1), (-1, -1, 1), (1, 1, 1))], -1); k = q.argmax(1); r = np.zeros_like(q); n = np.arange(len(m)); a = 1 / (4 * q[n, k])
    M = lambda i, j: m[:, i, j]
    T = [[1 / a / 4, 0, 0, 0]]
    c = {0: (None, M(1, 0) + M(0, 1), M(0, 2) + M(2, 0), M(2, 1) - M(1, 2)), 1: (M(1, 0) + M(0, 1), None, M(2, 1) + M(1, 2), M(0, 2) - M(2, 0)), 2: (M(0, 2) + M(2, 0), M(2, 1) + M(1, 2), None, M(1, 0) - M(0, 1)), 3: (M(2, 1) - M(1, 2), M(0, 2) - M(2, 0), M(1, 0) - M(0, 1), None)}
    for big, row in c.items():
        w = k == big
        for j in range(4): r[w, j] = q[w, big] if row[j] is None else row[j][w] * a[w]
    return r


def mats(q): return bvh.quat_to_mat(q / np.linalg.norm(q, axis=-1, keepdims=True))
def yaw(a): return bvh.axis(np.atleast_1d(np.asarray(a, float)), 'Y')
SOLE = {s: [np.array([X0[IX['foot' + s]][0], 0, X0[IX['foot' + s]][2] - 0.05]) - X0[IX['foot' + s]], np.array([X0[IX['toe' + s]][0], 0.004, X0[IX['toe' + s]][2] + 0.0]) - X0[IX['foot' + s]]] for s in 'LR'}


def fit(name):
    c = bvh.load(f'{SRC}/{name}.bvh'); W = {}
    for b in USED:
        A = np.eye(3)
        if b in NEXT: mine, its = NEXT[b]; A = turn(X0[IX[mine]] - X0[IX[b]], c['rest'][its])
        if b[:-1] == 'hand': A = turn(X0[IX['hand' + b[-1]]] - X0[IX['fore' + b[-1]]], c['rest'][FROM[b]])
        if b[:-1] == 'toe': A = turn(X0[IX[b]] - X0[IX['foot' + b[-1]]], c['rest'][FROM[b]])
        W[b] = c['R'][FROM[b]] @ A
    its = np.linalg.norm(c['rest']['LeftLeg']) + np.linalg.norm(c['rest']['LeftFoot']); ours = np.linalg.norm(X0[IX['shinL']] - X0[IX['thighL']]) + np.linalg.norm(X0[IX['footL']] - X0[IX['shinL']]); k = ours / its
    return W, (c['X']['LeftUpLeg'] + c['X']['RightUpLeg']) / 2 * k, k


def lowest(W, P):
    """Height of the heel and ball of each foot, and where each ankle is."""
    out = {}
    for s in 'LR':
        a = P + sum(np.einsum('nij,j->ni', W[p], X0[IX[q]] - X0[IX[p]]) for p, q in (('hips', 'thigh' + s), ('thigh' + s, 'shin' + s), ('shin' + s, 'foot' + s))); out[s] = (a, *[a + np.einsum('nij,j->ni', W['foot' + s], v) for v in SOLE[s]])
    return out


def level(W, P, on=None):
    """Different actors stand differently in their suits: turn each foot so it lies flat when it is on the ground, then set the floor."""
    f = lowest(W, P); pick = np.zeros(len(P), bool); pick[slice(*(on or (0, len(P))))] = True
    for s in 'LR':
        _, h, t = f[s]; low = np.minimum(h[:, 1], t[:, 1]); flat = (low < np.percentile(low[pick], 5) + 0.02) & pick & (np.abs(h[:, 1] - t[:, 1]) < 0.07)
        if flat.sum() > 2:
            d = (t - h)[flat].mean(0); a = np.arctan2(d[1], np.hypot(d[0], d[2])); local = np.einsum('nji,nj->ni', W['foot' + s][flat], np.cross(np.tile([0, 1, 0], (flat.sum(), 1)), (t - h)[flat])).mean(0); local /= np.linalg.norm(local); K = np.array([[0, -local[2], local[1]], [local[2], 0, -local[0]], [-local[1], local[0], 0]]); fix = np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
            for b in ('foot' + s, 'toe' + s): W[b] = W[b] @ fix
    f = lowest(W, P); low = np.min([np.minimum(f[s][1][:, 1], f[s][2][:, 1]) for s in 'LR'], 0); return W, P - [0, np.percentile(low[pick], 4), 0]


def rel(W):
    """World rotations to rotations from the parent."""
    return np.stack([quat(W[b] if PAR[IX[b]] < 0 else np.swapaxes(W[BONES[PAR[IX[b]]]], 1, 2) @ W[b]) for b in USED], 1)


def same(q):
    for j in range(q.shape[1]):
        for i in range(1, len(q)):
            if q[i, j] @ q[i - 1, j] < 0: q[i, j] *= -1
    return q


def resample(a, at):
    i = np.clip(np.floor(at).astype(int), 0, len(a) - 2); u = (at - i).reshape(-1, *[1] * (a.ndim - 1)); r = a[i] * (1 - u) + a[i + 1] * u
    return r / np.linalg.norm(r, axis=-1, keepdims=True) if a.shape[-1] == 4 else r


def facing(W, i): f = W['hips'][i] @ np.array([0, 0, 1.]); return np.arctan2(f[0], f[2])


moves = []


def loop(key, name, a, b, frames, back=False, still=False, least=14, on=None):
    """A stride (or a breath) that repeats: starts as the left foot lands, walks on the spot, joins up with itself."""
    W, P, k = fit(name); W, P = level(W, P, on); q = same(rel(W)); best = None; V = np.gradient(P, axis=0) * 30
    if still: s, e = a, b
    else:
        for s in range(a, b):
            for L in range(least, 60):
                if s + L >= len(q) - 1 or s + L > b + 60: break
                d = (1 - np.abs((q[s] * q[s + L]).sum(1))).sum() + (1 - np.abs((q[s + 1] * q[s + L + 1]).sum(1))).sum() + abs(P[s, 1] - P[s + L, 1]) * 4
                # a whole stride brings the same foot forward; half a stride would not match
                if best is None or d < best[0]: best = (d, s, s + L)
        _, s, e = best
    go = P[e] - P[s]; h = np.arctan2(go[0], go[2]) if not still else facing(W, s); h += np.pi if back else 0; n = e - s; T = n / 30; sp = np.hypot(go[0], go[2]) / T
    f = lowest(W, P); t = np.arange(n + 1); Q = q[s:e + 1].copy(); R = P[s:e + 1] - P[s] - np.outer(t / n, go * [1, 0, 1]) + [0, P[s][1], 0]
    R[:, 0] -= R[:-1, 0].mean(); R[:, 2] -= R[:-1, 2].mean(); u = (t / n)[:, None]; Q[-1] *= np.sign((Q[-1] * Q[0]).sum(-1, keepdims=True)); 
    fade = lambda x: x + (x[0] - x[-1]) * (u if x.ndim == 2 else u[..., None]) * 1.0; Q = fade(Q); R = fade(R); Q /= np.linalg.norm(Q, axis=-1, keepdims=True)
    if not still:  # start as the left foot lands: the lowest frame just after it was furthest in front
        fwd = np.array([np.sin(h), 0, np.cos(h)]) * (-1 if back else 1); rl = ((f['L'][0] - P) @ fwd)[s:e]; k0 = int(rl.argmax()); at = (np.linspace(0, n, frames, endpoint=False) + k0) % n
    else: at = np.linspace(0, n, frames, endpoint=False)
    Q, R = resample(Q, at), resample(R, at); turn_root(Q, R, -h)
    moves.append(dict(key=key, loop=1, time=T, speed=0 if still else sp, q=Q, p=R)); print(f'{key:8} {name} {s}-{e} {T:.2f}s {sp:.2f} m/s  hips {R[:, 1].min():.2f}-{R[:, 1].max():.2f}')


def turn_root(Q, R, h):
    m = yaw(h)[0]; Q[:, 0] = same(quat(m @ mats(Q[:, 0]))[:, None])[:, 0]; R[:] = R @ m.T


def once(key, name, a, b, face, frames=None, origin=0, turned=0.0, on=None):
    """A single action, facing forward at frame `face`, with the man standing at the origin at frame `origin`."""
    W, P, k = fit(name); W, P = level(W, P, on)
    q = same(rel(W)); h = facing(W, face) if not callable(face) else face(W, P); n = b - a; frames = frames or n + 1; at = np.linspace(a, b, frames); Q, R = resample(q, at), resample(P, at) - P[origin or a] * [1, 0, 1]; turn_root(Q, R, -h + turned)
    moves.append(dict(key=key, loop=0, time=n / 30, speed=0, q=Q, p=R)); print(f'{key:8} {name} {a}-{b} {n / 30:.2f}s hips {R[0].round(2)} -> {R[-1].round(2)}')


def head_first(i): return lambda W, P: np.arctan2(*(W['hips'][i] @ np.array([0, 1., 0]))[[0, 2]])
def along(i, j): return lambda W, P: np.arctan2(*(P[j] - P[i])[[0, 2]])


loop('stand', '82_08', 60, 210, 24, still=True); loop('ready', '140_01', 172, 207, 16, still=True)
loop('walk', '02_01', 10, 40, 32); loop('jog', '16_35', 0, 12, 24); loop('run', '102_10', 0, 4, 24); loop('sprint', '141_01', 0, 3, 24); loop('carry', '78_06', 0, 8, 24)
loop('back', '143_39', 50, 75, 32, back=True, least=24); loop('push', '82_06', 85, 130, 32, least=30)
once('kick', '11_01', 84, 138, along(80, 100), origin=101); once('jump', '02_04', 10, 66, 10, origin=10); once('dive', '90_16', 91, 136, head_first(125), origin=91, on=(0, 80))
once('up1', '139_16', 24, 116, 116, origin=116, on=(100, 160)); once('up2', '140_02', 36, 160, 160, origin=160, on=(150, 235)); once('up3', '140_08', 30, 165, 165, origin=165, on=(160, 225)); once('up4', '140_04', 50, 205, 205, origin=205, on=(195, 270))
once('stop', '127_05', 4, 52, along(2, 20), origin=30); once('leap', '49_04', 30, 60, along(30, 60), origin=30)

blob, index = [], []; o = 0
for m in moves:
    q = m['q'] * np.where(m['q'][..., 3:] < 0, -1, 1); a = np.round(q[..., :3] * 32767).astype('<i2').reshape(len(q), -1); b = np.round(m['p'] * 8000).clip(-32767, 32767).astype('<i2'); r = np.concatenate([b, a], 1); index.append(dict(key=m['key'], loop=m['loop'], time=round(m['time'], 3), speed=round(float(m['speed']), 3), n=len(q), at=o)); o += r.size; blob.append(r.tobytes())
h = json.dumps(dict(bones=USED, moves=index), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(OUT, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(blob)); print(len(open(OUT, 'rb').read()) // 1024, 'KB', o)
