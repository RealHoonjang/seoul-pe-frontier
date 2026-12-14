"""카카오톡·SNS 공유 미리보기 그림(1200×630)을 만든다. → public/og-image.png
사용법: python tools/make_og_image.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'og-image.png'
FONTS = Path('C:/Windows/Fonts')
BOLD = FONTS / 'malgunbd.ttf'
REG = FONTS / 'malgun.ttf'

W, H = 1200, 630
BRAND = (31, 79, 168)
WHITE = (255, 255, 255)
SOFT = (214, 226, 250)

img = Image.new('RGB', (W, H), BRAND)
d = ImageDraw.Draw(img)

# 프론티어 교사단 로고 (흰 바탕 원본)
LOGO = Image.open(ROOT / 'tools' / 'frontier-logo.png').convert('RGB')

# 오른쪽 아래 큰 워터마크: 로고의 어두운 부분을 흰색 투명도로 바꿔 배경에 은은하게 얹는다
WM = 560
wm = LOGO.resize((WM, WM), Image.LANCZOS).convert('L')
alpha = wm.point(lambda v: int(max(0, 255 - v) * 0.16))
white = Image.new('RGB', (WM, WM), WHITE)
img.paste(white, (W - WM + 90, H - WM + 110), alpha)
d = ImageDraw.Draw(img)

# 왼쪽 위 로고: 흰 원 안에 새 로고
LS = 132
lx, ly = 72, 48
badge = Image.new('RGB', (LS, LS), WHITE)
badge.paste(LOGO.resize((LS, LS), Image.LANCZOS))
mask = Image.new('L', (LS * 4, LS * 4), 0)
ImageDraw.Draw(mask).ellipse([0, 0, LS * 4 - 1, LS * 4 - 1], fill=255)
mask = mask.resize((LS, LS), Image.LANCZOS)
img.paste(badge, (lx, ly), mask)
d = ImageDraw.Draw(img)
d.text((lx + LS + 24, ly + LS // 2 - 24), '서울 체육교육 프론티어 교사단', font=ImageFont.truetype(str(REG), 34), fill=SOFT)

d.text((80, 215), '학교 체육 수업 길잡이', font=ImageFont.truetype(str(BOLD), 92), fill=WHITE)
d.text((84, 345), '2022 개정 교육과정 수행평가 계획서', font=ImageFont.truetype(str(REG), 44), fill=SOFT)
d.text((84, 405), '검색 · 미리보기 · 한글/엑셀 내려받기', font=ImageFont.truetype(str(REG), 44), fill=SOFT)

# 아래 꼬리표
tags = ['교육과정', '종목', '평가 방법', '에듀테크']
x = 84
f = ImageFont.truetype(str(BOLD), 30)
for t in tags:
    w = d.textlength(t, font=f)
    d.rounded_rectangle([x, 505, x + w + 44, 557], radius=26, fill=WHITE)
    d.text((x + 22, 512), t, font=f, fill=BRAND)
    x += w + 60

img.save(OUT, optimize=True)
print('saved', OUT, OUT.stat().st_size, 'bytes')
