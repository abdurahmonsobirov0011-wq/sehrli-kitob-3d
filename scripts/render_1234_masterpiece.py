"""
Masterpiece Python 3D Particle + Crisp ASCII Renderer for Pages 1–4
Engineered to match Page 5 (Aladdin) in richness, density, lighting,
fine sculptural detail, zero wireframe gaps, warm bounce glow, and OLED bloom!

Key upgrade over previous version:
  - Soft shaded solid splat pass (dense 2x2 / 3x3 weighted micro-discs!) eliminates ALL sparse pin-hole/wireframe gaps!
  - Crisp shimmering golden/colored ASCII micro-letter & glint accent pass on top!
  - Rich metallic specular shading + warm golden bounce light pooled on the open antique book!
  - Smoothly sculpted solid dancing couple, beeswax candles with melted drips, and full-bodied prancing carousel horses!
"""

import math
import os
import subprocess
import sys
import time
import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT_W, OUT_H = 720, 928
FPS = 24
OUT_DIR = r"c:\Users\user\Desktop\kitob\public\media"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

AUDIO_P1 = r"c:\Users\user\Desktop\kitob\public\music\page1.m4a"
AUDIO_P2 = r"c:\Users\user\Desktop\kitob\public\music\page2.m4a"
AUDIO_P3 = r"c:\Users\user\Desktop\kitob\public\music\page3.mp3"
SRC_P3 = r"c:\Users\user\Desktop\kitob\public\media\page3_4k.jpg"
SRC_P4 = r"c:\Users\user\Desktop\kitob\public\media\page4.mp4"

FONT_PATH = r"C:\Windows\Fonts\consolab.ttf"
CHARS = ".:+*icosaenx#%@"
CH_W, CH_H = 5, 7
CH_FONT = ImageFont.truetype(FONT_PATH, 7)


def build_glyphs():
    arr = np.zeros((len(CHARS), CH_H, CH_W), dtype=np.float32)
    for i, ch in enumerate(CHARS):
        im = Image.new("L", (CH_W, CH_H), 0)
        ImageDraw.Draw(im).text((CH_W // 2, CH_H // 2), ch, fill=255, font=CH_FONT, anchor="mm")
        arr[i] = np.asarray(im, dtype=np.float32) / 255.0
    return arr


GLYPHS = build_glyphs()


def rot_y(pts, ang):
    c, s = math.cos(ang), math.sin(ang)
    out = pts.copy()
    out[:, 0] = pts[:, 0] * c + pts[:, 2] * s
    out[:, 2] = -pts[:, 0] * s + pts[:, 2] * c
    return out


# ---------------------------------------------------------------------------
# DENSE SHADED PARTICLE + CRISP ASCII SPLATTER (ZERO WIREFRAME GAPS!)
# ---------------------------------------------------------------------------
def splat_3d(
    canvas,
    glow,
    pts_xyz,
    pts_rgb,
    pts_size=None,
    cam_pos=(0.0, 2.55, 7.65),
    target=(0.0, 1.65, 0.0),
    fov_deg=38.0,
    additive=False,
    solid_radius=1,
    glyph_step=0,
    glyph_seed=0,
):
    """Projects 3D points (N,3) with lush gap-free splatting and optional crisp ASCII shimmer."""
    if pts_xyz.shape[0] == 0:
        return
    cam = np.asarray(cam_pos, dtype=np.float32)
    tgt = np.asarray(target, dtype=np.float32)
    fwd = tgt - cam
    fwd /= np.linalg.norm(fwd) + 1e-8
    right = np.cross(fwd, np.array([0.0, 1.0, 0.0], dtype=np.float32))
    right /= np.linalg.norm(right) + 1e-8
    up = np.cross(right, fwd)

    rel = pts_xyz - cam
    cx = rel @ right
    cy = rel @ up
    cz = rel @ fwd

    valid = cz > 0.3
    if not np.any(valid):
        return
    cx, cy, cz, rgb = cx[valid], cy[valid], cz[valid], pts_rgb[valid]
    sz = pts_size[valid] if pts_size is not None else np.ones(cx.shape[0], dtype=np.float32)

    f = (OUT_H * 0.5) / math.tan(math.radians(fov_deg) * 0.5)
    sx = np.round(OUT_W * 0.5 + (cx / cz) * f).astype(np.int32)
    sy = np.round(OUT_H * 0.5 - (cy / cz) * f).astype(np.int32)

    pad = max(3, solid_radius + 1)
    inside = (sx >= pad) & (sx < OUT_W - pad) & (sy >= pad) & (sy < OUT_H - pad)
    if not np.any(inside):
        return
    sx, sy, cz, rgb, sz = sx[inside], sy[inside], cz[inside], rgb[inside], sz[inside]

    if additive:
        np.add.at(glow, (sy, sx), rgb * 0.85)
        big = sz > 1.25
        if np.any(big):
            bx, by, br = sx[big], sy[big], rgb[big] * 0.42
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                np.add.at(glow, (by + dy, bx + dx), br)
        huge = sz > 1.9
        if np.any(huge):
            hx, hy, hr = sx[huge], sy[huge], rgb[huge] * 0.24
            for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1), (2, 0), (-2, 0), (0, 2), (0, -2)):
                np.add.at(glow, (hy + dy, hx + dx), hr)
        return

    # Painter's sort back->front for crisp occlusion & velvety solid coverage
    order = np.argsort(-cz)
    sx, sy, rgb, sz = sx[order], sy[order], rgb[order], sz[order]

    # Dense gap-free soft square/cross footprint!
    if solid_radius >= 2:
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                w = 1.0 if (dx == 0 and dy == 0) else (0.94 if abs(dx) + abs(dy) == 1 else 0.78)
                canvas[sy + dy, sx + dx] = rgb * w
        # Extra 2px fill for foreground rich elements
        extra = sz > 1.6
        if np.any(extra):
            ex, ey, er = sx[extra], sy[extra], rgb[extra] * 0.82
            canvas[ey + 2, ex] = er
            canvas[ey - 2, ex] = er
            canvas[ey, ex + 2] = er
            canvas[ey, ex - 2] = er
    elif solid_radius == 1:
        canvas[sy, sx] = rgb
        canvas[sy, sx + 1] = rgb * 0.96
        canvas[sy + 1, sx] = rgb * 0.96
        canvas[sy + 1, sx + 1] = rgb * 0.90
    else:
        canvas[sy, sx] = rgb

    # Crisp subtle @kodakku.ascii micro-letter texture overlay
    if glyph_step > 0:
        picks = np.arange(0, sx.size, glyph_step)
        if picks.size > 1800:
            picks = picks[:: max(1, picks.size // 1800)]
        for i in picks:
            px, py = int(sx[i]) - CH_W // 2, int(sy[i]) - CH_H // 2
            if 0 <= px < OUT_W - CH_W and 0 <= py < OUT_H - CH_H:
                g = GLYPHS[(i + glyph_seed) % len(CHARS)]
                patch = canvas[py : py + CH_H, px : px + CH_W]
                canvas[py : py + CH_H, px : px + CH_W] = np.clip(
                    np.maximum(patch, g[:, :, None] * np.minimum(255.0, rgb[i] * 1.18)), 0, 255
                )


def finalize(canvas, glow, bloom_sigma=4.2, bloom_amt=0.42):
    # Subtle micro-grain warmth matching Aladdin (Page 5) velvety finish!
    comb = np.clip(canvas + glow, 0.0, 255.0)
    bloom_src = glow + np.maximum(comb - 135.0, 0.0) * 0.55
    b1 = cv2.GaussianBlur(bloom_src, (0, 0), sigmaX=bloom_sigma, sigmaY=bloom_sigma)
    b2 = cv2.GaussianBlur(bloom_src, (0, 0), sigmaX=bloom_sigma * 2.4, sigmaY=bloom_sigma * 2.4)
    out = np.clip(comb + b1 * bloom_amt + b2 * (bloom_amt * 0.35), 0.0, 255.0)
    return out.astype(np.uint8)


# ---------------------------------------------------------------------------
# LUSH, SOLID, ORNATE OPEN ANTIQUE 3D BOOK (MATCHING PAGE 5 ALADDIN!)
# ---------------------------------------------------------------------------
def build_ornate_book(seed=42, leather=(96, 20, 38), gold=(242, 192, 72), page=(224, 204, 162), bounce_center=True):
    rng = np.random.default_rng(seed)
    width, depth = 2.38, 2.58
    pts_list, rgb_list, sz_list = [], [], []

    # Thick deep leather outer cover boards + carved gold corner hardware
    for side in (-1, 1):
        us, vs = np.meshgrid(np.linspace(0, 1, 96), np.linspace(0, 1, 102))
        u, v = us.ravel(), vs.ravel()
        x = (0.01 + u * width) * side
        z = (v - 0.5) * depth
        y = np.full_like(x, 0.01)
        border = np.minimum(np.minimum(1 - u, np.minimum(v, 1 - v)), u + 0.15)
        is_gold = (border < 0.036) | ((border > 0.055) & (border < 0.072))
        is_corner = (u > 0.84) & ((v < 0.14) | (v > 0.86))
        pebble = 0.82 + 0.30 * rng.random(u.size)
        col = np.tile(np.array(leather, dtype=np.float32), (u.size, 1))
        col[is_gold | is_corner] = np.array(gold, dtype=np.float32) * 1.05
        col *= pebble[:, None]
        pts_list.append(np.stack([x, y, z], axis=1))
        rgb_list.append(col)
        sz_list.append(np.full(u.size, 1.5))

    # Plush arched open parchment pages (ULTRA DENSE — ZERO BLACK GAPS!)
    for side in (-1, 1):
        pw, pd = width - 0.16, depth - 0.24
        us, vs = np.meshgrid(np.linspace(0, 1, 128), np.linspace(0, 1, 136))
        u, v = us.ravel(), vs.ravel()
        arch = np.sin(np.power(u, 0.84) * math.pi * 0.94) * 0.20
        x = (0.03 + u * pw) * side
        z = (v - 0.5) * pd
        y = 0.24 + arch

        # Rich antique shading: deep warm spine gutter + golden glow pool under centerpiece!
        gutter = np.clip(u / 0.10, 0.28, 1.0)
        arch_lit = 0.62 + 0.38 * np.sin(u * math.pi)
        dist_center = np.sqrt((x * 0.68) ** 2 + (z * 0.85) ** 2)
        bounce = (0.34 * np.exp(-(dist_center ** 2) / 1.85)) if bounce_center else 0.0

        # Delicate fine antique serif manuscript lines
        in_margin = (u < 0.10) | (u > 0.90) | (v < 0.09) | (v > 0.91)
        is_text = (~in_margin) & (np.sin(v * math.pi * 36.0) > 0.28) & (np.sin(u * 29.0 + np.floor(v * 36.0) * 1.9) > -0.35)
        is_orn = ((np.abs(u - 0.93) < 0.012) | ((u > 0.07) & (u < 0.93) & ((np.abs(v - 0.06) < 0.011) | (np.abs(v - 0.94) < 0.011))))

        pcol = np.tile(np.array(page, dtype=np.float32), (u.size, 1))
        tex = 0.90 + 0.16 * rng.random(u.size)
        col = pcol * ((arch_lit * gutter) * tex)[:, None]
        col += np.array([255.0, 198.0, 88.0]) * bounce[:, None]
        col[is_text] *= 0.42
        col[is_orn] = np.array(gold, dtype=np.float32) * (0.98 * gutter[is_orn, None])

        pts_list.append(np.stack([x, y, z], axis=1))
        rgb_list.append(np.clip(col, 0, 255))
        sz_list.append(np.full(u.size, 1.35))

        # Thick stacked gilded page block sides (front/back/outer)
        for ly in np.linspace(0.02, 0.23, 14):
            sh = 0.65 + 0.35 * math.sin(ly * 58.0)
            # Outer side
            zz = np.linspace(-pd * 0.5, pd * 0.5, 110)
            pts_list.append(np.stack([np.full_like(zz, (0.03 + pw) * side), np.full_like(zz, ly), zz], axis=1))
            rgb_list.append(np.tile(np.array(gold, dtype=np.float32) * sh, (zz.size, 1)))
            sz_list.append(np.full(zz.size, 1.3))
            # Front & back edges
            for sgn_z in (-1, 1):
                uu = np.linspace(0, 1, 96)
                ea = np.sin(np.power(uu, 0.84) * math.pi * 0.94) * 0.20 * (ly / 0.23)
                pts_list.append(np.stack([(0.03 + uu * pw) * side, np.full_like(uu, ly) + ea, np.full_like(uu, sgn_z * pd * 0.5)], axis=1))
                rgb_list.append(np.tile(np.array(gold, dtype=np.float32) * (sh * 0.95), (uu.size, 1)))
                sz_list.append(np.full(uu.size, 1.3))

    # Raised sculpted golden spine ribs
    for rz in (-0.98, -0.49, 0.0, 0.49, 0.98):
        a = np.linspace(0, math.pi, 52)
        pts_list.append(np.stack([np.cos(a) * 0.08, np.sin(a) * 0.14 + 0.11, np.full_like(a, rz)], axis=1))
        rgb_list.append(np.tile(np.array([255.0, 224.0, 118.0]), (a.size, 1)))
        sz_list.append(np.full(a.size, 1.65))

    return np.vstack(pts_list).astype(np.float32), np.vstack(rgb_list).astype(np.float32), np.concatenate(sz_list).astype(np.float32)


# ---------------------------------------------------------------------------
# PAGE 1: MASTERPIECE SNOW GLOBE + LIVE WALTZING COUPLE + CANDLES + BOOK
# ---------------------------------------------------------------------------
def build_p1_masterpiece():
    rng = np.random.default_rng(1001)
    # 1) Sculpted 3-tier golden pedestal with ruby velvet band & jewel cabochons
    prof = [
        (1.16, 0.36), (1.22, 0.44), (1.08, 0.51), (1.04, 0.59),
        (0.96, 0.65), (0.96, 0.78), (0.89, 0.83), (0.82, 0.92), (0.78, 1.00), (0.0, 1.00),
    ]
    pp, pc = [], []
    for k in range(len(prof) - 1):
        r0, y0 = prof[k]; r1, y1 = prof[k + 1]
        is_velvet = (k == 4 or k == 5)
        for st in np.linspace(0, 1, 20):
            r = r0 + (r1 - r0) * st; y = y0 + (y1 - y0) * st
            n = max(24, int(r * 165))
            a = np.linspace(0, 2 * math.pi, n, endpoint=False)
            # Rich molten gold metallic specular gradient!
            spec = np.power(np.maximum(0.0, np.sin(a - 0.35)), 4.0) * 0.65
            lit = 0.42 + 0.52 * np.maximum(0.0, np.sin(a + 0.2)) + spec
            base_c = np.array([138.0, 18.0, 42.0]) if is_velvet else np.array([248.0, 196.0, 68.0])
            col = np.clip(base_c * lit[:, None] + spec[:, None] * np.array([255, 245, 200]) * (0.0 if is_velvet else 0.55), 0, 255)
            pp.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
            pc.append(col)
    # Pearl gold bead trims & ruby diamonds inlaid in velvet band!
    for by, br, cnt in ((0.44, 1.23, 44), (0.79, 0.92, 36)):
        a = np.linspace(0, 2 * math.pi, cnt, endpoint=False)
        pp.append(np.stack([np.cos(a) * br, np.full_like(a, by), np.sin(a) * br], axis=1))
        pc.append(np.tile(np.array([255.0, 236.0, 152.0]), (cnt, 1)))
    for k in range(12):
        a = k * (2 * math.pi / 12)
        pp.append([[math.cos(a) * 0.98, 0.715, math.sin(a) * 0.98]])
        pc.append([[255.0, 68.0, 96.0]])
    ped_pts = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in pp])
    ped_rgb = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in pc])

    # 2) Twin Baroque brass candlesticks with smooth beeswax pillars & drips!
    cp, cc, flames = [], [], []
    for sx in (-1.72, 1.72):
        prof_c = [(0.38, 0.38), (0.32, 0.46), (0.16, 0.58), (0.10, 0.76), (0.16, 0.94), (0.21, 1.04), (0.11, 1.08), (0.11, 1.80)]
        for k in range(len(prof_c) - 1):
            r0, y0 = prof_c[k]; r1, y1 = prof_c[k + 1]
            is_wax = (k >= 6)
            for st in np.linspace(0, 1, 56 if is_wax else 24):
                r = r0 + (r1 - r0) * st; y = y0 + (y1 - y0) * st
                a = np.linspace(0, 2 * math.pi, 52, endpoint=False)
                spec = np.power(np.maximum(0.0, np.sin(a - 0.3)), 3.0) * 0.45
                lit = 0.52 + 0.48 * np.maximum(0.0, np.sin(a + 0.3)) + (0.0 if is_wax else spec)
                bc = np.array([252.0, 240.0, 210.0]) if is_wax else np.array([246.0, 194.0, 68.0])
                cp.append(np.stack([sx + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
                cc.append(np.clip(bc * lit[:, None], 0, 255))
        # Melted wax drips along top lip
        for da in (0.3, 1.1, 2.2, 3.0):
            dl = np.linspace(0, 0.16 + 0.08 * math.sin(da), 14)
            cp.append(np.stack([sx + np.full_like(dl, math.cos(da) * 0.116), 1.80 - dl, np.full_like(dl, math.sin(da) * 0.116)], axis=1))
            cc.append(np.tile(np.array([255.0, 244.0, 218.0]), (dl.size, 1)))
        flames.append(np.array([sx, 1.85, 0.0]))
    cnd_pts = np.vstack(cp).astype(np.float32)
    cnd_rgb = np.vstack(cc).astype(np.float32)

    # 3) Crystal Fresnel Snow Globe (center y=2.24, R=1.28)
    u = rng.random(18000) * 2 * math.pi
    v = np.arccos(2 * rng.random(18000) - 1)
    nx, ny, nz = np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)
    rim = np.power(1.0 - np.abs(nz), 2.1)
    keep = (ny > -0.78) & (rim > 0.16)
    nx, ny, nz, rim = nx[keep], ny[keep], nz[keep], rim[keep]
    # Dual warm candle reflections on left & right + lavender-blue winter dome highlight top!
    warm_ref = np.exp(-(((np.abs(nx) - 0.72) ** 2 + (ny - 0.12) ** 2) / 0.14))
    gl_pts = np.stack([nx * 1.28, 2.24 + ny * 1.28, nz * 1.28], axis=1).astype(np.float32)
    gl_rgb = np.stack([
        175 + 80 * warm_ref + 65 * rim * np.maximum(0, ny),
        142 + 78 * warm_ref + 60 * rim,
        238 - 40 * warm_ref + 18 * rim,
    ], axis=1) * (rim[:, None] * 0.92 + warm_ref[:, None] * 0.35)
    gl_rgb = np.clip(gl_rgb, 0, 255).astype(np.float32)

    # 4) Richly Sculpted SOLID Waltzing Couple (rotating & swaying live!)
    qp, qc = [], []
    # Lady sweeping pleated blush-pink & ivory satin gown with golden lace hem!
    for t in np.linspace(0, 1, 78):
        r = 0.48 * math.pow(1 - t, 0.70) + 0.07
        y = 1.02 + t * 0.90
        a = np.linspace(0, 2 * math.pi, max(28, int(r * 165)), endpoint=False)
        pleat = 1.0 + 0.065 * np.cos(a * 14) * (1 - t)
        lit = 0.62 + 0.44 * np.maximum(0.0, np.sin(a + 0.4) * 0.65 + 0.35)
        is_gold_hem = t < 0.055
        is_sash = abs(t - 0.88) < 0.045
        if is_gold_hem:
            col = np.array([252.0, 214.0, 108.0]) * lit[:, None]
        elif is_sash:
            col = np.array([235.0, 178.0, 96.0]) * lit[:, None]
        else:
            col = np.array([255.0, 182.0 + t * 46.0, 208.0 + t * 32.0]) * lit[:, None]
        qp.append(np.stack([0.14 + np.cos(a) * r * pleat, np.full_like(a, y), np.sin(a) * r * pleat], axis=1))
        qc.append(np.clip(col, 0, 255))
    # Lady bodice, pearl necklace, sculpted face, dark hair bun + golden tiara!
    for t in np.linspace(0, 1, 24):
        y = 1.90 + t * 0.16; r = 0.12 - t * 0.02
        a = np.linspace(0, 2 * math.pi, 32, endpoint=False)
        qp.append(np.stack([0.13 + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r * 0.82], axis=1))
        qc.append(np.tile(np.array([255.0, 218.0, 224.0]), (32, 1)))
    for _ in range(950):
        u, v = rng.random() * 2 * math.pi, math.acos(2 * rng.random() - 1)
        is_hair = (math.cos(v) > 0.22) or (math.cos(u) > 0.35)
        qp.append([[0.12 + math.sin(v) * math.cos(u) * 0.115, 2.15 + math.cos(v) * 0.125, math.sin(v) * math.sin(u) * 0.105]])
        qc.append([[72, 42, 28] if is_hair else [255, 214, 186]])
    # Tiny golden tiara sparkle
    ta = np.linspace(-1.0, 1.0, 18)
    qp.append(np.stack([0.12 + np.sin(ta) * 0.09, 2.27 + np.cos(ta * 3) * 0.02, np.full_like(ta, 0.08)], axis=1))
    qc.append(np.tile(np.array([255.0, 226.0, 128.0]), (ta.size, 1)))

    # Gentleman tailored dark navy-charcoal tuxedo, white shirt front, lapels, tie & head!
    for t in np.linspace(0, 1, 76):
        y = 1.02 + t * 1.06
        r = 0.15 if t < 0.54 else 0.205 * (1 - (t - 0.54) * 0.32)
        a = np.linspace(0, 2 * math.pi, 44, endpoint=False)
        is_shirt = (t > 0.68) & (np.sin(a) > 0.60)
        is_gold_btn = (t > 0.50) & (t < 0.68) & (np.abs(np.cos(a)) < 0.12) & (np.sin(a) > 0)
        lit = 0.58 + 0.52 * np.maximum(0.0, np.sin(a + 0.3))
        col = np.array([56.0, 62.0, 88.0]) * lit[:, None]
        col[is_shirt] = np.array([252.0, 248.0, 240.0])
        col[is_gold_btn] = np.array([250.0, 206.0, 88.0])
        qp.append(np.stack([-0.19 + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r * 0.85], axis=1))
        qc.append(np.clip(col, 0, 255))
    for _ in range(950):
        u, v = rng.random() * 2 * math.pi, math.acos(2 * rng.random() - 1)
        is_hair = (math.cos(v) > 0.16) or (math.cos(u) < -0.32)
        qp.append([[-0.17 + math.sin(v) * math.cos(u) * 0.12, 2.26 + math.cos(v) * 0.13, math.sin(v) * math.sin(u) * 0.11]])
        qc.append([[44, 30, 24] if is_hair else [250, 208, 178]])
    # Joined waltzing arms
    at = np.linspace(0, 1, 44)
    qp.append(np.stack([-0.10 + at * 0.25, 1.82 + np.sin(at * math.pi) * 0.09, np.full_like(at, 0.16)], axis=1))
    qc.append(np.tile(np.array([252.0, 212.0, 188.0]), (at.size, 1)))
    cpl_pts = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in qp])
    cpl_rgb = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in qc])

    # Snowflakes inside globe
    n_s = 540
    snow = (
        rng.random(n_s) * 2 * math.pi,
        0.24 + np.power(rng.random(n_s), 0.65) * 0.94,
        1.10 + rng.random(n_s) * 2.15,
        0.22 + rng.random(n_s) * 0.34,
        (0.35 + rng.random(n_s) * 0.72) * rng.choice([-1, 1], n_s),
    )
    return ped_pts, ped_rgb, cnd_pts, cnd_rgb, flames, gl_pts, gl_rgb, cpl_pts, cpl_rgb, snow


def render_p1(t, book, a, cam=(0.0, 2.62, 7.65), tgt=(0.0, 1.72, 0.0)):
    ped_p, ped_c, cnd_p, cnd_c, flames, gl_p, gl_c, cpl_p, cpl_c, snow = a
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    rev_b = min(1.0, max(0.0, t / 1.4))
    splat_3d(canvas, glow, book[0], book[1] * rev_b, book[2], cam, tgt, solid_radius=2, glyph_step=44, glyph_seed=int(t * 2))

    rev_p = min(1.0, max(0.0, (t - 0.7) / 1.2))
    if rev_p > 0:
        pp = ped_p.copy(); pp[:, 1] -= (1 - rev_p) * 0.55
        splat_3d(canvas, glow, pp, ped_c * rev_p, np.full(pp.shape[0], 1.75), cam, tgt, solid_radius=2)

    rev_c = min(1.0, max(0.0, (t - 1.1) / 1.2))
    if rev_c > 0:
        cp = cnd_p.copy(); cp[:, 1] -= (1 - rev_c) * 0.45
        splat_3d(canvas, glow, cp, cnd_c * rev_c, np.full(cp.shape[0], 1.65), cam, tgt, solid_radius=2)
        for fp in flames:
            fy = np.linspace(0, 0.42, 85)
            sway = math.sin(t * 7.2 + fp[0]) * 0.045 * (fy / 0.42)
            fx = fp[0] + sway + np.sin(fy * 26 + t * 11) * 0.012
            fcol = np.stack([np.full_like(fy, 255), 242 - fy * 280, 158 - fy * 340], axis=1)
            splat_3d(canvas, glow, np.stack([fx, fp[1] + fy, np.zeros_like(fy)], axis=1), np.clip(fcol * rev_c, 0, 255), np.full_like(fy, 2.5), cam, tgt, additive=True)

    rev_g = min(1.0, max(0.0, (t - 1.6) / 1.4))
    if rev_g > 0:
        waltz = t * 1.10
        cp_r = rot_y(cpl_p, waltz)
        cp_r[:, 1] += math.sin(t * 3.2) * 0.032 - (1 - rev_g) * 0.45
        splat_3d(canvas, glow, cp_r, cpl_c * rev_g, np.full(cp_r.shape[0], 1.75), cam, tgt, solid_radius=2, glyph_step=36, glyph_seed=int(t * 3))
        splat_3d(canvas, glow, gl_p, gl_c * rev_g, np.full(gl_p.shape[0], 1.3), cam, tgt, additive=True)

        sa, sr, sy0, sspd, ssw = snow
        sy = 1.10 + ((sy0 - 1.10 - t * sspd) % 2.15)
        dy = sy - 2.24
        max_r = np.sqrt(np.maximum(0.02, 1.18 ** 2 - dy ** 2))
        rr = np.minimum(sr, max_r * 0.94)
        aa = sa + t * ssw
        sp = np.stack([np.cos(aa) * rr, sy, np.sin(aa) * rr], axis=1)
        splat_3d(canvas, glow, sp, np.full((sp.shape[0], 3), [230.0 * rev_g, 242.0 * rev_g, 255.0 * rev_g]), np.full(sp.shape[0], 1.6), cam, tgt, additive=True)

    return finalize(canvas, glow, bloom_sigma=4.2, bloom_amt=0.44)


# ---------------------------------------------------------------------------
# PAGE 2: MASTERPIECE SPINNING ROYAL HORSE CAROUSEL + BOOK
# ---------------------------------------------------------------------------
def build_p2_masterpiece():
    rng = np.random.default_rng(2002)
    pts, rgb = [], []

    # Stepped circular golden & burgundy platform
    for y, r, col in ((0.44, 1.62, [122, 22, 70]), (0.52, 1.58, [246, 196, 68]), (0.62, 1.54, [248, 236, 210]), (0.67, 1.56, [246, 196, 68])):
        for dy in (-0.02, 0.0, 0.02):
            a = np.linspace(0, 2 * math.pi, 260, endpoint=False)
            pts.append(np.stack([np.cos(a) * r, np.full_like(a, y + dy), np.sin(a) * r], axis=1))
            rgb.append(np.tile(np.array(col, dtype=np.float32), (260, 1)))
    rr = np.sqrt(rng.random(4200)) * 1.52
    aa = rng.random(4200) * 2 * math.pi
    pts.append(np.stack([np.cos(aa) * rr, np.full_like(rr, 0.66), np.sin(aa) * rr], axis=1))
    rgb.append(np.tile(np.array([238, 218, 192], dtype=np.float32), (4200, 1)))

    # Solid central mirrored golden column + vertical spiral warm lights
    for y in np.linspace(0.66, 2.34, 58):
        a = np.linspace(0, 2 * math.pi, 68, endpoint=False)
        spec = np.power(np.maximum(0, np.sin(a - 0.3)), 3.0) * 0.5
        lit = 0.52 + 0.48 * np.maximum(0, np.sin(a + 0.3)) + spec
        pts.append(np.stack([np.cos(a) * 0.38, np.full_like(a, y), np.sin(a) * 0.38], axis=1))
        rgb.append(np.clip(np.array([248, 196, 76], dtype=np.float32) * lit[:, None], 0, 255))

    # Solid lush crimson & ivory striped conical canopy!
    for t in np.linspace(0, 1, 78):
        r = 1.62 * (1 - t) + 0.05
        y = 2.38 + t * 0.96
        n = max(32, int(r * 210))
        a = np.linspace(0, 2 * math.pi, n, endpoint=False)
        stripe = (np.floor((a / (2 * math.pi)) * 12) % 2) == 0
        lit = 0.68 + 0.38 * np.maximum(0, np.sin(a + 0.4))
        col = np.where(stripe[:, None], np.array([228.0, 52.0, 92.0]), np.array([252.0, 240.0, 224.0])) * lit[:, None]
        pts.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
        rgb.append(np.clip(col, 0, 255))

    # Ornate scalloped purple-and-gold canopy valance arches + ruby finial!
    for k in range(12):
        ac = k * (2 * math.pi / 12)
        da = np.linspace(-math.pi / 12, math.pi / 12, 32)
        aa_s = ac + da
        yy = 2.16 + np.cos(da * 6) * 0.22
        pts.append(np.stack([np.cos(aa_s) * 1.62, yy, np.sin(aa_s) * 1.62], axis=1))
        rgb.append(np.tile(np.array([178, 66, 188], dtype=np.float32), (32, 1)))
        pts.append(np.stack([np.cos(aa_s) * 1.63, yy + 0.05, np.sin(aa_s) * 1.63], axis=1))
        rgb.append(np.tile(np.array([252, 206, 78], dtype=np.float32), (32, 1)))
    ft = np.linspace(0, 0.56, 36)
    for ox in (-0.02, 0.0, 0.02):
        pts.append(np.stack([np.full_like(ft, ox), 3.34 + ft, np.zeros_like(ft)], axis=1))
        rgb.append(np.where((ft > 0.36)[:, None], np.array([255, 58, 76]), np.array([252, 208, 86])))
    base_pts, base_rgb = np.vstack(pts).astype(np.float32), np.vstack(rgb).astype(np.float32)

    # 6 SOLID, richly sculpted prancing horses!
    horses = []
    saddles = ([228, 48, 90], [168, 64, 198], [46, 154, 198], [246, 178, 48], [228, 48, 90], [168, 64, 198])
    for hi in range(6):
        ang = hi * (2 * math.pi / 6)
        hx, hz = math.cos(ang) * 1.08, math.sin(ang) * 1.08
        tx, tz = -math.sin(ang), math.cos(ang)
        rx_n, rz_n = math.cos(ang), math.sin(ang)
        py = np.linspace(0.66, 2.34, 52)
        pole_p = np.stack([np.full_like(py, hx), py, np.full_like(py, hz)], axis=1).astype(np.float32)
        pole_c = np.tile(np.array([250, 206, 92], dtype=np.float32), (py.size, 1))
        hp, hc = [], []
        # Full lush barrel torso + rich saddle blanket
        for u in np.linspace(-0.26, 0.26, 36):
            pr = 0.13 * math.sqrt(max(0.06, 1 - (u / 0.29) ** 2))
            for v in np.linspace(0, 2 * math.pi, 22, endpoint=False):
                hp.append([hx + tx * u + rx_n * math.cos(v) * pr * 0.80, 1.42 + math.sin(v) * pr, hz + tz * u + rz_n * math.cos(v) * pr * 0.80])
                hc.append(saddles[hi] if abs(u) < 0.11 and math.sin(v) > -0.15 else [254, 248, 240])
        # Full arched neck + sculpted head + snout + mane
        for s in np.linspace(0, 1, 22):
            nx = 0.18 + s * 0.14; ny = 1.46 + math.sin(s * math.pi * 0.65) * 0.34
            nr = 0.08 * (1 - s * 0.28)
            for v in np.linspace(0, 2 * math.pi, 14, endpoint=False):
                hp.append([hx + tx * nx + rx_n * math.cos(v) * nr * 0.65, ny + math.sin(v) * nr, hz + tz * nx + rz_n * math.cos(v) * nr * 0.65])
                hc.append(saddles[hi] if math.cos(v) < -0.45 else [254, 248, 240])
        for s in np.linspace(0, 1, 14):
            for dv in (-0.04, -0.02, 0.0, 0.02, 0.04):
                hp.append([hx + tx * (0.31 + s * 0.14), 1.72 - s * 0.07 + dv, hz + tz * (0.31 + s * 0.14)])
                hc.append([254, 248, 240])
        # Full flowing tail
        for s in np.linspace(0, 1, 20):
            for off in (-0.03, 0.0, 0.03):
                hp.append([hx + tx * (-0.26 - s * 0.17), 1.44 - s * s * 0.30 + off, hz + tz * (-0.26 - s * 0.17)])
                hc.append(saddles[hi])
        # Thick prancing bent legs
        for lp in (((0.18, 1.32), (0.30, 1.15), (0.24, 0.96)), ((0.14, 1.32), (0.20, 1.13), (0.12, 0.98)), ((-0.18, 1.32), (-0.30, 1.12), (-0.34, 0.96)), ((-0.14, 1.32), (-0.20, 1.13), (-0.18, 0.98))):
            for k in range(2):
                for s in np.linspace(0, 1, 12):
                    lx = lp[k][0] + (lp[k + 1][0] - lp[k][0]) * s; ly = lp[k][1] + (lp[k + 1][1] - lp[k][1]) * s
                    for w in (-0.015, 0.0, 0.015):
                        hp.append([hx + tx * (lx + w), ly, hz + tz * (lx + w)])
                        hc.append([250, 242, 232])
        horses.append((pole_p, pole_c, np.asarray(hp, dtype=np.float32), np.asarray(hc, dtype=np.float32), hi * 1.05))
    return base_pts, base_rgb, horses


def render_p2(t, book, a, cam=(0.0, 2.75, 8.15), tgt=(0.0, 1.72, 0.0)):
    base_p, base_c, horses = a
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    rev_b = min(1.0, max(0.0, t / 1.4))
    splat_3d(canvas, glow, book[0], book[1] * rev_b, book[2], cam, tgt, solid_radius=2, glyph_step=44, glyph_seed=int(t * 2))

    rev = min(1.0, max(0.0, (t - 0.8) / 1.4))
    if rev > 0:
        spin = t * 0.90
        bp = rot_y(base_p, spin); bp[:, 1] -= (1 - rev) * 0.65
        splat_3d(canvas, glow, bp, base_c * rev, np.full(bp.shape[0], 1.75), cam, tgt, solid_radius=2, glyph_step=52, glyph_seed=int(t * 3))
        for pp, pc, hp, hc, ph in horses:
            pr = rot_y(pp, spin); pr[:, 1] -= (1 - rev) * 0.65
            splat_3d(canvas, glow, pr, pc * rev, np.full(pr.shape[0], 1.65), cam, tgt, solid_radius=2)
            hr = rot_y(hp, spin); hr[:, 1] += math.sin(t * 2.8 + ph) * 0.14 - (1 - rev) * 0.65
            splat_3d(canvas, glow, hr, hc * rev, np.full(hr.shape[0], 1.85), cam, tgt, solid_radius=2)
        # Sparkling golden marquee bulbs around canopy rim!
        ba = np.linspace(0, 2 * math.pi, 24, endpoint=False) + spin
        bulb_p = np.stack([np.cos(ba) * 1.64, np.full_like(ba, 2.38 - (1 - rev) * 0.65), np.sin(ba) * 1.64], axis=1)
        tw = 0.65 + 0.35 * np.sin(t * 5.2 + np.arange(24) * 1.1)
        splat_3d(canvas, glow, bulb_p, np.array([255, 224, 128]) * (tw[:, None] * rev), np.full(24, 2.3), cam, tgt, additive=True)

    return finalize(canvas, glow, bloom_sigma=3.8, bloom_amt=0.40)


# ---------------------------------------------------------------------------
# PAGES 3 & 4: ULTRA-DENSE SOLID SHADED PARTICLE+ASCII HOLOGRAM + OPEN BOOK
# ---------------------------------------------------------------------------
def build_p3_masterpiece():
    im = cv2.cvtColor(cv2.imread(SRC_P3), cv2.COLOR_BGR2RGB)
    # Full lush continuous portrait right above the open book!
    cols, rows = 260, 380
    sm = cv2.resize(im, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)
    lum = 0.299 * sm[:, :, 0] + 0.587 * sm[:, :, 1] + 0.114 * sm[:, :, 2]
    vivid = np.clip(lum[:, :, None] + (sm - lum[:, :, None]) * 1.48, 0, 255)
    vivid = np.clip(np.power(vivid / 255.0, 0.86) * 255.0 * 1.24, 0, 255)
    us, vs = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
    keep = lum > 6
    u, v = us[keep], vs[keep]
    x = (u - 0.5) * 2.85
    y = 0.54 + (1 - v) * 3.95
    z = (lum[keep] / 255.0) * 0.22 - 0.06
    return np.stack([x, y, z], axis=1).astype(np.float32), vivid[keep].astype(np.float32), np.full(x.size, 1.5, dtype=np.float32), (u, v)


def render_p3(t, book, cloud, cam=(0.0, 2.62, 7.65), tgt=(0.0, 1.98, 0.0)):
    pts, rgb, sz, (u, v) = cloud
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    rev_b = min(1.0, max(0.0, t / 1.4))
    splat_3d(canvas, glow, book[0], book[1] * rev_b, book[2], cam, tgt, solid_radius=1, glyph_step=34, glyph_seed=int(t * 2))

    rev = min(1.0, max(0.0, (t - 0.7) / 1.6))
    if rev > 0:
        c = rgb.copy()
        wmask = (v > 0.54) & (v < 0.76)
        c[wmask] = np.clip(c[wmask] * (0.88 + 0.24 * np.sin(v[wmask] * 115 - t * 5.0 + u[wmask] * 26))[:, None], 0, 255)
        pp = rot_y(pts, math.sin(t * 0.42) * 0.05)
        pp[:, 1] -= (1 - rev) * 0.45
        splat_3d(canvas, glow, pp, c * rev, sz, cam, tgt, solid_radius=2, glyph_step=58, glyph_seed=int(t * 2))
        rng = np.random.default_rng(77)
        sx = (rng.random(58) - 0.5) * 4.2; sy = 2.6 + rng.random(58) * 1.9; szz = np.full(58, -0.25)
        tw = 0.5 + 0.5 * np.sin(t * 3.5 + np.arange(58) * 0.8)
        splat_3d(canvas, glow, np.stack([sx, sy, szz], axis=1), np.array([224, 238, 255]) * (tw[:, None] * rev), np.full(58, 1.9), cam, tgt, additive=True)

    return finalize(canvas, glow, bloom_sigma=3.4, bloom_amt=0.38)


def render_p4(rgb_frame, t, book, cam=(0.0, 2.62, 7.65), tgt=(0.0, 1.98, 0.0)):
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    rev_b = min(1.0, max(0.0, t / 1.2))
    splat_3d(canvas, glow, book[0], book[1] * rev_b, book[2], cam, tgt, solid_radius=1, glyph_step=34, glyph_seed=int(t * 2))

    rev = min(1.0, max(0.0, (t - 0.4) / 1.0))
    if rev > 0:
        cols, rows = 230, 355
        sm = cv2.resize(rgb_frame, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)
        lum = 0.299 * sm[:, :, 0] + 0.587 * sm[:, :, 1] + 0.114 * sm[:, :, 2]
        vivid = np.clip(lum[:, :, None] + (sm - lum[:, :, None]) * 1.38, 0, 255)
        us, vs = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
        keep = lum > 10
        u, v = us[keep], vs[keep]
        x = (u - 0.5) * 2.68; y = 0.54 + (1 - v) * 3.92 - (1 - rev) * 0.3; z = (lum[keep] / 255.0) * 0.10
        splat_3d(canvas, glow, np.stack([x, y, z], axis=1), vivid[keep] * rev, np.full(x.size, 1.5), cam, tgt, solid_radius=2, glyph_step=70, glyph_seed=int(t * 2))

    return finalize(canvas, glow, bloom_sigma=2.6, bloom_amt=0.28)


def open_writer(out_path, audio_src, duration=None, fps=FPS, crf=22):
    cmd = [
        FFMPEG, "-y", "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}", "-r", str(fps), "-i", "-",
    ]
    if audio_src and os.path.exists(audio_src):
        cmd += ["-i", audio_src, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "128k"]
        cmd += ["-t", f"{duration:.2f}"] if duration else ["-shortest"]
    cmd += [
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1",
        "-preset", "medium", "-crf", str(crf), "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", out_path,
    ]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)


def run_previews():
    pdir = r"C:\Users\user\.gemini\antigravity\brain\1866a323-1f26-4895-9ebf-af5155461eab\scratch"
    os.makedirs(pdir, exist_ok=True)
    cv2.imwrite(os.path.join(pdir, "master_p1.png"), cv2.cvtColor(render_p1(5.0, build_ornate_book(11, (108, 22, 42)), build_p1_masterpiece()), cv2.COLOR_RGB2BGR))
    cv2.imwrite(os.path.join(pdir, "master_p2.png"), cv2.cvtColor(render_p2(5.0, build_ornate_book(22, (94, 24, 78)), build_p2_masterpiece()), cv2.COLOR_RGB2BGR))
    cv2.imwrite(os.path.join(pdir, "master_p3.png"), cv2.cvtColor(render_p3(5.0, build_ornate_book(33, (22, 48, 114)), build_p3_masterpiece()), cv2.COLOR_RGB2BGR))
    cap = cv2.VideoCapture(SRC_P4); cap.set(cv2.CAP_PROP_POS_FRAMES, 110); _, f4 = cap.read(); cap.release()
    cv2.imwrite(os.path.join(pdir, "master_p4.png"), cv2.cvtColor(render_p4(cv2.cvtColor(f4, cv2.COLOR_BGR2RGB), 5.0, build_ornate_book(44, (104, 22, 32))), cv2.COLOR_RGB2BGR))
    print("Saved 4 masterpiece preview PNGs!", flush=True)


def run_all():
    os.makedirs(OUT_DIR, exist_ok=True)
    dur = 16.0

    for name, audio, b_col, builder, renderer, seed in (
        ("page1_py.mp4", AUDIO_P1, (108, 22, 42), build_p1_masterpiece, render_p1, 11),
        ("page2_py.mp4", AUDIO_P2, (94, 24, 78), build_p2_masterpiece, render_p2, 22),
        ("page3_py.mp4", AUDIO_P3, (22, 48, 114), build_p3_masterpiece, render_p3, 33),
    ):
        t0 = time.time()
        book = build_ornate_book(seed, b_col)
        assets = builder()
        out = os.path.join(OUT_DIR, name)
        w = open_writer(out, audio, duration=dur, fps=FPS, crf=22)
        for fi in range(int(dur * FPS)):
            w.stdin.write(renderer(fi / FPS, book, assets).tobytes())
        w.stdin.close(); rc = w.wait()
        print(f"[{name}] rc={rc} size={os.path.getsize(out)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)

    t0 = time.time()
    book4 = build_ornate_book(44, (104, 22, 32))
    cap = cv2.VideoCapture(SRC_P4)
    sfps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    out4 = os.path.join(OUT_DIR, "page4_py.mp4")
    w = open_writer(out4, SRC_P4, duration=None, fps=sfps, crf=23)
    fi = 0
    while True:
        ret, fr = cap.read()
        if not ret:
            break
        w.stdin.write(render_p4(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB), fi / sfps, book4).tobytes())
        fi += 1
    cap.release(); w.stdin.close(); rc = w.wait()
    print(f"[page4_py.mp4] frames={fi} rc={rc} size={os.path.getsize(out4)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "preview":
        run_previews()
    else:
        run_all()
