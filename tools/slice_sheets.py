# 그림 시트를 잘라 게임에서 쓰는 조각을 만든다. 프로젝트 폴더에서 `python tools/slice_sheets.py`.
# moonyang.png -> js/sheet.js (문양 틀과 그림의 모양), magyeong-items/*.png -> assets/items/*.png
import base64
import io
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# 틀마다 겹줄 바깥 줄의 굵기(px). 그 틀의 안쪽 줄 굵기에 눈으로 맞췄다.
RING = [6, 9, 8, 8, 8, 7, 8, 6, 7, 8]
LINE = 11  # 부챗살 테를 피할 때 쓰는 값
GAP = 8    # 겹줄에서 두 줄 사이
OUT = 240  # 조각 한 변(px)

sheet = Image.open('moonyang.png').convert('RGBA')
rgba = np.asarray(sheet).astype(float)
alpha = rgba[:, :, 3] / 255


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def without_crumbs(mask):
    """칸을 자를 때 딸려 온 옆 칸 조각처럼, 가장 큰 덩어리의 한 줌도 안 되는 덩어리를 지운다."""
    todo = set(zip(*(a.tolist() for a in np.nonzero(mask > 0.05))))
    parts = []
    while todo:
        stack, part = [todo.pop()], []
        while stack:
            y, x = stack.pop()
            part.append((y, x))
            for near in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if near in todo:
                    todo.remove(near)
                    stack.append(near)
        parts.append(part)
    biggest = max(map(len, parts))
    clean = np.zeros_like(mask)
    for part in parts:
        if len(part) > biggest * 0.03:
            ys, xs = zip(*part)
            clean[list(ys), list(xs)] = mask[list(ys), list(xs)]
    return clean


def square(layer, cx, cy, side):
    """layer 를 (cx, cy) 가운데 한 변 side 네모로 오려 OUT 크기로 줄인다."""
    side = int(side)
    x0, y0 = int(round(cx - side / 2)), int(round(cy - side / 2))
    img = Image.fromarray(np.round(np.clip(layer, 0, 1) * 255).astype(np.uint8), 'L')
    return img.crop((x0, y0, x0 + side, y0 + side)).resize((OUT, OUT), Image.LANCZOS)


def uri(mask_img):
    white = Image.new('L', mask_img.size, 255)
    buf = io.BytesIO()
    Image.merge('LA', (white, mask_img)).save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


# ── 그림 18개: 검은 동그라미 안의 금색만 남긴다 ──
motif_cols = [0, 236, 446, 654, 864, 1074, 1312]
motif_rows = [0, 236, 457, 680]
gold = np.clip((rgba[:, :, 0] - 40) / 150, 0, 1) * alpha
motifs = []
for row in range(3):
    for col in range(6):
        cell = np.zeros(alpha.shape, bool)
        cell[motif_rows[row]:motif_rows[row + 1], motif_cols[col]:motif_cols[col + 1]] = True
        only = np.where(cell, gold, 0)
        x0, y0, x1, y1 = bbox(only > 0.3)  # 검은 동그라미 말고 그림이 차지한 자리에 맞춘다
        motifs.append(square(only, (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) + 4))

# ── 틀 10개 ──
frame_cells = [(690, 956, [0, 285, 528, 780, 1040, 1312]), (956, 1199, [0, 277, 535, 785, 1030, 1312])]
FAN, SOTDAE = 6, 9
frames = []
index = 0
for top, bottom, cols in frame_cells:
    for col in range(5):
        x0, x1 = cols[col], cols[col + 1]
        pad = 40
        line = without_crumbs(np.pad(alpha[top:bottom, x0:x1], pad))
        solid = line > 0.45
        closed = solid.copy()
        if index == SOTDAE:  # 아래가 열린 틀은 바탕을 칠할 때만 막는다
            bx0, by0, bx1, by1 = bbox(solid)
            low = np.nonzero(solid[by1 - 12])[0]
            closed[by1 - 16:by1 - 6, low.min():low.max()] = True
        flood = Image.fromarray(np.where(closed, 255, 0).astype(np.uint8), 'L').copy()
        ImageDraw.floodfill(flood, (0, 0), 128)
        outside = np.asarray(flood) == 128
        inside = ~outside  # 틀의 바깥 모양

        h, w = line.shape
        yy, xx = np.mgrid[0:h, 0:w]
        points = np.stack([yy.ravel(), xx.ravel()], 1).astype(np.float32)

        def distance(targets, where):
            """where 의 점마다 targets 까지의 거리."""
            edge = targets & ~(np.roll(targets, 1, 0) & np.roll(targets, -1, 0) & np.roll(targets, 1, 1) & np.roll(targets, -1, 1))
            src = np.argwhere(edge).astype(np.float32)
            todo = points[where.ravel()]
            best = np.concatenate([
                np.sqrt(((todo[i:i + 1500, None, :] - src[None, :, :]) ** 2).sum(2).min(1))
                for i in range(0, len(todo), 1500)])
            result = np.zeros(h * w, np.float32)
            result[where.ravel()] = best
            return result.reshape(h, w)

        # 겹줄: 바깥 모양을 따라 같은 굵기의 줄을 하나 더 두른다
        near = ~inside
        away = distance(inside, near)
        thick = RING[index]
        ring = np.where(near, np.clip(away - GAP + 0.5, 0, 1) * np.clip(GAP + thick - away + 0.5, 0, 1), 0)
        wide = np.clip(np.where(near, np.clip(GAP + thick - away + 0.5, 0, 1), 1), 0, 1)

        # 그림 자리: 선에 닿지 않는 가장 큰 동그라미
        if index == FAN:  # 부챗살은 그림 밑에서 지우므로 바깥 테만 피한다
            rim = solid & (distance(outside, solid) <= LINE + 3)
            obstacle = outside | rim
        else:
            obstacle = outside | solid
        free = ~obstacle
        room = distance(obstacle, free)
        radius = float(room.max())
        # 가로로 긴 자리는 가장 넓은 곳이 여럿이라, 틀 가운데에 가장 가까운 곳을 고른다
        ys, xs = np.nonzero(room >= radius - 1.5)
        middle = np.nonzero(inside.any(0))[0].mean()
        pick = np.argmin(np.abs(xs - middle) * 10 + np.abs(ys - np.median(ys)))
        cy, cx = int(ys[pick]), int(xs[pick])
        if index == FAN:
            line = np.where((yy - cy) ** 2 + (xx - cx) ** 2 <= (radius + 1) ** 2, 0, line)

        bx0, by0, bx1, by1 = bbox(wide > 0.3)
        mx, my = (bx0 + bx1) / 2, (by0 + by1) / 2
        side = int(max(bx1 - bx0, by1 - by0)) + 4
        ground = np.where(inside, 1.0, 0)
        frames.append({
            'cx': round(float((cx - (mx - side / 2)) / side * 100), 2),
            'cy': round(float((cy - (my - side / 2)) / side * 100), 2),
            'ground': square(ground, mx, my, side),
            'wide': square(wide, mx, my, side),
            'line': square(line, mx, my, side),
            'ring': square(ring, mx, my, side),
        })
        index += 1

# ── 조합마다 그림 크기: 선과 여백을 두고 닿지 않는 가장 큰 크기 ──
MARGIN = 9  # 조각(240px)에서 그림과 선 사이에 남기는 여백
for frame in frames:
    lines = np.maximum(np.asarray(frame['line']), np.asarray(frame['ring'])) > 96
    blocked = lines | (np.asarray(frame['ground']) < 128)
    grown = np.asarray(Image.fromarray((blocked * 255).astype(np.uint8), 'L').filter(ImageFilter.MaxFilter(MARGIN))) > 0
    cx, cy = frame['cx'] / 100 * OUT, frame['cy'] / 100 * OUT

    def fits(motif, d):
        layer = Image.new('L', (OUT, OUT), 0)
        layer.paste(motif.resize((d, d), Image.LANCZOS), (round(cx - d / 2), round(cy - d / 2)))
        return not ((np.asarray(layer) > 96) & grown).any()

    sizes = []
    for motif in motifs:
        low, high = 16, OUT
        while low < high:
            mid = (low + high + 1) // 2
            low, high = (mid, high) if fits(motif, mid) else (low, mid - 1)
        sizes.append(round(low / OUT * 100, 2))
    frame['size'] = sizes

for f, frame in enumerate(frames):
    print('틀', f, '그림 크기(%)', min(frame['size']), '~', max(frame['size']))

data = {
    'frames': [{k: (uri(v) if isinstance(v, Image.Image) else v) for k, v in frame.items()} for frame in frames],
    'motifs': [uri(m) for m in motifs],
}
with open('js/sheet.js', 'w', encoding='utf-8', newline='\n') as out:
    out.write('// tools/slice_sheets.py 가 moonyang.png 를 잘라 만든 파일. 손으로 고치지 않는다.\n')
    out.write('(function (root) {\n  (root.CK = root.CK || {}).sheet = ')
    out.write(json.dumps(data, separators=(',', ':')))
    out.write(";\n})(typeof globalThis !== 'undefined' ? globalThis : this);\n")

# ── 마경 물건: 시트의 칸을 오려 빈 자리를 쳐낸다 ──
SHEETS = [
    ('items-01-10', 2, 5, ['s1', 's2', 's3', 'g1', 'g2', 'g3', 't1', 't2', 't3', 'k1']),
    ('items-11-20', 2, 5, ['j1', 'j2', 'j3', 'm1', 'm2', 'm3', 'w3', 'f1', 'f2', 'f3']),
    ('items-21-22', 2, 1, ['mirror', 'chest']),
]
for name, cols, rows, ids in SHEETS:
    im = Image.open(f'magyeong-items/{name}.png').convert('RGBA')
    cw, ch = im.width / cols, im.height / rows
    for i, item in enumerate(ids):
        c, r = i % cols, i // cols
        cell = im.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        cell = cell.crop(cell.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
        cell.thumbnail((240, 240), Image.LANCZOS)
        cell.save(f'assets/items/{item}.png', optimize=True)
print('끝')

# ── 마경 말과 아래 틀: 시대별 일곱 가지 ──
ERA_KEYS = ['prehistoric', 'three-kingdoms', 'silla-balhae', 'goryeo', 'joseon', 'early-modern', 'folktale']


def clean(cell):
    """투명한 곳에 남은 색 찌꺼기를 지우고 그림이 있는 자리만 남긴다."""
    data = np.array(cell)
    data[data[:, :, 3] < 8] = 0
    out = Image.fromarray(data, 'RGBA')
    return out.crop(out.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())


import os
os.makedirs('assets/tokens', exist_ok=True)
os.makedirs('assets/frames', exist_ok=True)

# 말: 일곱 칸 시트를 먼저 자르고, 나중에 만든 세 칸 시트(삼국 목책, 신라 석축, 조선 갓)로 바꿔 끼운다.
tokens = Image.open('magyeong-era-tokens.png').convert('RGBA')
newer = Image.open('magyeong-tokens-palisade-silla-gat.png').convert('RGBA')
cells = [tokens.crop((i * tokens.width // 7, 0, (i + 1) * tokens.width // 7, tokens.height)) for i in range(7)]
for at, i in ((1, 0), (2, 1), (4, 2)):
    cells[at] = newer.crop((i * newer.width // 3, 0, (i + 1) * newer.width // 3, newer.height))
for key, cell in zip(ERA_KEYS, cells):
    token = clean(cell)
    token.thumbnail((160, 160), Image.LANCZOS)
    token.save(f'assets/tokens/{key}.png', optimize=True)
    print('말', key, token.size)

# 틀: 위에서부터 224px 간격 일곱 단. CSS border-image 로 모서리는 두고 가운데만 늘인다.
frame_sheet = Image.open('magyeong-era-frames.png').convert('RGBA')
step = frame_sheet.height // 7
for i, key in enumerate(ERA_KEYS):
    frame = clean(frame_sheet.crop((0, i * step, frame_sheet.width, (i + 1) * step)))
    frame.save(f'assets/frames/{key}.png', optimize=True)
    print('틀', key, frame.size)
