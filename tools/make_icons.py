"""앱 아이콘(icon-180/192/512.png)을 그린다. 사용: python3 tools/make_icons.py"""
from PIL import Image, ImageDraw, ImageFont

S = 1024
img = Image.new("RGB", (S, S))
px = img.load()
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * S)
        px[x, y] = (int(124 + (255 - 124) * t * 0.55), int(77 + (111 - 77) * t), int(255 - (255 - 181) * t))
d = ImageDraw.Draw(img)
font = ImageFont.truetype("/System/Library/Fonts/AppleSDGothicNeo.ttc", 600, index=6)
box = d.textbbox((0, 0), "한", font=font)
d.text(((S - box[2] - box[0]) / 2 + 8, (S - box[3] - box[1]) / 2 + 8), "한", font=font, fill=(43, 26, 61))
d.text(((S - box[2] - box[0]) / 2, (S - box[3] - box[1]) / 2), "한", font=font, fill=(255, 255, 255))
# 오른쪽 위 작은 달
d.ellipse((760, 96, 920, 256), fill=(255, 209, 102))
d.ellipse((800, 76, 960, 236), fill=px[880, 150])
for n in (180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save("icon-%d.png" % n)
