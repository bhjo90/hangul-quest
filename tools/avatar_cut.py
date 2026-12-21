"""avatar/gen의 그림을 진짜 도트 격자로 맞춘 뒤, 바탕 그림과 달라진 칸만 오려 내 avatar/px에 겹칠 조각으로 저장한다.
사용: python3 tools/avatar_cut.py [이름 앞머리]   목록(avatar_items.tsv)의 물건 조각
      python3 tools/avatar_cut.py bg              배경 그림
코덱스가 만든 그림은 가로세로 1254픽셀이고 도트 한 칸이 약 11.3픽셀이다. 그 절반(약 5.6픽셀)을 한 칸으로 잡아
221칸짜리 그림으로 줄인다. 조각은 모두 같은 크기의 투명 PNG라서 그대로 포개면 된다."""
import pathlib, sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEN, PX = ROOT / "avatar" / "gen", ROOT / "avatar" / "px"
FILL = ("top_", "bottom_", "shoes_", "hat_")   # 안쪽 구멍을 메울 조각(옷이 바탕 속옷과 같은 색일 때 생기는 구멍)
N = 221                                # 줄인 그림의 한 변 칸 수

def grid(a):
    """색이 크게 바뀌는 자리의 분포에서 도트 한 칸의 크기와 시작 위치를 찾는다."""
    out = []
    for axis in (1, 0):
        d = (np.abs(np.diff(a, axis=axis)).sum(2) > 90)
        e = (d.sum(0) if axis == 1 else d.sum(1)).astype(float)
        idx = np.arange(len(e)); best = (0, 11.29, 0)
        for p in np.arange(10.8, 11.8, 0.01):
            z = (e * np.exp(2j * np.pi * idx / p)).sum()
            if abs(z) > best[0]: best = (abs(z), p, (np.angle(z) % (2 * np.pi)) / (2 * np.pi) * p)
        out.append((best[1] / 2, (best[2] + 1) % (best[1] / 2)))
    return out   # [(가로 칸 크기, 가로 시작), (세로 칸 크기, 세로 시작)]

def snap(a, g):
    (px, ox), (py, oy) = g
    out = np.zeros((N, N, 3), np.uint8); out[:] = (0, 255, 0)
    H, W, _ = a.shape
    for j in range(N):
        ya = min(int(round(oy + (j + 0.25) * py)), H - 2); yb = min(int(round(oy + (j + 0.75) * py)) + 1, H)
        for i in range(N):
            xa = min(int(round(ox + (i + 0.25) * px)), W - 2); xb = min(int(round(ox + (i + 0.75) * px)) + 1, W)
            out[j, i] = np.median(a[ya:yb, xa:xb].reshape(-1, 3), axis=0)
    return out

def load(p): return np.asarray(Image.open(p).convert("RGB")).astype(np.int16)

def green(a):
    a = a.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return ((g > 150) & (g - r > 70) & (g - b > 70)) | ((g - np.maximum(r, b) > 25) & (r < 40) & (b < 40))   # 밝은 초록 배경, 또는 그 어두운 그늘

def spill(a):
    """초록 배경과 맞닿은 두 칸 안에서 초록빛이 도는 칸."""
    near = np.asarray(Image.fromarray((green(a) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 127
    x = a.astype(int)
    return near & (x[..., 1] - np.maximum(x[..., 0], x[..., 2]) > 12)

def big_parts(mask, min_area, rel=0.04):
    """작게 떨어진 덩어리(잡티)를 버린다."""
    im = Image.fromarray((mask * 255).astype(np.uint8)).convert("L")
    seen = np.zeros(mask.shape, bool); parts = []
    for y, x in zip(*np.where(mask)):
        if seen[y, x]: continue
        tmp = im.copy(); ImageDraw.floodfill(tmp, (int(x), int(y)), 77)
        comp = np.asarray(tmp) == 77; seen |= comp; parts.append(comp)
    keep = np.zeros(mask.shape, bool)
    if not parts: return keep
    floor = max(min_area, max(c.sum() for c in parts) * rel)   # 가장 큰 덩어리에 견주어 아주 작으면 잡티로 본다
    for c in parts:
        if c.sum() >= floor: keep |= c
    return keep

def fill_holes(mask):
    h, w = mask.shape
    pad = Image.new("L", (w + 2, h + 2), 0); pad.paste(Image.fromarray((mask * 255).astype(np.uint8)), (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    return np.asarray(pad)[1:-1, 1:-1] != 128

def fill_small(mask, max_area=80):
    """안쪽의 작은 구멍만 메운다. 머리카락의 반짝임이 살색과 비슷해 빠진 칸을 되살리는 데 쓴다."""
    holes = fill_holes(mask) & ~mask
    return mask | (holes & ~big_parts(holes, max_area + 1))

def fill_closed(mask):
    """테두리의 한두 칸 틈을 이어 붙인 뒤 안쪽 구멍을 메운다. 옷 색이 살색이나 속옷 색과 비슷해 빠진 칸을 되살린다."""
    im = Image.fromarray((mask * 255).astype(np.uint8))
    closed = np.asarray(im.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))) > 127
    inner = fill_holes(closed) & ~closed
    near = np.asarray(Image.fromarray((inner * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 127
    return mask | inner | (closed & near)

def save(rgb, mask, name):
    """조각을 48색 팔레트 PNG로 저장한다. 색 수를 줄이면 도트 그림다운 색 단계가 되고 파일도 작아진다."""
    PX.mkdir(exist_ok=True)
    rgb = rgb.copy(); rgb[~mask] = 0
    im = Image.fromarray(np.dstack([rgb, (mask * 255).astype(np.uint8)]), "RGBA")
    im.quantize(48, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(PX / f"{name}.png", optimize=True)

def thin_off(mask):
    """두 칸보다 가는 줄(다리 테두리 같은 것이 딸려 온 것)을 떼어 낸다. 굵은 덩어리와 그 둘레 한 칸만 남긴다."""
    im = Image.fromarray((mask * 255).astype(np.uint8))
    core = im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))
    return mask & (np.asarray(core) > 127)

def cut(only=""):
    """목록(avatar_items.tsv)의 물건을 저마다의 바탕 그림과 견주어 오린다. 바탕 몸은 body.png로 저장한다."""
    rows = [l.split("\t") for l in (ROOT / "tools" / "avatar_items.tsv").read_text(encoding="utf-8").splitlines() if l.strip()]
    bases = {}
    def base_of(name):
        if name not in bases:
            raw = load(GEN / f"{name}.png"); g = grid(raw); bases[name] = (g, snap(raw, g))
        return bases[name]
    g, body = base_of("m2")
    save(body, ~green(body) & ~spill(body), "body")
    for b, n, _ in rows:
        if b == "-" or not n.startswith(only) or not (GEN / f"{n}.png").exists(): continue
        raw = load(GEN / f"{n}.png")
        if raw.shape != (1254, 1254, 3): print("크기 다름", n); continue
        g, base = base_of(b)
        img = snap(raw, g)
        d = np.abs(img.astype(int) - base.astype(int)).sum(2)
        m = (d > 60) & ~green(img) & ~spill(img)
        if n.startswith(("top_", "bottom_", "shoes_", "hat_beanie", "hat_cap", "hat_beret")): m = thin_off(m)
        m = big_parts(m, 6 if n.startswith(("face_", "acc_")) else 12, 0.12 if n.startswith(("hand_", "hat_")) else 0.04)
        if n.startswith(FILL): m = fill_closed(fill_holes(m)) & ~green(img)
        elif not n.startswith("face_"): m = fill_small(m)
        save(img, m, n)
        print(n, int(m.sum()))

def backgrounds():
    """배경 그림도 같은 칸 크기로 맞춰 아바타와 도트 크기가 같아지게 한다."""
    for p in sorted(GEN.glob("bg_*.png")):
        raw = load(p)
        Image.fromarray(snap(raw, grid(raw))).quantize(128, dither=Image.Dither.NONE).save(PX / f"{p.stem}.png", optimize=True)
        print(p.stem)

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "bg": backgrounds()
    else: cut(sys.argv[1] if len(sys.argv) > 1 else "")
