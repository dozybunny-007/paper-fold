"""Offline OrigamiSimulator crease-pattern importer. Run with Python 3 + NumPy."""

import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "shared"
SOURCE = ROOT / "origami_simulator"
NUMBER = r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[Ee][-+]?\d+)?"
COLORS = dict(
    zip("black red blue yellow #000000 #ff0000 #0000ff #ffff00".split(), "BMVFBMVF")
)


def segments(tag, a):
    if tag == "line":
        yield [float(a[k]) for k in ("x1", "y1")], [float(a[k]) for k in ("x2", "y2")]
    elif tag == "rect":
        x, y, w, h = (float(a[k]) for k in ("x", "y", "width", "height"))
        corners = [(x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y)]
        yield from zip(corners, corners[1:])
    elif tag in ("polyline", "polygon"):
        pts = np.array(re.findall(NUMBER, a["points"]), float).reshape(-1, 2)
        yield from zip(pts, pts[1:])
        if tag == "polygon":
            yield pts[-1], pts[0]
    elif tag == "path":
        tokens = re.findall(NUMBER + "|[a-zA-Z]", a["d"])[::-1]
        p = np.zeros(2)
        while tokens:
            if tokens[-1].isalpha():
                cmd = tokens.pop()
            op = cmd.upper()
            q = p.copy()
            if op == "Z":
                q = start
            elif op in "MLHV":
                for i in ([0, 1] if op in "ML" else [int(op == "V")]):
                    q[i] = float(tokens.pop()) + (p[i] if cmd.islower() else 0)
            else:
                raise ValueError(cmd)
            if op == "M":
                start, cmd = q, "l" if cmd == "m" else "L"
            else:
                yield p, q
            p = q


def det(u, v):
    return u[..., 0] * v[..., 1] - u[..., 1] * v[..., 0]


def triangulate(poly, p):
    while len(poly) > 3:
        for i, b in enumerate(poly):
            a, c = poly[i - 1], poly[(i + 1) % len(poly)]
            if det(p[b] - p[a], p[c] - p[b]) <= 1e-7:
                continue
            tri = p[[a, b, c]]
            others = p[sorted(set(poly) - {a, b, c})]
            if np.any(
                np.all(
                    det(np.roll(tri, -1, 0) - tri, others[:, None] - tri) >= -1e-7,
                    axis=1,
                )
            ):
                continue
            yield a, b, c
            poly.pop(i)
            break
        else:
            raise ValueError(poly)
    yield tuple(poly)


def mesh(name):
    lines, props = [], []
    for el in ET.parse(SOURCE / (name + ".svg")).iter():
        a = dict(el.attrib)
        a.update(
            item.split(":", 1) for item in a.get("style", "").split(";") if ":" in item
        )
        kind = COLORS.get(a.get("stroke", "").lower())
        if kind:
            for line in segments(el.tag.split("}")[-1], a):
                lines.append(line)
                props.append(
                    (
                        kind,
                        float(a.get("opacity", 1)) * float(a.get("stroke-opacity", 1)),
                    )
                )
    lines = np.array(lines, float)
    lines = (lines - lines.min((0, 1))) / np.ptp(lines, axis=(0, 1)).max() * [1, -1]
    eps = 0.002
    points, edges = [], {}

    def index(p):
        for i, q in enumerate(points):
            if np.linalg.norm(q - p) < eps:
                return i
        points.append(p)
        return len(points) - 1

    for a, b in lines:
        index(a)
        index(b)
    for a, b in lines:
        for c, d in lines:
            div = det(b - a, d - c)
            if abs(div) > 1e-10:
                t, u = det(c - a, d - c) / div, det(c - a, b - a) / div
                if 0 <= t <= 1 and 0 <= u <= 1:
                    index(a + t * (b - a))
    p = np.array(points)
    adj = [[] for _ in p]
    for (a, b), prop in zip(lines, props):
        v = b - a
        t = (p - a) @ v / (v @ v)
        ids = [
            i
            for i in np.argsort(t)
            if np.linalg.norm(p[i] - a - v * np.clip(t[i], 0, 1)) < eps
        ]
        for i, j in zip(ids, ids[1:]):
            edges[i, j] = edges[j, i] = prop
    for i, j in edges:
        adj[i].append(j)
    for i, ring in enumerate(adj):
        ring.sort(key=lambda j: np.arctan2(*(p[j] - p[i])[::-1]))
    seen, faces = set(), []
    for i, j in edges:
        poly = []
        while (i, j) not in seen:
            seen.add((i, j))
            poly.append(i)
            i, j = j, adj[j][adj[j].index(i) - 1]
        if poly and det(p[poly], p[np.roll(poly, -1)]).sum() > 0:
            faces.extend(triangulate(poly, p))
    half = {}
    for f, tri in enumerate(faces):
        for a, b, c in zip(tri, np.roll(tri, -1), np.roll(tri, 1)):
            half[a, b] = f, c
    bars, hinges = [], []
    for (a, b), (f, c) in half.items():
        if (b, a) not in half:
            assert edges[a, b][0] == "B"
        elif a > b:
            continue
        else:
            g, d = half[b, a]
            hinges.append((a, b, c, d, f, g, *edges.get((a, b), ("F", 1))))
        bars.append((a, b))
    assert len(p) - len(bars) + len(faces) == 1
    return (
        np.c_[p - p.mean(0), np.zeros(len(p))],
        np.array(faces),
        np.array(bars),
        hinges,
    )


def norm(x):
    return np.linalg.norm(x, axis=-1)


def solve(x, bars, hinges, limit, steps):
    """Implicit dynamic relaxation with analytic signed dihedral gradients."""
    i, j = bars.T
    a, b, c, d = np.array([h[:4] for h in hinges]).T
    length = norm(x[j] - x[i])
    span = norm(x[b] - x[a])
    target = np.radians(limit) * np.array(
        [{"M": -1, "V": 1, "F": 0}[k] * s for *_, k, s in hinges]
    )
    weights = np.sqrt(np.r_[6000 / length, span * np.where(target == 0, 0.8, 1)])
    J = np.zeros((len(weights), len(x), 3))
    rows = np.arange(len(i))
    bend = np.arange(len(a)) + len(i)
    velocity = np.zeros(x.size)
    theta = np.zeros(len(a))
    yield x.copy()
    for step in range(1, steps * 6 + 1):
        for iteration in range(1200 if step % 6 == 0 else 100):
            # Settle a snapshot independently so recording does not change the driven trajectory.
            if iteration == 100:
                saved = x.copy(), velocity.copy(), theta.copy()
            v = x[j] - x[i]
            L = norm(v)
            J[rows, j] = v / L[:, None]
            J[rows, i] = -J[rows, j]
            e, u, w = x[b] - x[a], x[c] - x[a], x[d] - x[a]
            axis = e / norm(e)[:, None]
            n, m = np.cross(axis, u), np.cross(w, axis)
            angle = np.arctan2((np.cross(n, m) * axis).sum(1), (n * m).sum(1))
            theta += (angle - theta + np.pi) % (2 * np.pi) - np.pi
            gc, gd = -n / norm(n)[:, None] ** 2, -m / norm(m)[:, None] ** 2
            gb = (
                -(gc * (u * e).sum(1)[:, None] + gd * (w * e).sum(1)[:, None])
                / norm(e)[:, None] ** 2
            )
            J[bend, c], J[bend, d], J[bend, b], J[bend, a] = gc, gd, gb, -gb - gc - gd
            A = J.reshape(len(weights), -1) * weights[:, None]
            residual = weights * np.r_[L - length, theta - target * step / (steps * 6)]
            # Backward Euler, dt=0.1, unit mass, critical damping at unit stiffness.
            K = A.T @ A
            K.flat[:: x.size + 1] += 120
            velocity = np.linalg.solve(K, 100 * velocity - A.T @ residual)
            velocity *= min(1, 0.025 / max(norm(velocity), 1e-12))
            x += velocity.reshape(-1, 3)
            if norm(velocity) < 1e-7:
                break
        if step % 6 == 0:
            if norm(velocity) >= 1e-7:
                raise RuntimeError(f"Frame {step//6} failed to settle")
            yield x.copy()
            if iteration >= 100:
                x, velocity, theta = saved


MODELS = [
    (
        "traditionalCrane",
        "crane_3d",
        "经典立体千纸鹤",
        "晴空蓝 #B8DCFA 樱花粉 #FFD8E8",
        175,
        [
            "铺平双色方纸，认出千纸鹤的星形折痕",
            "轻轻向内聚拢，收出立体菱形基础",
            "顺着折痕继续收紧，形成鸟基础雏形",
            "向上拉起两端，形成细长的鹤颈与尾羽",
            "弯下小巧的鹤嘴，张开两侧大翅膀",
            "轻轻拉展双翼，立体千纸鹤展翅起飞！",
        ],
    ),
    (
        "boatBase",
        "boat_3d",
        "传统立体双篷船",
        "奶油黄 #FCE6A8 天空蓝 #B8DCFA",
        137,
        [
            "铺平正方形彩纸，看清船底与船舷折痕",
            "把四角斜折向内收拢，捏出尖尖的船头和船尾",
            "沿着船边向上翻折，立起两侧高高的船舷",
            "轻轻往外撑开中间船舱，让小船鼓起来",
            "整理船头与船尾，传统立体小纸船可以下水啦！",
        ],
    ),
    (
        "airplane",
        "airplane_3d",
        "经典立体纸飞机",
        "薄荷绿 #C5EEDB 奶油杏 #FFE4B8",
        175,
        [
            "铺平彩纸，看清机头与机翼的对称折痕",
            "把前方两角向中线收拢，折出尖尖的机头",
            "继续收窄机身，压出笔直的飞镖机鼻",
            "对折立起机身龙骨，让纸飞机有抓手",
            "展开两侧平滑大机翼，立体纸飞机准备起飞！",
        ],
    ),
]


def normals(x, faces):
    a, b, c = x[faces].transpose(1, 0, 2)
    return np.cross(b - a, c - a)


def area(x, faces):
    return norm(normals(x, faces)).sum() / 2


def pose(name, x):
    if name == "traditionalCrane":
        # Orient the head-to-tail axis using the SVG boundary corners.
        axis = x[2] - x[0]
        axis /= norm(axis)
        up = np.cross(x[1] - x[3], axis)
        up /= norm(up)
        x = x @ np.stack([axis, np.cross(up, axis), up]).T
        a = np.radians(10 if np.ptp(x[:, 2]) > 0.01 else 0)
        x = x @ np.array(
            [[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]
        )
    elif name == "airplane":
        # Level the leading point with the wing roots, keel underneath.
        dy, dz = (x[5] - x[15])[1:]
        a = np.arctan2(dz, dy)
        x = x @ np.array(
            [[1, 0, 0], [0, -np.cos(a), np.sin(a)], [0, -np.sin(a), -np.cos(a)]]
        )
    return x - (x.max(0) + x.min(0)) / 2


def build(name, key, title, colors, limit, instructions, output):
    x, faces, bars, hinges = mesh(name)
    rest = area(x, faces)
    frames = [
        pose(name, y) * np.sqrt(rest / area(y, faces))
        for y in solve(x.copy(), bars, hinges, limit, len(instructions))
    ]
    if name != "boatBase":
        faces = faces[:, ::-1]
    frames = np.round(np.array(frames) * (0.899 / np.max(np.abs(frames))), 6)
    n = normals(frames[-1], faces)
    n /= norm(n)[:, None]
    flat = [
        (a, b, f, g)
        for a, b, _, _, f, g, k, _ in hinges
        if k == "F" or n[f] @ n[g] > np.cos(np.radians(8))
    ]
    ids = [f"f{i}" for i in range(len(faces))]
    data, actions, fold = [], [], []
    for t, y in enumerate(frames):
        err = abs(area(y, faces) - area(frames[0], faces))
        print(key, t, len(y), len(faces), f"area error={err:.8g}")
        assert err < 5e-5
        moving = [
            ids[i]
            for i, tri in enumerate(faces)
            if t and np.any(y[tri] != frames[t - 1, tri])
        ]
        data.append(
            dict(
                faces=[
                    dict(id=ids[i], layer=i, faceUp=True, vertices=y[tri].tolist())
                    for i, tri in enumerate(faces)
                ],
                hinges=[
                    dict(
                        faceA=ids[f],
                        faceB=ids[g],
                        kind="flat",
                        edge=y[[a, b], :2].tolist(),
                    )
                    for a, b, f, g in flat
                ],
                transition=dict(kind="morph", movingFaceIds=moving),
            )
        )
        fold.append(
            dict(
                frame_title=instructions[t - 1] if t else title,
                frame_classes=["foldedForm"],
                vertices_coords=y.tolist(),
                faces_vertices=faces.tolist(),
            )
        )
        if t:
            line = instructions[t - 1]
            # Legacy action fields describe a representative crease on the flat sheet.
            a, b, c, _, _, _, kind, _ = sorted(
                [h for h in hinges if h[6] != "F"],
                key=lambda h: -norm(x[h[0]] - x[h[1]]),
            )[t - 1]
            p, q, r = frames[0, [a, b, c], :2]
            v = q - p
            reflected = 2 * (p + v * ((r - p) @ v) / (v @ v)) - r
            short, cue = line.split("，")
            actions.append(
                dict(
                    id=f"{key}_{t}",
                    step=t,
                    foldType="mountain" if kind == "M" else "valley",
                    crease=dict(start=p.tolist(), end=q.tolist()),
                    movingPoint=r.tolist(),
                    targetPoint=reflected.tolist(),
                    shortInstruction=short,
                    instruction=line,
                    cue=cue,
                    hint="旋转纸张，从侧面检查两边是否对称。放慢动画，观察折痕的方向。",
                )
            )
    print(key, "XYZ", np.ptp(y, axis=0))
    assert (
        np.ptp(y[:, 2])
        > {"traditionalCrane": 0.35, "boatBase": 0.30, "airplane": 0.25}[name]
    )
    if output:
        output.mkdir(parents=True, exist_ok=True)
        (output / (key + ".fold")).write_text(
            json.dumps(
                dict(
                    file_spec=1.2,
                    file_creator="PaperFold",
                    file_frames=fold[1:],
                    **fold[0],
                ),
                ensure_ascii=False,
            )
        )
    front, fc, back, bc = colors.split()
    return dict(
        id=key,
        title=title,
        subtitle=instructions[-1],
        category="器物" if name == "boatBase" else "飞行器",
        difficulty="进阶" if name == "traditionalCrane" else "入门",
        estimatedMinutes=len(actions) * 2,
        is3D=True,
        paper=dict(
            shape="square",
            size=1.798,
            frontColor=fc,
            backColor=bc,
            frontName=front,
            backName=back,
        ),
        attribution="OrigamiSimulator (Amanda Ghassaei, MIT) — " + name + ".svg",
        foldFrames=data,
        actions=actions,
        finishMarks=[],
    )


def preview(models, path):
    """Orthographic diagnostic views with per-pixel depth and crease outlines."""
    from PIL import Image, ImageColor

    size = 720
    sheet = Image.new("RGB", (3 * size, len(models) * size), "white")
    for row, model in enumerate(models):
        frame = model["foldFrames"][-1]
        xyz = np.array([face["vertices"] for face in frame["faces"]])
        colors = [
            np.array(ImageColor.getrgb(model["paper"][side + "Color"]))
            for side in ("front", "back")
        ]
        hidden = {tuple(sorted(map(tuple, h["edge"]))) for h in frame["hinges"]}
        for col, (az, el) in enumerate(((0, 90), (45, 45), (0, 0))):
            a, e = np.radians([az, el])
            s, c = np.sin(a), np.cos(a)
            u, v = np.sin(e), np.cos(e)
            points = (
                xyz @ np.array([[c, s, 0], [s * u, -c * u, -v], [s * v, -c * v, u]]).T
            )
            points *= size * 0.84 / np.ptp(points[:, :, :2], axis=(0, 1)).max()
            points[:, :, :2] += (
                size / 2
                - (points[:, :, :2].min((0, 1)) + points[:, :, :2].max((0, 1))) / 2
            )
            rgb = np.full((size, size, 3), 255, np.uint8)
            depth = np.full((size, size), -np.inf)
            for original, tri in zip(xyz, points):
                p, q, r = tri
                n = np.cross(q - p, r - p)
                if abs(n[2]) < 1e-8:
                    continue
                n /= norm(n)
                color = colors[int(n[2] > 0)] * (
                    0.62 + 0.38 * abs(n @ [0.25, -0.4, 0.88])
                )
                x0, y0 = tri[:, :2].min(0).astype(int)
                x1, y1 = tri[:, :2].max(0).astype(int) + 1
                y, x = np.mgrid[y0:y1, x0:x1]
                sample = np.stack([x, y], axis=-1)
                weights = []
                outline = np.zeros_like(x, dtype=bool)
                for i in range(3):
                    j, k = (i + 1) % 3, (i + 2) % 3
                    edge = tri[k, :2] - tri[j, :2]
                    h = det(edge, sample - tri[j, :2])
                    weights.append(h / det(edge, tri[i, :2] - tri[j, :2]))
                    if tuple(sorted(map(tuple, original[[j, k], :2]))) not in hidden:
                        outline |= np.abs(h) < 2 * norm(edge)
                z = np.stack(weights, axis=-1) @ tri[:, 2]
                mask = (np.min(weights, axis=0) >= -1e-8) & (z > depth[y, x])
                depth[y[mask], x[mask]] = z[mask]
                rgb[y[mask], x[mask]] = color
                rgb[y[mask & outline], x[mask & outline]] = [66, 79, 99]
            sheet.paste(Image.fromarray(rgb), (col * size, row * size))
    sheet.resize((sheet.width // 2, sheet.height // 2), Image.Resampling.LANCZOS).save(
        path
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--fold-dir", type=Path)
    parser.add_argument("--preview", type=Path)
    args = parser.parse_args()
    path = ROOT / "tutorials.json"
    collection = json.loads(path.read_text())
    models = [build(*spec, args.fold_dir) for spec in MODELS]
    collection["tutorials"] = models + [
        t for t in collection["tutorials"] if t["id"] not in {m["id"] for m in models}
    ]
    collection["version"] = "paperfold-3d-1"
    path.write_text(json.dumps(collection, ensure_ascii=False, indent=2) + "\n")
    if args.preview:
        preview(models, args.preview)
