"""Reads the CMU motion-capture files (BVH) and gives each joint's rotation and position in metres, y up."""
import numpy as np

UNIT = 0.056444  # CMU's length unit in metres


def quat_to_mat(q):
    x, y, z, w = np.moveaxis(q, -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def axis(a, k):
    c, s, o, i = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
    m = {'X': [[i, o, o], [o, c, -s], [o, s, c]], 'Y': [[c, o, s], [o, i, o], [-s, o, c]], 'Z': [[c, -s, o], [s, c, o], [o, o, i]]}[k]
    return np.stack([np.stack(r, -1) for r in m], -2)


def load(path):
    names, parents, offsets, channels, ends = [], [], [], [], {}
    stack, end, it = [], False, open(path)
    for line in it:
        w = line.split()
        if not w:
            continue
        if w[0] in ('ROOT', 'JOINT'):
            names.append(w[1]); parents.append(stack[-1] if stack else -1); cur = len(names) - 1; offsets.append(None); channels.append(None)
        elif w[0] == 'End':
            end = True
        elif w[0] == '{':
            stack.append(-9 if end else len(names) - 1)
        elif w[0] == '}':
            if stack.pop() == -9:
                end = False
        elif w[0] == 'OFFSET':
            v = np.array([float(x) for x in w[1:4]])
            if end: ends[names[stack[-2]]] = v
            else: offsets[len(names) - 1] = v
        elif w[0] == 'CHANNELS':
            channels[len(names) - 1] = w[2:]
        elif w[0] == 'MOTION':
            break
    n = int(next(it).split()[1]); next(it)
    data = np.array([[float(x) for x in l.split()] for l in it if l.strip()])[1:]  # the first frame is a rest pose
    data = data[::4]  # 120 a second down to 30
    R, X, c = {}, {}, 0
    for i, nm in enumerate(names):
        off, ch = np.tile(offsets[i], (len(data), 1)), channels[i]
        m = np.tile(np.eye(3), (len(data), 1, 1))
        for k in ch:
            if k.endswith('position'): off[:, 'XYZ'.index(k[0])] += data[:, c]
            else: m = m @ axis(np.radians(data[:, c]), k[0])
            c += 1
        if parents[i] < 0: R[nm], X[nm] = m, off * UNIT
        else:
            p = names[parents[i]]; R[nm] = R[p] @ m; X[nm] = X[p] + np.einsum('nij,nj->ni', R[p], off * UNIT)
    rest = {nm: offsets[i] * UNIT for i, nm in enumerate(names)}
    return dict(names=names, parents=parents, rest=rest, ends={k: v * UNIT for k, v in ends.items()}, R=R, X=X, n=len(data))
