"""
@kodakku.ascii-grade Python 3D Particle + Crisp ASCII Letter Renderer for Pages 1–4
Pure 3D math rendered at full 720×928 HD using vectorized NumPy Z-buffered
fine glowing micro-particles + crisp Consolas Bold ASCII letters + OLED bloom!

Outputs:
  public/media/page1_py.mp4  — 3D Book opens -> Pedestal -> Candles -> Snow Globe -> LIVE Waltzing Couple + Snow (+ page1.m4a)
  public/media/page2_py.mp4  — 3D Book opens -> LIVE Spinning Royal Horse Carousel + Bobbing Horses + Sparkles (+ page2.m4a)
  public/media/page3_py.mp4  — 3D Book opens -> Ultra-sharp 4K Maiden's Tower Particle+ASCII Hologram + live ripples/stars (+ page3.mp3)
  public/media/page4_py.mp4  — 3D Book opens -> Ultra-sharp HD Video Particle+ASCII Stream (+ original page4.mp4 audio)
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
CHARS = ".:-+*icosaenx#%&@"
CH_W, CH_H = 6, 8
CH_FONT = ImageFont.truetype(FONT_PATH, 8)


def build_tiny_glyphs():
    """Pre-baked crisp tiny 6×8 Consolas Bold character masks for overlay magic letters."""
    arr = np.zeros((len(CHARS), CH_H, CH_W), dtype=np.float32)
    for i, ch in enumerate(CHARS):
        im = Image.new("L", (CH_W, CH_H), 0)
        ImageDraw.Draw(im).text((CH_W // 2, CH_H // 2), ch, fill=255, font=CH_FONT, anchor="mm")
        arr[i] = np.asarray(im, dtype=np.float32) / 255.0
    return arr


GLYPHS = build_tiny_glyphs()


# ---------------------------------------------------------------------------
# FAST VECTORIZED 3D CAMERA + Z-BUFFERED PARTICLE SPLATTER
# ---------------------------------------------------------------------------
def project_and_splat(
    canvas,
    zbuf,
    pts_xyz,
    pts_rgb,
    pts_size=None,
    cam_pos=(0.0, 2.35, 8.2),
    target=(0.0, 1.55, 0.0),
    fov_deg=38.0,
    additive=False,
    glow_canvas=None,
    char_mask=None,
    char_seed=0,
):
    """Projects 3D points (N,3) with RGB (N,3) [0..255] onto 720×928 with Z-buffering."""
    if pts_xyz.shape[0] == 0:
        return
    cam = np.asarray(cam_pos, dtype=np.float32)
    tgt = np.asarray(target, dtype=np.float32)
    fwd = tgt - cam
    fwd /= np.linalg.norm(fwd) + 1e-8
    up0 = np.array([0.0, 1.0, 0.0], dtype=np.float32)
    right = np.cross(fwd, up0)
    right /= np.linalg.norm(right) + 1e-8
    up = np.cross(right, fwd)

    rel = pts_xyz - cam
    cx = rel @ right
    cy = rel @ up
    cz = rel @ fwd

    valid = cz > 0.3
    if not np.any(valid):
        return
    cx, cy, cz = cx[valid], cy[valid], cz[valid]
    rgb = pts_rgb[valid]
    sz = pts_size[valid] if pts_size is not None else np.ones(cx.shape[0], dtype=np.float32)
    cm = char_mask[valid] if char_mask is not None else None

    f = (OUT_H * 0.5) / math.tan(math.radians(fov_deg) * 0.5)
    sx = np.round(OUT_W * 0.5 + (cx / cz) * f).astype(np.int32)
    sy = np.round(OUT_H * 0.5 - (cy / cz) * f).astype(np.int32)

    inside = (sx >= 2) & (sx < OUT_W - 2) & (sy >= 2) & (sy < OUT_H - 2)
    if not np.any(inside):
        return
    sx, sy, cz, rgb, sz = sx[inside], sy[inside], cz[inside], rgb[inside], sz[inside]
    if cm is not None:
        cm = cm[inside]

    if additive:
        # Soft luminous additive glow particles (flames, glass highlights, snow, sparkles)
        target_buf = glow_canvas if glow_canvas is not None else canvas
        np.add.at(target_buf, (sy, sx), rgb * 0.92)
        big = sz > 1.35
        if np.any(big):
            bx, by, br = sx[big], sy[big], rgb[big] * 0.48
            np.add.at(target_buf, (by, bx + 1), br)
            np.add.at(target_buf, (by, bx - 1), br)
            np.add.at(target_buf, (by + 1, bx), br)
            np.add.at(target_buf, (by - 1, bx), br)
        huge = sz > 2.1
        if np.any(huge):
            hx, hy, hr = sx[huge], sy[huge], rgb[huge] * 0.28
            np.add.at(target_buf, (hy + 1, hx + 1), hr)
            np.add.at(target_buf, (hy + 1, hx - 1), hr)
            np.add.at(target_buf, (hy - 1, hx + 1), hr)
            np.add.at(target_buf, (hy - 1, hx - 1), hr)
        return

    # Painter's sort back->front for crisp occlusion (much cleaner than racing zbuf)
    order = np.argsort(-cz)
    sx, sy, cz, rgb, sz = sx[order], sy[order], cz[order], rgb[order], sz[order]

    # Crisp sharp 2×2 or 1×1 shaded micro-dots (identical to @kodakku.ascii high-res look!)
    canvas[sy, sx] = rgb
    zbuf[sy, sx] = cz
    big = sz > 1.25
    if np.any(big):
        bx, by, br = sx[big], sy[big], rgb[big]
        canvas[by, bx + 1] = br
        canvas[by + 1, bx] = br
        canvas[by + 1, bx + 1] = br * 0.88

    # Sprinkle crisp tiny ASCII letters on accented points for genuine @kodakku.ascii letter texture!
    if cm is not None:
        cm = cm[order]
        picks = np.nonzero(cm)[0]
        if picks.size > 0:
            # Cap per-frame stamps for blazing speed & crispness
            if picks.size > 1600:
                picks = picks[:: max(1, picks.size // 1600)]
            for idx in picks:
                px, py = int(sx[idx]) - CH_W // 2, int(sy[idx]) - CH_H // 2
                if px < 0 or py < 0 or px + CH_W >= OUT_W or py + CH_H >= OUT_H:
                    continue
                g = GLYPHS[(idx + char_seed) % len(CHARS)]
                patch = canvas[py : py + CH_H, px : px + CH_W]
                canvas[py : py + CH_H, px : px + CH_W] = np.maximum(patch, g[:, :, None] * rgb[idx])


def finalize_frame(canvas, glow_canvas, bloom_sigma=3.4, bloom_amt=0.45):
    """Combines crisp particle layer + additive glow + delicate OLED bloom."""
    comb = np.clip(canvas + glow_canvas, 0.0, 255.0)
    bloom = cv2.GaussianBlur(glow_canvas + np.maximum(comb - 120.0, 0.0) * 0.55, (0, 0), sigmaX=bloom_sigma, sigmaY=bloom_sigma)
    out = np.clip(comb + bloom * bloom_amt, 0.0, 255.0)
    return out.astype(np.uint8)


def rot_y(pts, ang):
    c, s = math.cos(ang), math.sin(ang)
    out = pts.copy()
    out[:, 0] = pts[:, 0] * c + pts[:, 2] * s
    out[:, 2] = -pts[:, 0] * s + pts[:, 2] * c
    return out


# ---------------------------------------------------------------------------
# SHARED 3D ORNATE ANTIQUE BOOK (opens smoothly from closed -> flat open!)
# ---------------------------------------------------------------------------
def build_book_cloud(seed=42, leather=(108, 22, 42), gold=(245, 196, 72), page=(228, 212, 174), width=2.25, depth=2.65):
    rng = np.random.default_rng(seed)
    pts_r, rgb_r, sz_r, ch_r = [], [], [], []
    pts_l, rgb_l, sz_l, ch_l = [], [], [], []

    # Helper cover half (x: 0..width)
    def make_cover(front=False):
        us, vs = np.meshgrid(np.linspace(0, 1, 78), np.linspace(0, 1, 90))
        u, v = us.ravel(), vs.ravel()
        x = 0.03 + u * (width - 0.03)
        z = (v - 0.5) * depth
        y = np.full_like(x, 0.03 if front else -0.02)
        border = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
        is_gold = (border < 0.042) | ((border > 0.068) & (border < 0.086))
        is_corner = ((u < 0.14) | (u > 0.86)) & ((v < 0.12) | (v > 0.88))
        pebble = 0.78 + 0.36 * rng.random(u.size)
        col = np.zeros((u.size, 3), dtype=np.float32)
        col[:] = np.array(leather, dtype=np.float32)
        col[is_gold | is_corner] = np.array(gold, dtype=np.float32)
        col *= pebble[:, None]
        sz = np.where(is_gold | is_corner, 1.5, 1.25)
        ch = (is_gold | is_corner) & (rng.random(u.size) > 0.6)
        p = np.stack([x, y, z], axis=1)

        if front:
            # Embossed circular GOLDEN COMPASS MEDALLION on front cover!
            cx, cz = width * 0.52, 0.0
            med_pts, med_rgb = [], []
            for rad in (0.76, 0.65, 0.44, 0.18):
                a = np.linspace(0, 2 * math.pi, 180, endpoint=False)
                med_pts.append(np.stack([cx + np.cos(a) * rad, np.full_like(a, 0.055), cz + np.sin(a) * rad], axis=1))
                med_rgb.append(np.tile(np.array(gold, dtype=np.float32) * 1.12, (a.size, 1)))
            for ray in range(8):
                a = ray * math.pi / 4.0
                r_max = 0.88 if ray % 2 == 0 else 0.62
                rr = np.linspace(0.05, r_max, 52)
                med_pts.append(np.stack([cx + math.cos(a) * rr, np.full_like(rr, 0.06), cz + math.sin(a) * rr], axis=1))
                med_rgb.append(np.tile(np.array([255.0, 224.0, 128.0], dtype=np.float32), (rr.size, 1)))
            mp = np.vstack(med_pts)
            mc = np.vstack(med_rgb)
            p = np.vstack([p, mp])
            col = np.vstack([col, mc])
            sz = np.concatenate([sz, np.full(mp.shape[0], 1.65)])
            ch = np.concatenate([ch, rng.random(mp.shape[0]) > 0.55])
        return p, col, sz, ch

    # Helper curved open page block (side = +1 or -1)
    def make_pages(side=1):
        pw, pd = width - 0.14, depth - 0.22
        us, vs = np.meshgrid(np.linspace(0, 1, 92), np.linspace(0, 1, 108))
        u, v = us.ravel(), vs.ravel()
        arch = np.sin(np.power(u, 0.86) * math.pi * 0.94) * 0.18
        x = (0.04 + u * pw) * side
        z = (v - 0.5) * pd
        y = 0.22 + arch
        # Subtle dense calligraphic script lines + illuminated borders
        in_margin = (u < 0.11) | (u > 0.89) | (v < 0.09) | (v > 0.91)
        is_line = (~in_margin) & (np.sin(v * math.pi * 30.0) > 0.18) & (np.sin(u * 26.0 + np.floor(v * 30.0) * 1.7) > -0.45)
        gutter = np.clip(u / 0.08, 0.35, 1.0)
        shade = (0.72 + 0.32 * np.sin(u * math.pi)) * gutter * (0.9 + 0.18 * rng.random(u.size))
        col = np.tile(np.array(page, dtype=np.float32), (u.size, 1)) * shade[:, None]
        col[is_line] *= 0.44
        border_line = ((np.abs(u - 0.93) < 0.015) | ((u > 0.08) & (u < 0.93) & ((np.abs(v - 0.06) < 0.012) | (np.abs(v - 0.94) < 0.012))))
        col[border_line] = np.array(gold, dtype=np.float32) * (0.95 * shade[border_line, None])
        # Gilded thick page edges front/back/outer
        edge_pts, edge_rgb = [], []
        for ly in np.linspace(0.02, 0.21, 9):
            zz = np.linspace(-pd * 0.5, pd * 0.5, 96)
            edge_pts.append(np.stack([np.full_like(zz, (0.04 + pw) * side), np.full_like(zz, ly), zz], axis=1))
            sh = 0.68 + 0.32 * math.sin(ly * 42.0)
            edge_rgb.append(np.tile(np.array(gold, dtype=np.float32) * sh, (zz.size, 1)))
            for sgn_z in (-1, 1):
                uu = np.linspace(0, 1, 74)
                ea = np.sin(np.power(uu, 0.86) * math.pi * 0.94) * 0.18 * (ly / 0.21)
                edge_pts.append(np.stack([(0.04 + uu * pw) * side, np.full_like(uu, ly) + ea, np.full_like(uu, sgn_z * pd * 0.5)], axis=1))
                edge_rgb.append(np.tile(np.array(gold, dtype=np.float32) * (sh * 0.92), (uu.size, 1)))
        ep, ec = np.vstack(edge_pts), np.vstack(edge_rgb)
        all_p = np.vstack([np.stack([x, y, z], axis=1), ep])
        all_c = np.vstack([col, ec])
        all_s = np.concatenate([np.full(u.size, 1.32), np.full(ep.shape[0], 1.25)])
        all_ch = np.concatenate([is_line & (rng.random(u.size) > 0.48), np.zeros(ep.shape[0], dtype=bool)])
        return all_p, all_c, all_s, all_ch

    # Spine golden ribs
    sp_pts, sp_rgb = [], []
    for rz in (-0.95, -0.45, 0.0, 0.45, 0.95):
        a = np.linspace(0, math.pi, 48)
        sp_pts.append(np.stack([np.cos(a) * 0.09, np.sin(a) * 0.12 + 0.08, np.full_like(a, rz)], axis=1))
        sp_rgb.append(np.tile(np.array(gold, dtype=np.float32) * 1.15, (a.size, 1)))
    spine_p, spine_c = np.vstack(sp_pts), np.vstack(sp_rgb)

    rc = make_cover(False)
    rp = make_pages(1)
    fc = make_cover(True)
    lp = make_pages(-1)

    return {
        "width": width,
        "right": (np.vstack([rc[0], rp[0], spine_p]), np.vstack([rc[1], rp[1], spine_c]),
                  np.concatenate([rc[2], rp[2], np.full(spine_p.shape[0], 1.55)]),
                  np.concatenate([rc[3], rp[3], np.zeros(spine_p.shape[0], dtype=bool)])),
        "front": fc,
        "left": lp,
    }


def draw_book(canvas, glow, zbuf, book, open_p, cam_pos, target, char_seed=0):
    e = open_p * open_p * (3.0 - 2.0 * open_p)
    shift_x = -(1.0 - e) * book["width"] * 0.5

    rp, rc, rs, rch = book["right"]
    rp_s = rp.copy()
    rp_s[:, 0] += shift_x
    project_and_splat(canvas, zbuf, rp_s, np.clip(rc, 0, 255), rs, cam_pos, target, char_mask=rch, char_seed=char_seed)

    # Hinged front cover pivots 0 -> PI around spine! Fade out once fully open so compass never ghosts over open page!
    fp, fc, fs, fch = book["front"]
    ang = math.pi * e
    ca, sa = math.cos(ang), math.sin(ang)
    fp_r = fp.copy()
    fp_r[:, 0] = fp[:, 0] * ca - fp[:, 1] * sa + shift_x
    fp_r[:, 1] = fp[:, 0] * sa + fp[:, 1] * ca + (0.28 * (1.0 - e) + 0.03 * e)
    cover_vis = max(0.0, 1.0 - max(0.0, (e - 0.35) / 0.35))
    if cover_vis > 0.05:
        project_and_splat(canvas, zbuf, fp_r, np.clip(fc * cover_vis, 0, 255), fs, cam_pos, target, char_mask=fch, char_seed=char_seed + 3)

    if e > 0.22:
        fade = min(1.0, (e - 0.22) / 0.45)
        lp, lc, ls, lch = book["left"]
        lp_s = lp.copy()
        lp_s[:, 0] += shift_x
        project_and_splat(canvas, zbuf, lp_s, np.clip(lc * fade, 0, 255), ls, cam_pos, target, char_mask=lch, char_seed=char_seed + 7)


# ---------------------------------------------------------------------------
# PAGE 1: SNOW GLOBE + LIVE WALTZING COUPLE + CANDLES + OPEN BOOK
# ---------------------------------------------------------------------------
def build_snow_globe_assets():
    rng = np.random.default_rng(101)
    # 1) Tiered golden pedestal with ruby velvet band & pearl bead trims
    prof = [
        (1.08, 0.34), (1.14, 0.42), (1.02, 0.48), (0.98, 0.56),
        (0.92, 0.62), (0.92, 0.74), (0.86, 0.78), (0.80, 0.86), (0.76, 0.94), (0.0, 0.94),
    ]
    ped_p, ped_c = [], []
    for k in range(len(prof) - 1):
        r0, y0 = prof[k]
        r1, y1 = prof[k + 1]
        is_velvet = (k == 4 or k == 5)
        for st in np.linspace(0, 1, 14):
            r = r0 + (r1 - r0) * st
            y = y0 + (y1 - y0) * st
            n = max(16, int(r * 130))
            a = np.linspace(0, 2 * math.pi, n, endpoint=False)
            lit = 0.58 + 0.52 * np.maximum(0, np.sin(a) * 0.7 + np.cos(a - 0.5) * 0.3)
            col = np.array([118.0, 18.0, 38.0] if is_velvet else [242.0, 192.0, 74.0]) * lit[:, None]
            ped_p.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
            ped_c.append(col)
    # Pearl gold bead studs
    for by, br in ((0.44, 1.13), (0.76, 0.89)):
        a = np.linspace(0, 2 * math.pi, 32, endpoint=False)
        ped_p.append(np.stack([np.cos(a) * br, np.full_like(a, by), np.sin(a) * br], axis=1))
        ped_c.append(np.tile(np.array([255.0, 232.0, 152.0]), (32, 1)))
    ped_pts, ped_rgb = np.vstack(ped_p), np.vstack(ped_c)

    # 2) Twin flanking vintage brass candlesticks + smooth dense wax pillars
    cnd_p, cnd_c, flm_pos = [], [], []
    for sx in (-1.62, 1.62):
        cp = [(0.34, 0.36), (0.28, 0.44), (0.14, 0.56), (0.09, 0.72), (0.14, 0.90), (0.18, 1.00), (0.10, 1.04), (0.10, 1.72)]
        for k in range(len(cp) - 1):
            r0, y0 = cp[k]; r1, y1 = cp[k + 1]
            is_wax = (k >= 6)
            steps = 46 if is_wax else 18
            for st in np.linspace(0, 1, steps):
                r = r0 + (r1 - r0) * st; y = y0 + (y1 - y0) * st
                a = np.linspace(0, 2 * math.pi, 48 if is_wax else 36, endpoint=False)
                lit = 0.62 + 0.48 * np.maximum(0, np.sin(a))
                col = np.array([252.0, 240.0, 212.0] if is_wax else [242.0, 192.0, 72.0]) * lit[:, None]
                cnd_p.append(np.stack([sx + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
                cnd_c.append(col)
        flm_pos.append(np.array([sx, 1.80, 0.0]))
    cnd_pts, cnd_rgb = np.vstack(cnd_p), np.vstack(cnd_c)

    # 3) Crystal Fresnel Snow Globe shell (center y=2.12, R=1.24)
    gl_pts, gl_rgb = [], []
    u = rng.random(9500) * 2 * math.pi
    v = np.arccos(2 * rng.random(9500) - 1)
    nx, ny, nz = np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)
    rim = np.power(1.0 - np.abs(nz), 2.4)
    keep = (ny > -0.82) & (rim > 0.24)
    nx, ny, nz, rim = nx[keep], ny[keep], nz[keep], rim[keep]
    gx, gy, gz = nx * 1.24, 2.12 + ny * 1.24, nz * 1.24
    # Romantic rose-lavender & cool ice-blue Fresnel reflection!
    col = np.stack([165 + 90 * rim * np.maximum(0, ny + 0.3), 140 + 70 * rim, 235 + 20 * rim], axis=1) * (rim[:, None] * 0.95)
    gl_pts, gl_rgb = np.stack([gx, gy, gz], axis=1), np.clip(col, 0, 255)

    # 4) Waltzing Couple (Lady in flowing blush-pink gown + Gentleman in dark tuxedo!)
    # Built in local couple coordinates around (0, 0.95, 0) so we can ROTATE & WALTZ LIVE!
    cpl_p, cpl_c = [], []
    # Lady sweeping pleated pink-ivory ballgown
    gt = np.linspace(0, 1, 58)
    for t in gt:
        r = 0.44 * math.pow(1 - t, 0.72) + 0.06
        y = 0.96 + t * 0.88
        a = np.linspace(0, 2 * math.pi, max(18, int(r * 130)), endpoint=False)
        pleat = 1.0 + 0.07 * np.cos(a * 14) * (1 - t)
        lit = 0.72 + 0.34 * np.maximum(0, np.sin(a) * 0.6 + 0.4)
        col = np.array([255.0, 188.0 + t * 40.0, 212.0 + t * 28.0]) * lit[:, None]
        cpl_p.append(np.stack([0.14 + np.cos(a) * r * pleat, np.full_like(a, y), np.sin(a) * r * pleat], axis=1))
        cpl_c.append(col)
    # Lady bodice, head, hair & raised arm
    for _ in range(360):
        u, v = rng.random() * 2 * math.pi, math.acos(2 * rng.random() - 1)
        cpl_p.append([[0.12 + math.sin(v) * math.cos(u) * 0.11, 2.02 + math.cos(v) * 0.12, math.sin(v) * math.sin(u) * 0.10]])
        is_hair = math.cos(v) > 0.25 or math.cos(u) > 0.4
        cpl_c.append([[82, 48, 32] if is_hair else [252, 214, 188]])

    # Gentleman tailored dark navy-charcoal tuxedo + white shirt + head
    for t in np.linspace(0, 1, 52):
        y = 0.96 + t * 1.04
        r = 0.14 if t < 0.55 else 0.19 * (1 - (t - 0.55) * 0.35)
        a = np.linspace(0, 2 * math.pi, 32, endpoint=False)
        is_shirt = (t > 0.68) & (np.sin(a) > 0.62)
        lit = 0.65 + 0.45 * np.maximum(0, np.sin(a) * 0.7 + 0.3)
        col = np.where(is_shirt[:, None], np.array([248, 246, 240]), np.array([62, 68, 92]) * lit[:, None])
        cpl_p.append(np.stack([-0.18 + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r * 0.85], axis=1))
        cpl_c.append(col)
    for _ in range(380):
        u, v = rng.random() * 2 * math.pi, math.acos(2 * rng.random() - 1)
        cpl_p.append([[-0.16 + math.sin(v) * math.cos(u) * 0.115, 2.15 + math.cos(v) * 0.125, math.sin(v) * math.sin(u) * 0.105]])
        is_hair = math.cos(v) > 0.18 or math.cos(u) < -0.35
        cpl_c.append([[48, 34, 28] if is_hair else [248, 206, 178]])
    # Joined waltzing arms reaching gracefully across
    at = np.linspace(0, 1, 36)
    cpl_p.append(np.stack([-0.10 + at * 0.24, 1.72 + np.sin(at * math.pi) * 0.08, np.full_like(at, 0.16)], axis=1))
    cpl_c.append(np.tile(np.array([248, 208, 186]), (at.size, 1)))
    cpl_pts = np.vstack([np.asarray(p, dtype=np.float32).reshape(-1, 3) for p in cpl_p])
    cpl_rgb = np.vstack([np.asarray(c, dtype=np.float32).reshape(-1, 3) for c in cpl_c])

    # Swirling snowflakes inside snow globe
    n_snow = 460
    snow_ang = rng.random(n_snow) * 2 * math.pi
    snow_rad = 0.28 + np.power(rng.random(n_snow), 0.65) * 0.88
    snow_y0 = 1.05 + rng.random(n_snow) * 2.10
    snow_spd = 0.24 + rng.random(n_snow) * 0.34
    snow_swirl = (0.4 + rng.random(n_snow) * 0.7) * rng.choice([-1, 1], n_snow)

    return ped_pts, ped_rgb, cnd_pts, cnd_rgb, flm_pos, gl_pts, gl_rgb, cpl_pts, cpl_rgb, (snow_ang, snow_rad, snow_y0, snow_spd, snow_swirl)


def render_p1_frame(t, book, assets, cam_pos=(0.0, 2.55, 7.65), target=(0.0, 1.65, 0.0)):
    ped_pts, ped_rgb, cnd_pts, cnd_rgb, flm_pos, gl_pts, gl_rgb, cpl_pts, cpl_rgb, snow = assets
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    zbuf = np.full((OUT_H, OUT_W), 1e9, dtype=np.float32)

    book_open = min(1.0, max(0.0, t / 2.2))
    draw_book(canvas, glow, zbuf, book, book_open, cam_pos, target, char_seed=int(t * 2))

    # Pedestal & Candles rise smoothly after book opens
    ped_p = min(1.0, max(0.0, (t - 1.3) / 1.4))
    if ped_p > 0:
        pp = ped_pts.copy()
        pp[:, 1] -= (1.0 - ped_p) * 0.8
        project_and_splat(canvas, zbuf, pp, np.clip(ped_rgb * ped_p, 0, 255), np.full(pp.shape[0], 1.35), cam_pos, target)

    cnd_p = min(1.0, max(0.0, (t - 1.8) / 1.2))
    if cnd_p > 0:
        cp = cnd_pts.copy()
        cp[:, 1] -= (1.0 - cnd_p) * 0.6
        project_and_splat(canvas, zbuf, cp, np.clip(cnd_rgb * cnd_p, 0, 255), np.full(cp.shape[0], 1.3), cam_pos, target)
        # Live flickering amber flames!
        for fp in flm_pos:
            fy = np.linspace(0, 0.34, 60)
            sway = math.sin(t * 7.5 + fp[0]) * 0.04 * (fy / 0.34)
            fx = fp[0] + sway + np.sin(fy * 28 + t * 11) * 0.015
            fz = np.zeros_like(fy)
            fcol = np.stack([np.full_like(fy, 255), 240 - fy * 320, 140 - fy * 360], axis=1)
            project_and_splat(canvas, zbuf, np.stack([fx, fp[1] + fy, fz], axis=1), np.clip(fcol * cnd_p, 0, 255), np.full_like(fy, 2.3), cam_pos, target, additive=True, glow_canvas=glow)

    # Crystal Snow Globe + LIVE WALTZING COUPLE!
    gl_p = min(1.0, max(0.0, (t - 2.4) / 1.4))
    if gl_p > 0:
        # LIVE dancing rotation + gentle waltz sway + lift!
        waltz_ang = t * 1.15
        sway_y = math.sin(t * 3.4) * 0.035
        cp_rot = rot_y(cpl_pts, waltz_ang)
        cp_rot[:, 1] += sway_y - (1.0 - gl_p) * 0.5
        cp_rot[:, 0] += math.sin(waltz_ang * 0.5) * 0.04
        project_and_splat(canvas, zbuf, cp_rot, np.clip(cpl_rgb * gl_p, 0, 255), np.full(cp_rot.shape[0], 1.38), cam_pos, target, char_mask=(np.arange(cp_rot.shape[0]) % 18 == 0), char_seed=int(t * 3))
        # Fresnel crystal glass rim
        project_and_splat(canvas, zbuf, gl_pts, np.clip(gl_rgb * gl_p, 0, 255), np.full(gl_pts.shape[0], 1.35), cam_pos, target, additive=True, glow_canvas=glow)
        # Swirling live snowflakes strictly inside sphere!
        sa, sr, sy0, sspd, sswirl = snow
        sy = 1.05 + ((sy0 - 1.05 - t * sspd) % 2.10)
        dy = sy - 2.12
        max_r = np.sqrt(np.maximum(0.02, 1.14 ** 2 - dy ** 2))
        rr = np.minimum(sr, max_r * 0.94)
        aa = sa + t * sswirl
        sp = np.stack([np.cos(aa) * rr, sy, np.sin(aa) * rr], axis=1)
        sc = np.full((sp.shape[0], 3), [225.0 * gl_p, 240.0 * gl_p, 255.0 * gl_p], dtype=np.float32)
        project_and_splat(canvas, zbuf, sp, sc, np.full(sp.shape[0], 1.7), cam_pos, target, additive=True, glow_canvas=glow)

    return finalize_frame(canvas, glow, bloom_sigma=3.8, bloom_amt=0.48)


# ---------------------------------------------------------------------------
# PAGE 2: LIVE SPINNING ROYAL HORSE CAROUSEL + OPEN BOOK
# ---------------------------------------------------------------------------
def build_carousel_assets():
    rng = np.random.default_rng(202)
    pts, rgb, horse_meta = [], [], []

    # Circular stepped golden platform (y = 0.42..0.72, R=1.52)
    for y, r, col in ((0.44, 1.56, [120, 22, 68]), (0.52, 1.52, [242, 192, 68]), (0.62, 1.48, [246, 236, 208]), (0.66, 1.50, [242, 192, 68])):
        a = np.linspace(0, 2 * math.pi, 220, endpoint=False)
        pts.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
        rgb.append(np.tile(np.array(col, dtype=np.float32), (220, 1)))
    # Top white platform deck fill
    rr = np.sqrt(rng.random(1200)) * 1.46
    aa = rng.random(1200) * 2 * math.pi
    pts.append(np.stack([np.cos(aa) * rr, np.full_like(rr, 0.65), np.sin(aa) * rr], axis=1))
    rgb.append(np.tile(np.array([232, 214, 192], dtype=np.float32), (1200, 1)))

    # Central mirrored golden column
    for y in np.linspace(0.66, 2.28, 34):
        a = np.linspace(0, 2 * math.pi, 48, endpoint=False)
        lit = 0.62 + 0.48 * np.maximum(0, np.sin(a))
        pts.append(np.stack([np.cos(a) * 0.36, np.full_like(a, y), np.sin(a) * 0.36], axis=1))
        rgb.append(np.array([242, 192, 82], dtype=np.float32) * lit[:, None])

    # Striped crimson & ivory conical canopy + scalloped trim + tall red/gold finial!
    for t in np.linspace(0, 1, 46):
        r = 1.56 * (1 - t) + 0.06
        y = 2.34 + t * 0.92
        n = max(24, int(r * 165))
        a = np.linspace(0, 2 * math.pi, n, endpoint=False)
        stripe = (np.floor((a / (2 * math.pi)) * 12) % 2) == 0
        col = np.where(stripe[:, None], np.array([228.0, 58.0, 96.0]), np.array([250.0, 240.0, 224.0]))
        pts.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
        rgb.append(col)
    # Canopy decorative valance scallops + gold rim bulbs
    a = np.linspace(0, 2 * math.pi, 220, endpoint=False)
    scallop = 2.22 + np.abs(np.sin(a * 6)) * 0.14
    pts.append(np.stack([np.cos(a) * 1.56, scallop, np.sin(a) * 1.56], axis=1))
    rgb.append(np.tile(np.array([248, 200, 74], dtype=np.float32), (220, 1)))
    pts.append(np.stack([np.cos(a) * 1.57, scallop - 0.06, np.sin(a) * 1.57], axis=1))
    rgb.append(np.tile(np.array([172, 68, 178], dtype=np.float32), (220, 1)))
    # Finial spire
    ft = np.linspace(0, 0.56, 22)
    pts.append(np.stack([np.zeros_like(ft), 3.26 + ft, np.zeros_like(ft)], axis=1))
    rgb.append(np.where((ft > 0.36)[:, None], np.array([255, 58, 72]), np.array([248, 206, 86])))

    base_pts, base_rgb = np.vstack(pts), np.vstack(rgb)

    # 6 sculpted prancing carousel horses on vertical brass poles!
    saddles = ([226, 52, 92], [164, 68, 192], [44, 154, 194], [242, 174, 48], [226, 52, 92], [164, 68, 192])
    for hi in range(6):
        ang = hi * (2 * math.pi / 6)
        hx, hz = math.cos(ang) * 1.06, math.sin(ang) * 1.06
        py = np.linspace(0.66, 2.28, 42)
        pole_p = np.stack([np.full_like(py, hx), py, np.full_like(py, hz)], axis=1)
        pole_c = np.tile(np.array([248, 204, 88], dtype=np.float32), (py.size, 1))
        tx, tz = -math.sin(ang), math.cos(ang)
        rx_n, rz_n = math.cos(ang), math.sin(ang)
        hp, hc = [], []
        # Full sculpted barrel torso + saddle blanket
        for u in np.linspace(-0.24, 0.24, 30):
            prof_r = 0.115 * math.sqrt(max(0.05, 1.0 - (u / 0.27) ** 2))
            for v in np.linspace(0, 2 * math.pi, 18, endpoint=False):
                hp.append([hx + tx * u + rx_n * math.cos(v) * prof_r * 0.78, 1.38 + math.sin(v) * prof_r, hz + tz * u + rz_n * math.cos(v) * prof_r * 0.78])
                hc.append(saddles[hi] if abs(u) < 0.10 and math.sin(v) > -0.1 else [252, 246, 238])
        # Gracefully arched neck + sculpted head + snout
        for s in np.linspace(0, 1, 18):
            nx = 0.18 + s * 0.12
            ny = 1.44 + math.sin(s * math.pi * 0.65) * 0.30
            nr = 0.068 * (1.0 - s * 0.32)
            for v in np.linspace(0, 2 * math.pi, 10, endpoint=False):
                hp.append([hx + tx * nx + rx_n * math.cos(v) * nr * 0.6, ny + math.sin(v) * nr, hz + tz * nx + rz_n * math.cos(v) * nr * 0.6])
                hc.append(saddles[hi] if s < 0.8 and math.cos(v) < -0.5 else [254, 248, 240])
        for s in np.linspace(0, 1, 10):
            hx2, hy2 = 0.30 + s * 0.12, 1.66 - s * 0.06
            for dv in (-0.03, 0.0, 0.03):
                hp.append([hx + tx * hx2, hy2 + dv, hz + tz * hx2])
                hc.append([254, 248, 240])
        # Flowing curved arched tail
        for s in np.linspace(0, 1, 16):
            tx2 = -0.24 - s * 0.16
            ty2 = 1.42 - s * s * 0.28 + math.sin(s * math.pi) * 0.06
            for off in (-0.02, 0.0, 0.02):
                hp.append([hx + tx * tx2, ty2 + off, hz + tz * tx2])
                hc.append(saddles[hi])
        # Natural prancing front & hind legs tucked under torso!
        for l_pts in (
            [(0.18, 1.30), (0.28, 1.14), (0.24, 0.96)],
            [(0.14, 1.30), (0.20, 1.12), (0.12, 0.98)],
            [(-0.18, 1.30), (-0.28, 1.12), (-0.32, 0.96)],
            [(-0.14, 1.30), (-0.20, 1.12), (-0.18, 0.96)],
        ):
            for k in range(2):
                for s in np.linspace(0, 1, 10):
                    lx = l_pts[k][0] + (l_pts[k + 1][0] - l_pts[k][0]) * s
                    ly = l_pts[k][1] + (l_pts[k + 1][1] - l_pts[k][1]) * s
                    hp.append([hx + tx * lx, ly, hz + tz * lx])
                    hc.append([248, 240, 228])
        horse_meta.append((pole_p, pole_c, np.asarray(hp, dtype=np.float32), np.asarray(hc, dtype=np.float32), hi * 1.05))

    return base_pts, base_rgb, horse_meta


def render_p2_frame(t, book, assets, cam_pos=(0.0, 2.75, 8.2), target=(0.0, 1.65, 0.0)):
    base_pts, base_rgb, horse_meta = assets
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    zbuf = np.full((OUT_H, OUT_W), 1e9, dtype=np.float32)

    draw_book(canvas, glow, zbuf, book, min(1.0, max(0.0, t / 2.2)), cam_pos, target, char_seed=int(t * 2))

    rev = min(1.0, max(0.0, (t - 1.3) / 1.6))
    if rev > 0:
        spin = t * 0.92 # Smooth live 360-degree carousel rotation!
        bp = rot_y(base_pts, spin)
        bp[:, 1] -= (1.0 - rev) * 0.85
        project_and_splat(canvas, zbuf, bp, np.clip(base_rgb * rev, 0, 255), np.full(bp.shape[0], 1.4), cam_pos, target, char_mask=(np.arange(bp.shape[0]) % 22 == 0), char_seed=int(t * 3))

        for pole_p, pole_c, hp, hc, ph in horse_meta:
            pp = rot_y(pole_p, spin)
            pp[:, 1] -= (1.0 - rev) * 0.85
            project_and_splat(canvas, zbuf, pp, np.clip(pole_c * rev, 0, 255), np.full(pp.shape[0], 1.35), cam_pos, target)
            # Prancing bobbing motion!
            bob = math.sin(t * 2.8 + ph) * 0.14
            hp_r = rot_y(hp, spin)
            hp_r[:, 1] += bob - (1.0 - rev) * 0.85
            project_and_splat(canvas, zbuf, hp_r, np.clip(hc * rev, 0, 255), np.full(hp_r.shape[0], 1.48), cam_pos, target)

        # Twinkling carnival fairy sparks around canopy!
        a = np.linspace(0, 2 * math.pi, 18, endpoint=False) + spin
        bulb_p = np.stack([np.cos(a) * 1.58, np.full_like(a, 2.34 - (1.0 - rev) * 0.85), np.sin(a) * 1.58], axis=1)
        tw = 0.65 + 0.35 * np.sin(t * 5.0 + np.arange(18) * 1.1)
        project_and_splat(canvas, zbuf, bulb_p, np.array([255, 224, 128]) * (tw[:, None] * rev), np.full(18, 2.4), cam_pos, target, additive=True, glow_canvas=glow)

    return finalize_frame(canvas, glow, bloom_sigma=3.4, bloom_amt=0.42)


# ---------------------------------------------------------------------------
# PAGE 3: ULTRA-DENSE 4K MAIDEN'S TOWER PARTICLE + ASCII HOLOGRAM + OPEN BOOK
# ---------------------------------------------------------------------------
def build_p3_cloud():
    im = cv2.cvtColor(cv2.imread(SRC_P3), cv2.COLOR_BGR2RGB)
    cols, rows = 210, 320 # Ultra-dense sharp point cloud!
    small = cv2.resize(im, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)
    luma = 0.299 * small[:, :, 0] + 0.587 * small[:, :, 1] + 0.114 * small[:, :, 2]

    # Rich vibrant color boost preserving golden Maiden's Tower & crisp silhouette!
    gray3 = luma[:, :, None]
    vivid = np.clip(gray3 + (small - gray3) * 1.45, 0, 255)
    vivid = np.clip(np.power(vivid / 255.0, 0.84) * 255.0 * 1.18, 0, 255)

    us, vs = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
    keep = (luma > 10) | ((vs > 0.36) & (luma > 5))
    u, v = us[keep], vs[keep]
    rgb = vivid[keep]
    lum = luma[keep]

    w_world, h_world = 2.65, 3.85
    x = (u - 0.5) * w_world
    y = 0.58 + (1.0 - v) * h_world
    # Subtle 3D relief depth!
    z = (lum / 255.0) * 0.26 - 0.08
    sz = np.where(lum > 140, 1.5, 1.15)
    ch = (lum > 72) & (((np.arange(x.size) % 29) == 0))
    return np.stack([x, y, z], axis=1).astype(np.float32), rgb.astype(np.float32), sz.astype(np.float32), ch, (u, v)


def render_p3_frame(t, book, cloud, cam_pos=(0.0, 2.55, 7.65), target=(0.0, 1.95, 0.0)):
    pts, rgb, sz, ch, (u, v) = cloud
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    zbuf = np.full((OUT_H, OUT_W), 1e9, dtype=np.float32)

    draw_book(canvas, glow, zbuf, book, min(1.0, max(0.0, t / 2.1)), cam_pos, target, char_seed=int(t * 2))

    rev = min(1.0, max(0.0, (t - 1.3) / 1.9))
    if rev > 0:
        # Live shimmering water reflections + twinkling tower beacon!
        c_live = rgb.copy()
        is_water = (v > 0.55) & (v < 0.74)
        ripple = 0.86 + 0.26 * np.sin(v[is_water] * 110.0 - t * 5.2 + u[is_water] * 24.0)
        c_live[is_water] = np.clip(c_live[is_water] * ripple[:, None], 0, 255)
        pp = pts.copy()
        # Gentle living 3D breath sway
        pp = rot_y(pp, math.sin(t * 0.45) * 0.08)
        pp[:, 1] -= (1.0 - rev) * 0.6
        project_and_splat(canvas, zbuf, pp, c_live * rev, sz, cam_pos, target, char_mask=ch, char_seed=int(t * 2))
        # Subtle starry sparks above night horizon
        rng = np.random.default_rng(99)
        st_x = (rng.random(42) - 0.5) * 3.8
        st_y = 2.6 + rng.random(42) * 1.9
        st_z = np.full(42, -0.3)
        tw = 0.45 + 0.55 * np.sin(t * 3.4 + np.arange(42) * 0.8)
        project_and_splat(canvas, zbuf, np.stack([st_x, st_y, st_z], axis=1), np.array([220, 236, 255]) * (tw[:, None] * rev), np.full(42, 1.9), cam_pos, target, additive=True, glow_canvas=glow)

    return finalize_frame(canvas, glow, bloom_sigma=3.2, bloom_amt=0.38)


# ---------------------------------------------------------------------------
# PAGE 4: ULTRA-SHARP HD VIDEO PARTICLE + ASCII STREAM + OPEN BOOK
# ---------------------------------------------------------------------------
def render_p4_frame(rgb_frame, t, book, cam_pos=(0.0, 2.55, 7.65), target=(0.0, 1.95, 0.0)):
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    zbuf = np.full((OUT_H, OUT_W), 1e9, dtype=np.float32)

    draw_book(canvas, glow, zbuf, book, min(1.0, max(0.0, t / 1.8)), cam_pos, target, char_seed=int(t * 2))

    rev = min(1.0, max(0.0, (t - 0.8) / 1.2))
    if rev > 0:
        cols, rows = 186, 290
        small = cv2.resize(rgb_frame, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)
        lum = 0.299 * small[:, :, 0] + 0.587 * small[:, :, 1] + 0.114 * small[:, :, 2]
        vivid = np.clip(lum[:, :, None] + (small - lum[:, :, None]) * 1.38, 0, 255)
        us, vs = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
        keep = lum > 12
        u, v = us[keep], vs[keep]
        c = vivid[keep] * rev
        x = (u - 0.5) * 2.55
        y = 0.56 + (1.0 - v) * 3.82 - (1.0 - rev) * 0.4
        z = (lum[keep] / 255.0) * 0.12
        sz = np.where(lum[keep] > 140, 1.5, 1.2)
        ch = (lum[keep] > 105) & ((np.arange(x.size) % 36) == 0)
        project_and_splat(canvas, zbuf, np.stack([x, y, z], axis=1), c, sz, cam_pos, target, char_mask=ch, char_seed=int(t * 2))

    return finalize_frame(canvas, glow, bloom_sigma=2.6, bloom_amt=0.30)


def open_writer(out_path, audio_src, duration=None, fps=FPS, crf=21):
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
    b_ruby = build_book_cloud(11, (116, 22, 46), (245, 198, 72), (228, 210, 168))
    b_viol = build_book_cloud(22, (98, 26, 82), (245, 198, 72), (228, 212, 174))
    b_sapp = build_book_cloud(33, (22, 48, 114), (242, 196, 76), (214, 206, 184))
    b_crim = build_book_cloud(44, (110, 24, 34), (245, 198, 72), (222, 202, 168))

    cv2.imwrite(os.path.join(pdir, "kodakku_p1.png"), cv2.cvtColor(render_p1_frame(5.0, b_ruby, build_snow_globe_assets()), cv2.COLOR_RGB2BGR))
    cv2.imwrite(os.path.join(pdir, "kodakku_p2.png"), cv2.cvtColor(render_p2_frame(5.0, b_viol, build_carousel_assets()), cv2.COLOR_RGB2BGR))
    cv2.imwrite(os.path.join(pdir, "kodakku_p3.png"), cv2.cvtColor(render_p3_frame(5.0, b_sapp, build_p3_cloud()), cv2.COLOR_RGB2BGR))
    cap = cv2.VideoCapture(SRC_P4)
    cap.set(cv2.CAP_PROP_POS_FRAMES, 110)
    _, f4 = cap.read()
    cap.release()
    cv2.imwrite(os.path.join(pdir, "kodakku_p4.png"), cv2.cvtColor(render_p4_frame(cv2.cvtColor(f4, cv2.COLOR_BGR2RGB), 5.0, b_crim), cv2.COLOR_RGB2BGR))
    print("Saved 4 @kodakku.ascii preview PNGs!", flush=True)


def run_all():
    os.makedirs(OUT_DIR, exist_ok=True)
    dur = 16.0

    # P1 — Live Dancing Couple Snow Globe
    t0 = time.time()
    b_ruby = build_book_cloud(11, (116, 22, 46), (245, 198, 72), (228, 210, 168))
    a1 = build_snow_globe_assets()
    p1_out = os.path.join(OUT_DIR, "page1_py.mp4")
    w = open_writer(p1_out, AUDIO_P1, duration=dur, fps=FPS)
    for fi in range(int(dur * FPS)):
        w.stdin.write(render_p1_frame(fi / FPS, b_ruby, a1).tobytes())
    w.stdin.close(); rc = w.wait()
    print(f"[page1_py] rc={rc} size={os.path.getsize(p1_out)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)

    # P2 — Live Spinning Royal Horse Carousel
    t0 = time.time()
    b_viol = build_book_cloud(22, (98, 26, 82), (245, 198, 72), (228, 212, 174))
    a2 = build_carousel_assets()
    p2_out = os.path.join(OUT_DIR, "page2_py.mp4")
    w = open_writer(p2_out, AUDIO_P2, duration=dur, fps=FPS)
    for fi in range(int(dur * FPS)):
        w.stdin.write(render_p2_frame(fi / FPS, b_viol, a2).tobytes())
    w.stdin.close(); rc = w.wait()
    print(f"[page2_py] rc={rc} size={os.path.getsize(p2_out)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)

    # P3 — Ultra-Sharp 4K Maiden's Tower Particle+ASCII Hologram
    t0 = time.time()
    b_sapp = build_book_cloud(33, (22, 48, 114), (242, 196, 76), (214, 206, 184))
    c3 = build_p3_cloud()
    p3_out = os.path.join(OUT_DIR, "page3_py.mp4")
    w = open_writer(p3_out, AUDIO_P3, duration=dur, fps=FPS)
    for fi in range(int(dur * FPS)):
        w.stdin.write(render_p3_frame(fi / FPS, b_sapp, c3).tobytes())
    w.stdin.close(); rc = w.wait()
    print(f"[page3_py] rc={rc} size={os.path.getsize(p3_out)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)

    # P4 — Ultra-Sharp Video Particle+ASCII Stream + Original Audio
    t0 = time.time()
    b_crim = build_book_cloud(44, (110, 24, 34), (245, 198, 72), (222, 202, 168))
    cap = cv2.VideoCapture(SRC_P4)
    sfps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    p4_out = os.path.join(OUT_DIR, "page4_py.mp4")
    w = open_writer(p4_out, SRC_P4, duration=None, fps=sfps, crf=22)
    fi = 0
    while True:
        ret, fr = cap.read()
        if not ret:
            break
        w.stdin.write(render_p4_frame(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB), fi / sfps, b_crim).tobytes())
        fi += 1
    cap.release(); w.stdin.close(); rc = w.wait()
    print(f"[page4_py] frames={fi} rc={rc} size={os.path.getsize(p4_out)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "preview":
        run_previews()
    else:
        run_all()
