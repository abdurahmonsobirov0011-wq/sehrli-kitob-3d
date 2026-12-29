"""
Unified @kodakku.ascii-grade Python 3D Renderer for Pages 1–4 of Sehrli Kitob.
Matches Pages 5–9 (Aladdin, Hogwarts, Little Prince, Frozen, Snowy Window) 1-to-1:

  - Output format: 720x928, 30.00 FPS, 450 frames (15.00 s), H.264 Main (yuv420p, +faststart)
  - Audio: AAC 44100 Hz stereo 128 kbps
  - Unified camera, margins & open book framing (matching P5/P7/P8: width ~580px, y ≈ 705..855px)
  - Unified gold-crimson antique palette & warm golden bounce glow on the open pages
  - Unified 4-Act timeline:
      Act 1 (0.00–1.85s): Swirling 3D ASCII letter sphere vortex
      Act 2 (1.55–4.25s): Closed antique embossed book rotates & opens into arched ASCII pages
      Act 3 (3.95–8.20s): Unique 3D centerpiece rises & assembles with sparkle particles
      Act 4 (8.20–15.00s): Full living animated showcase + soft OLED bloom
  - Bottom safety zone (y = 875..928) kept pure black so frontend cropBottomUv=0.055 never clips!

Usage:
  python scripts/render_pages_1_4_unified.py preview   # render comparison PNGs
  python scripts/render_pages_1_4_unified.py           # render all 4 MP4 videos
  python scripts/render_pages_1_4_unified.py 2         # render only page 2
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

# ---------------------------------------------------------------------------
# SHARED CONSTANTS (IDENTICAL ACROSS PAGES 1–4, MATCHING PAGES 5–9)
# ---------------------------------------------------------------------------
OUT_W, OUT_H = 720, 928
FPS = 30
DURATION = 15.0
TOTAL_FRAMES = int(round(DURATION * FPS))  # 450 frames @ 30fps

# Safe artwork bottom bound matching Pages 5–9 cropped with cropBottomUv=0.055
SAFE_BOTTOM_Y = 868

# Unified camera preset giving exact P5/P7/P8 book scale, margins & headroom
CAM_POS = (0.0, 3.05, 10.60)
CAM_TGT = (0.0, 2.22, 0.0)
CAM_FOV = 38.0

# Unified antique gold & crimson-burgundy palette
LEATHER_RGB = np.array([104.0, 18.0, 36.0], dtype=np.float32)
GOLD_RGB = np.array([246.0, 196.0, 72.0], dtype=np.float32)
GOLD_BRIGHT_RGB = np.array([255.0, 232.0, 142.0], dtype=np.float32)
PARCHMENT_RGB = np.array([224.0, 204.0, 162.0], dtype=np.float32)
BOUNCE_RGB = np.array([255.0, 202.0, 92.0], dtype=np.float32)

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT_DIR, "public", "media")
MUSIC_DIR = os.path.join(ROOT_DIR, "public", "music")
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

AUDIO_P1 = os.path.join(MUSIC_DIR, "page1.m4a")
AUDIO_P2 = os.path.join(MUSIC_DIR, "page2.m4a")
AUDIO_P3 = os.path.join(MUSIC_DIR, "page3.mp3")
SRC_P3 = os.path.join(OUT_DIR, "page3_4k.jpg")
SRC_P4 = os.path.join(OUT_DIR, "page4.mp4")

FONT_PATH = r"C:\Windows\Fonts\consolab.ttf"
if not os.path.exists(FONT_PATH):
    FONT_PATH = r"C:\Windows\Fonts\courbd.ttf"

CHARS = ".:-+*icosaenx#%&@"
CH_W, CH_H = 5, 7
CH_FONT = ImageFont.truetype(FONT_PATH, 7)

SPHERE_CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ#%@*+=-"
SP_W, SP_H = 18, 22
SP_FONT = ImageFont.truetype(FONT_PATH, 22)


def build_glyphs(chars, w, h, font):
    arr = np.zeros((len(chars), h, w), dtype=np.float32)
    for i, ch in enumerate(chars):
        im = Image.new("L", (w, h), 0)
        ImageDraw.Draw(im).text((w // 2, h // 2), ch, fill=255, font=font, anchor="mm")
        arr[i] = np.asarray(im, dtype=np.float32) / 255.0
    return arr


GLYPHS = build_glyphs(CHARS, CH_W, CH_H, CH_FONT)
SPHERE_GLYPHS = build_glyphs(SPHERE_CHARS, SP_W, SP_H, SP_FONT)


# ---------------------------------------------------------------------------
# EASING & 3D TRANSFORM HELPERS
# ---------------------------------------------------------------------------
def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smoothstep(edge0, edge1, x):
    t = clamp01((x - edge0) / max(1e-6, edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def ease_out_cubic(x):
    t = clamp01(x)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out_cubic(x):
    t = clamp01(x)
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def rot_x(pts, ang):
    c, s = math.cos(ang), math.sin(ang)
    out = pts.copy()
    out[:, 1] = pts[:, 1] * c - pts[:, 2] * s
    out[:, 2] = pts[:, 1] * s + pts[:, 2] * c
    return out


def rot_y(pts, ang):
    c, s = math.cos(ang), math.sin(ang)
    out = pts.copy()
    out[:, 0] = pts[:, 0] * c + pts[:, 2] * s
    out[:, 2] = -pts[:, 0] * s + pts[:, 2] * c
    return out


def rot_z(pts, ang):
    c, s = math.cos(ang), math.sin(ang)
    out = pts.copy()
    out[:, 0] = pts[:, 0] * c - pts[:, 1] * s
    out[:, 1] = pts[:, 0] * s + pts[:, 1] * c
    return out


def make_camera_basis(cam_pos=CAM_POS, target=CAM_TGT):
    cam = np.asarray(cam_pos, dtype=np.float32)
    tgt = np.asarray(target, dtype=np.float32)
    fwd = tgt - cam
    fwd /= np.linalg.norm(fwd) + 1e-8
    right = np.cross(fwd, np.array([0.0, 1.0, 0.0], dtype=np.float32))
    right /= np.linalg.norm(right) + 1e-8
    up = np.cross(right, fwd)
    f = (OUT_H * 0.5) / math.tan(math.radians(CAM_FOV) * 0.5)
    return cam, right, up, fwd, f


CAM_BASIS = make_camera_basis()


# ---------------------------------------------------------------------------
# DENSE Z-SORTED PARTICLE + CRISP ASCII SPLATTER
# ---------------------------------------------------------------------------
def splat_3d(
    canvas,
    glow,
    pts_xyz,
    pts_rgb,
    pts_size=None,
    basis=CAM_BASIS,
    additive=False,
    solid_radius=1,
    glyph_step=0,
    glyph_seed=0,
    max_glyphs=1400,
    opacity=1.0,
):
    if opacity <= 0.004 or pts_xyz.shape[0] == 0:
        return
    cam, right, up, fwd, f = basis
    rel = pts_xyz - cam
    cx = rel @ right
    cy = rel @ up
    cz = rel @ fwd

    valid = cz > 0.35
    if not np.any(valid):
        return
    cx, cy, cz = cx[valid], cy[valid], cz[valid]
    rgb = pts_rgb[valid] * opacity
    sz = pts_size[valid] if pts_size is not None else np.ones(cx.shape[0], dtype=np.float32)

    sx = np.round(OUT_W * 0.5 + (cx / cz) * f).astype(np.int32)
    sy = np.round(OUT_H * 0.5 - (cy / cz) * f).astype(np.int32)

    pad = max(3, solid_radius + 1)
    inside = (sx >= pad) & (sx < OUT_W - pad) & (sy >= pad) & (sy < SAFE_BOTTOM_Y - pad)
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

    order = np.argsort(-cz)
    sx, sy, rgb, sz = sx[order], sy[order], rgb[order], sz[order]

    if solid_radius >= 2:
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                w = 1.0 if (dx == 0 and dy == 0) else (0.94 if abs(dx) + abs(dy) == 1 else 0.78)
                canvas[sy + dy, sx + dx] = rgb * w
        extra = sz > 1.6
        if np.any(extra):
            ex, ey, er = sx[extra], sy[extra], rgb[extra] * 0.82
            canvas[ey + 2, ex] = er
            canvas[ey - 2, ex] = er
            canvas[ey, ex + 2] = er
            canvas[ey, ex - 2] = er
    elif solid_radius == 1:
        canvas[sy, sx] = rgb
        canvas[sy, sx + 1] = rgb * 0.95
        canvas[sy + 1, sx] = rgb * 0.95
        canvas[sy + 1, sx + 1] = rgb * 0.88
    else:
        canvas[sy, sx] = rgb

    if glyph_step > 0:
        picks = np.arange(0, sx.size, glyph_step)
        if picks.size > max_glyphs:
            picks = picks[:: max(1, picks.size // max_glyphs)]
        max_y = SAFE_BOTTOM_Y - CH_H
        for i in picks:
            px, py = int(sx[i]) - CH_W // 2, int(sy[i]) - CH_H // 2
            if 0 <= px < OUT_W - CH_W and 0 <= py < max_y:
                g = GLYPHS[(i + glyph_seed) % len(CHARS)]
                patch = canvas[py : py + CH_H, px : px + CH_W]
                canvas[py : py + CH_H, px : px + CH_W] = np.clip(
                    np.maximum(patch, g[:, :, None] * np.minimum(255.0, rgb[i] * 1.18)), 0, 255
                )


def finalize(canvas, glow, bloom_sigma=4.0, bloom_amt=0.42):
    # Ensure bottom footer band is strictly pitch-black for clean UV crop parity
    canvas[SAFE_BOTTOM_Y:, :, :] = 0.0
    glow[SAFE_BOTTOM_Y:, :, :] = 0.0
    comb = np.clip(canvas + glow, 0.0, 255.0)
    bloom_src = glow + np.maximum(comb - 138.0, 0.0) * 0.52
    b1 = cv2.GaussianBlur(bloom_src, (0, 0), sigmaX=bloom_sigma, sigmaY=bloom_sigma)
    b2 = cv2.GaussianBlur(bloom_src, (0, 0), sigmaX=bloom_sigma * 2.3, sigmaY=bloom_sigma * 2.3)
    out = np.clip(comb + b1 * bloom_amt + b2 * (bloom_amt * 0.34), 0.0, 255.0)
    # Soft feather near SAFE_BOTTOM_Y so edges dissolve seamlessly into black
    out[SAFE_BOTTOM_Y:, :, :] = 0.0
    return out.astype(np.uint8)


# ---------------------------------------------------------------------------
# ACT 1: SHARED SWIRLING ASCII LETTER SPHERE (MATCHES P5/P6/P7/P8 0.0–1.85s)
# ---------------------------------------------------------------------------
def build_intro_sphere(seed=701):
    rng = np.random.default_rng(seed)
    n = 215
    u = rng.random(n) * 2.0 * math.pi
    v = np.arccos(2.0 * rng.random(n) - 1.0)
    r = 0.45 + np.power(rng.random(n), 0.50) * 1.18
    pts = np.stack([r * np.sin(v) * np.cos(u), r * np.cos(v), r * np.sin(v) * np.sin(u)], axis=1).astype(np.float32)
    glyph_ids = rng.integers(0, len(SPHERE_CHARS), size=n)
    tints = rng.random(n)
    colors = np.zeros((n, 3), dtype=np.float32)
    for i in range(n):
        if tints[i] < 0.18:
            colors[i] = GOLD_BRIGHT_RGB
        elif tints[i] < 0.62:
            colors[i] = np.array([228.0, 220.0, 255.0], dtype=np.float32)
        else:
            colors[i] = np.array([255.0, 252.0, 255.0], dtype=np.float32)
    return pts, glyph_ids, colors


def render_intro_sphere(canvas, glow, sphere, t, basis=CAM_BASIS):
    if t >= 2.05:
        return
    fade_in = smoothstep(0.0, 0.55, t)
    fade_out = 1.0 - smoothstep(1.38, 1.98, t)
    alpha = fade_in * fade_out
    if alpha <= 0.01:
        return

    pts, gids, cols = sphere
    morph = ease_in_out_cubic(clamp01((t - 1.10) / 0.85))
    spin_y = t * 1.65
    spin_x = math.sin(t * 1.1) * 0.25
    p = pts * (1.0 - morph * 0.55)
    p = rot_y(p, spin_y)
    p = rot_x(p, spin_x)
    p[:, 1] += 2.22  # centered cleanly in the frame

    cam, right, up, fwd, f = basis
    rel = p - cam
    cx, cy, cz = rel @ right, rel @ up, rel @ fwd
    order = np.argsort(-cz)
    for idx in order:
        z = float(cz[idx])
        if z < 0.5:
            continue
        sx = int(round(OUT_W * 0.5 + (float(cx[idx]) / z) * f)) - SP_W // 2
        sy = int(round(OUT_H * 0.5 - (float(cy[idx]) / z) * f)) - SP_H // 2
        if 0 <= sx < OUT_W - SP_W and 0 <= sy < SAFE_BOTTOM_Y - SP_H:
            depth_fade = clamp01(1.35 - (z - 8.5) * 0.14)
            col = cols[idx] * (alpha * depth_fade)
            g = SPHERE_GLYPHS[(int(gids[idx]) + int(t * 4)) % len(SPHERE_CHARS)]
            patch = canvas[sy : sy + SP_H, sx : sx + SP_W]
            canvas[sy : sy + SP_H, sx : sx + SP_W] = np.clip(np.maximum(patch, g[:, :, None] * col), 0, 255)
            gpatch = glow[sy : sy + SP_H, sx : sx + SP_W]
            glow[sy : sy + SP_H, sx : sx + SP_W] = np.clip(gpatch + g[:, :, None] * col * 0.68, 0, 255)


# ---------------------------------------------------------------------------
# ACT 2–4: UNIFIED ORNATE 3D BOOK (CLOSED -> ROTATE -> OPEN!)
# Matching P5/P7/P8 width (~580px), margins, gold medallion & crimson leather
# ---------------------------------------------------------------------------
def build_book_halves(seed=42):
    """Builds separate left & right hinged covers + arched parchment pages + spine."""
    rng = np.random.default_rng(seed)
    half_w = 1.92
    depth = 2.52
    pw, pd = half_w - 0.14, depth - 0.22

    def build_side(side):
        pts, rgb, sz = [], [], []
        # Outer leather cover board rim + carved gold corner hardware & embossed border
        # Interior points under the opaque arched parchment page are skipped to prevent z-bleed!
        us, vs = np.meshgrid(np.linspace(0, 1, 76), np.linspace(0, 1, 88))
        u, v = us.ravel(), vs.ravel()
        in_page = (u < 0.90) & (v > 0.055) & (v < 0.945)
        keep_rim = ~in_page
        u_r, v_r = u[keep_rim], v[keep_rim]
        x = (0.02 + u_r * half_w) * side
        z = (v_r - 0.5) * depth
        y = np.full_like(x, 0.0)
        border = np.minimum(np.minimum(1 - u_r, np.minimum(v_r, 1 - v_r)), u_r + 0.15)
        is_gold = (border < 0.038) | ((border > 0.058) & (border < 0.075))
        is_corner = (u_r > 0.84) & ((v_r < 0.14) | (v_r > 0.86))
        pebble = 0.84 + 0.28 * rng.random(u_r.size)
        col = np.tile(LEATHER_RGB, (u_r.size, 1))
        col[is_gold | is_corner] = GOLD_RGB * 1.08
        col *= pebble[:, None]
        pts.append(np.stack([x, y, z], axis=1))
        rgb.append(col)
        sz.append(np.full(u_r.size, 1.5))

        # Closed front cover solid leather panel + ornate 8-pointed gold medallion
        # Tagged with y = -0.10 so render_animated_book automatically hides it once book opens!
        if side == -1:
            cu, cv = np.meshgrid(np.linspace(0.0, 0.91, 56), np.linspace(0.05, 0.95, 64))
            cu, cv = cu.ravel(), cv.ravel()
            cx_c = (-0.02 - cu * half_w)
            cz_c = (cv - 0.5) * depth
            pebble_c = 0.86 + 0.24 * rng.random(cu.size)
            cc_col = LEATHER_RGB * pebble_c[:, None]
            pts.append(np.stack([cx_c, np.full_like(cx_c, -0.095), cz_c], axis=1))
            rgb.append(cc_col)
            sz.append(np.full(cu.size, 1.65))

            mu, mv = np.meshgrid(np.linspace(-0.85, 0.85, 62), np.linspace(-0.85, 0.85, 62))
            mx, mz = mu.ravel(), mv.ravel()
            mr = np.sqrt(mx * mx + mz * mz)
            ma = np.arctan2(mz, mx)
            ring = (np.abs(mr - 0.62) < 0.04) | (np.abs(mr - 0.52) < 0.024) | (mr < 0.095)
            star = np.abs(mr - (0.36 + 0.22 * np.cos(ma * 8.0))) < 0.042
            mask = ring | star
            if np.any(mask):
                pts.append(np.stack([(-0.02 - half_w * 0.5) + mx[mask] * 0.94, np.full(np.sum(mask), -0.115), mz[mask] * 0.94], axis=1))
                rgb.append(np.tile(GOLD_BRIGHT_RGB, (int(np.sum(mask)), 1)))
                sz.append(np.full(int(np.sum(mask)), 1.7))

        # Lush arched parchment page surface with warm center bounce pool
        us, vs = np.meshgrid(np.linspace(0, 1, 108), np.linspace(0, 1, 118))
        u, v = us.ravel(), vs.ravel()
        arch = np.sin(np.power(u, 0.84) * math.pi * 0.94) * 0.21
        x = (0.03 + u * pw) * side
        z = (v - 0.5) * pd
        y = 0.26 + arch

        gutter = np.clip(u / 0.11, 0.30, 1.0)
        arch_lit = 0.60 + 0.40 * np.sin(u * math.pi)
        dist_center = np.sqrt((x * 0.72) ** 2 + (z * 0.88) ** 2)
        bounce = 0.36 * np.exp(-(dist_center ** 2) / 1.75)

        in_margin = (u < 0.10) | (u > 0.90) | (v < 0.09) | (v > 0.91)
        is_text = (~in_margin) & (np.sin(v * math.pi * 34.0) > 0.26) & (np.sin(u * 27.0 + np.floor(v * 34.0) * 1.9) > -0.35)
        is_orn = (np.abs(u - 0.93) < 0.012) | ((u > 0.07) & (u < 0.93) & ((np.abs(v - 0.06) < 0.012) | (np.abs(v - 0.94) < 0.012)))

        tex = 0.90 + 0.16 * rng.random(u.size)
        col = PARCHMENT_RGB * ((arch_lit * gutter) * tex)[:, None] + BOUNCE_RGB * bounce[:, None]
        col[is_text] *= 0.40
        col[is_orn] = GOLD_RGB * (0.98 * gutter[is_orn, None])

        pts.append(np.stack([x, y, z], axis=1))
        rgb.append(np.clip(col, 0, 255))
        sz.append(np.full(u.size, 1.35))

        # Thick stacked gilded page edges
        for ly in np.linspace(0.01, 0.25, 12):
            sh = 0.66 + 0.34 * math.sin(ly * 58.0)
            zz = np.linspace(-pd * 0.5, pd * 0.5, 88)
            pts.append(np.stack([np.full_like(zz, (0.03 + pw) * side), np.full_like(zz, ly), zz], axis=1))
            rgb.append(np.tile(GOLD_RGB * sh, (zz.size, 1)))
            sz.append(np.full(zz.size, 1.3))
            for sgn_z in (-1, 1):
                uu = np.linspace(0, 1, 78)
                ea = np.sin(np.power(uu, 0.84) * math.pi * 0.94) * 0.21 * (ly / 0.25)
                pts.append(np.stack([(0.03 + uu * pw) * side, np.full_like(uu, ly) + ea, np.full_like(uu, sgn_z * pd * 0.5)], axis=1))
                rgb.append(np.tile(GOLD_RGB * (sh * 0.95), (uu.size, 1)))
                sz.append(np.full(uu.size, 1.3))

        return (
            np.vstack(pts).astype(np.float32),
            np.vstack(rgb).astype(np.float32),
            np.concatenate(sz).astype(np.float32),
        )

    # Raised sculpted golden spine ribs
    sp_p, sp_c, sp_s = [], [], []
    for rz in (-0.96, -0.48, 0.0, 0.48, 0.96):
        a = np.linspace(0, math.pi, 44)
        sp_p.append(np.stack([np.cos(a) * 0.075, np.sin(a) * 0.13 + 0.10, np.full_like(a, rz)], axis=1))
        sp_c.append(np.tile(GOLD_BRIGHT_RGB, (a.size, 1)))
        sp_s.append(np.full(a.size, 1.6))

    return {
        "left": build_side(-1),
        "right": build_side(1),
        "spine": (np.vstack(sp_p).astype(np.float32), np.vstack(sp_c).astype(np.float32), np.concatenate(sp_s).astype(np.float32)),
    }


def render_animated_book(canvas, glow, book_halves, t, basis=CAM_BASIS):
    """
    Act 2 unified animation (identical across Pages 1–4, matching P5/P7/P8!):
      1.55–2.60s: Book fades in upright, slightly angled in center space showing golden medallion
      2.55–3.55s: Gracefully rotates & lays flat down to resting floor (y = 0)
      2.95–4.35s: Left cover smoothly unfolds open to reveal arched golden parchment pages
    """
    if t < 1.45:
        return 0.0
    appear = smoothstep(1.45, 2.25, t)
    settle = ease_in_out_cubic(clamp01((t - 2.35) / 1.25))
    open_p = ease_in_out_cubic(clamp01((t - 2.95) / 1.35))

    # Whole-book intro pose: upright floating -> flat centered antique resting pose
    tilt_x = (1.0 - settle) * (-0.98)
    yaw_y = (1.0 - settle) * (-0.58)
    lift_y = (1.0 - settle) * 1.48
    scale = 0.94 + 0.06 * settle

    # Hinge angle: closed left cover rotated over right cover (+pi rad) -> flat open (0)
    left_hinge = (1.0 - open_p) * math.pi

    def xform(pts, is_left=False):
        q = pts.copy()
        if is_left and left_hinge > 0.001:
            q[:, 1] -= 0.11
            q = rot_z(q, -left_hinge)
            q[:, 1] += 0.11
        q *= scale
        if abs(tilt_x) > 0.001:
            q = rot_x(q, tilt_x)
        if abs(yaw_y) > 0.001:
            q = rot_y(q, yaw_y)
        q[:, 1] += lift_y
        return q

    # Drop hidden outer cover/medallion points once book opens past 90° so pages stay 100% pure!
    lp, lc, ls = book_halves["left"]
    if open_p > 0.45:
        keep_l = lp[:, 1] > -0.05
        lp, lc, ls = lp[keep_l], lc[keep_l], ls[keep_l]
    rp, rc, rs = book_halves["right"]
    sp, sc, ss = book_halves["spine"]

    all_p = np.vstack([xform(lp, True), xform(rp, False), xform(sp, False)])
    all_c = np.vstack([lc, rc, sc])
    all_s = np.concatenate([ls, rs, ss])

    # Subtle glowing golden rim light when opening
    open_burst = math.sin(clamp01((t - 2.95) / 1.4) * math.pi)
    if open_burst > 0.02:
        rng = np.random.default_rng(int(t * 20) + 13)
        n_sp = 64
        sx = (rng.random(n_sp) - 0.5) * 1.8
        sy = 0.35 + rng.random(n_sp) * 1.9
        sz = (rng.random(n_sp) - 0.5) * 1.5
        splat_3d(
            canvas, glow,
            np.stack([sx, sy, sz], axis=1).astype(np.float32),
            np.tile(GOLD_BRIGHT_RGB * (0.9 * open_burst), (n_sp, 1)),
            np.full(n_sp, 2.0, dtype=np.float32),
            basis=basis,
            additive=True,
        )

    splat_3d(
        canvas, glow,
        all_p, all_c, all_s,
        basis=basis,
        solid_radius=2,
        glyph_step=46,
        glyph_seed=int(t * 2),
        max_glyphs=950,
        opacity=appear,
    )
    return open_p


def render_magic_sparkles(canvas, glow, t, rev, seed=909, basis=CAM_BASIS):
    if rev <= 0.01:
        return
    rng = np.random.default_rng(seed)
    n = 48
    ang = rng.random(n) * 2.0 * math.pi + t * (0.28 + rng.random(n) * 0.18)
    rad = 1.65 + rng.random(n) * 1.45
    y0 = 0.55 + rng.random(n) * 3.85
    y = 0.55 + ((y0 - 0.55 + t * 0.18) % 3.85)
    tw = 0.45 + 0.55 * np.sin(t * 3.4 + np.arange(n) * 0.9)
    pts = np.stack([np.cos(ang) * rad, y, np.sin(ang) * rad], axis=1).astype(np.float32)
    cols = (GOLD_BRIGHT_RGB * (tw[:, None] * rev * 0.72)).astype(np.float32)
    splat_3d(canvas, glow, pts, cols, np.full(n, 1.75, dtype=np.float32), basis=basis, additive=True)


# ---------------------------------------------------------------------------
# PAGE 1: CRYSTAL SNOW GLOBE + WALTZING COUPLE + TWIN CANDLESTICKS
# ---------------------------------------------------------------------------
def build_p1_assets():
    rng = np.random.default_rng(1001)
    # 1) Sculpted 3-tier golden pedestal with crimson velvet band & ruby cabochons
    prof = [
        (1.06, 0.34), (1.12, 0.42), (0.99, 0.49), (0.95, 0.57),
        (0.88, 0.63), (0.88, 0.76), (0.82, 0.81), (0.76, 0.90), (0.72, 0.98), (0.0, 0.98),
    ]
    pp, pc = [], []
    for k in range(len(prof) - 1):
        r0, y0 = prof[k]
        r1, y1 = prof[k + 1]
        is_velvet = k in (4, 5)
        for st in np.linspace(0, 1, 18):
            r = r0 + (r1 - r0) * st
            y = y0 + (y1 - y0) * st
            n = max(24, int(r * 155))
            a = np.linspace(0, 2 * math.pi, n, endpoint=False)
            spec = np.power(np.maximum(0.0, np.sin(a - 0.35)), 4.0) * 0.65
            lit = 0.44 + 0.50 * np.maximum(0.0, np.sin(a + 0.2)) + spec
            base_c = LEATHER_RGB * 1.32 if is_velvet else GOLD_RGB
            col = np.clip(base_c * lit[:, None] + spec[:, None] * np.array([255, 245, 200]) * (0.0 if is_velvet else 0.5), 0, 255)
            pp.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
            pc.append(col)
    for by, br, cnt in ((0.42, 1.13, 40), (0.77, 0.85, 34)):
        a = np.linspace(0, 2 * math.pi, cnt, endpoint=False)
        pp.append(np.stack([np.cos(a) * br, np.full_like(a, by), np.sin(a) * br], axis=1))
        pc.append(np.tile(GOLD_BRIGHT_RGB, (cnt, 1)))
    for k in range(12):
        a = k * (2 * math.pi / 12)
        pp.append([[math.cos(a) * 0.90, 0.695, math.sin(a) * 0.90]])
        pc.append([[255.0, 72.0, 98.0]])
    ped_pts = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in pp])
    ped_rgb = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in pc])

    # 2) Symmetrical brass candlesticks with beeswax pillars & melted drips
    cp, cc, flames = [], [], []
    for sx in (-1.48, 1.48):
        prof_c = [(0.34, 0.34), (0.29, 0.42), (0.14, 0.54), (0.09, 0.72), (0.15, 0.90), (0.19, 1.00), (0.10, 1.04), (0.10, 1.74)]
        for k in range(len(prof_c) - 1):
            r0, y0 = prof_c[k]
            r1, y1 = prof_c[k + 1]
            is_wax = k >= 6
            for st in np.linspace(0, 1, 46 if is_wax else 20):
                r = r0 + (r1 - r0) * st
                y = y0 + (y1 - y0) * st
                a = np.linspace(0, 2 * math.pi, 44, endpoint=False)
                spec = np.power(np.maximum(0.0, np.sin(a - 0.3)), 3.0) * 0.45
                lit = 0.52 + 0.48 * np.maximum(0.0, np.sin(a + 0.3)) + (0.0 if is_wax else spec)
                bc = np.array([252.0, 240.0, 212.0]) if is_wax else GOLD_RGB
                cp.append(np.stack([sx + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
                cc.append(np.clip(bc * lit[:, None], 0, 255))
        for da in (0.3, 1.1, 2.2, 3.0):
            dl = np.linspace(0, 0.16 + 0.06 * math.sin(da), 12)
            cp.append(np.stack([sx + np.full_like(dl, math.cos(da) * 0.106), 1.74 - dl, np.full_like(dl, math.sin(da) * 0.106)], axis=1))
            cc.append(np.tile(np.array([255.0, 244.0, 218.0]), (dl.size, 1)))
        flames.append(np.array([sx, 1.79, 0.0], dtype=np.float32))
    cnd_pts = np.vstack(cp).astype(np.float32)
    cnd_rgb = np.vstack(cc).astype(np.float32)

    # 3) Crystal Fresnel Snow Globe (center y=2.16, R=1.22)
    u = rng.random(16000) * 2 * math.pi
    v = np.arccos(2 * rng.random(16000) - 1)
    nx, ny, nz = np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)
    rim = np.power(1.0 - np.abs(nz), 2.1)
    keep = (ny > -0.78) & (rim > 0.16)
    nx, ny, nz, rim = nx[keep], ny[keep], nz[keep], rim[keep]
    warm_ref = np.exp(-(((np.abs(nx) - 0.72) ** 2 + (ny - 0.12) ** 2) / 0.14))
    gl_pts = np.stack([nx * 1.22, 2.16 + ny * 1.22, nz * 1.22], axis=1).astype(np.float32)
    gl_rgb = np.clip(
        np.stack([
            175 + 80 * warm_ref + 65 * rim * np.maximum(0, ny),
            142 + 78 * warm_ref + 60 * rim,
            238 - 40 * warm_ref + 18 * rim,
        ], axis=1) * (rim[:, None] * 0.90 + warm_ref[:, None] * 0.36),
        0, 255
    ).astype(np.float32)

    # 4) Sculpted waltzing couple
    qp, qc = [], []
    for t in np.linspace(0, 1, 68):
        r = 0.44 * math.pow(1 - t, 0.70) + 0.065
        y = 1.00 + t * 0.86
        a = np.linspace(0, 2 * math.pi, max(24, int(r * 150)), endpoint=False)
        pleat = 1.0 + 0.065 * np.cos(a * 14) * (1 - t)
        lit = 0.62 + 0.44 * np.maximum(0.0, np.sin(a + 0.4) * 0.65 + 0.35)
        if t < 0.055:
            col = GOLD_BRIGHT_RGB * lit[:, None]
        elif abs(t - 0.88) < 0.045:
            col = GOLD_RGB * lit[:, None]
        else:
            col = np.array([255.0, 182.0 + t * 44.0, 206.0 + t * 32.0]) * lit[:, None]
        qp.append(np.stack([0.13 + np.cos(a) * r * pleat, np.full_like(a, y), np.sin(a) * r * pleat], axis=1))
        qc.append(np.clip(col, 0, 255))
    for t in np.linspace(0, 1, 20):
        y = 1.85 + t * 0.15
        r = 0.11 - t * 0.018
        a = np.linspace(0, 2 * math.pi, 28, endpoint=False)
        qp.append(np.stack([0.12 + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r * 0.82], axis=1))
        qc.append(np.tile(np.array([255.0, 218.0, 224.0]), (28, 1)))
    for _ in range(800):
        uu, vv = rng.random() * 2 * math.pi, math.acos(2 * rng.random() - 1)
        is_hair = (math.cos(vv) > 0.22) or (math.cos(uu) > 0.35)
        qp.append([[0.11 + math.sin(vv) * math.cos(uu) * 0.11, 2.09 + math.cos(vv) * 0.12, math.sin(vv) * math.sin(uu) * 0.10]])
        qc.append([[72, 42, 28] if is_hair else [255, 214, 186]])
    ta = np.linspace(-1.0, 1.0, 16)
    qp.append(np.stack([0.11 + np.sin(ta) * 0.085, 2.21 + np.cos(ta * 3) * 0.018, np.full_like(ta, 0.075)], axis=1))
    qc.append(np.tile(GOLD_BRIGHT_RGB, (ta.size, 1)))

    for t in np.linspace(0, 1, 66):
        y = 1.00 + t * 1.02
        r = 0.14 if t < 0.54 else 0.19 * (1 - (t - 0.54) * 0.32)
        a = np.linspace(0, 2 * math.pi, 40, endpoint=False)
        is_shirt = (t > 0.68) & (np.sin(a) > 0.60)
        is_gold_btn = (t > 0.50) & (t < 0.68) & (np.abs(np.cos(a)) < 0.12) & (np.sin(a) > 0)
        lit = 0.58 + 0.52 * np.maximum(0.0, np.sin(a + 0.3))
        col = np.array([56.0, 62.0, 92.0]) * lit[:, None]
        col[is_shirt] = np.array([252.0, 248.0, 240.0])
        col[is_gold_btn] = GOLD_BRIGHT_RGB
        qp.append(np.stack([-0.17 + np.cos(a) * r, np.full_like(a, y), np.sin(a) * r * 0.85], axis=1))
        qc.append(np.clip(col, 0, 255))
    for _ in range(800):
        uu, vv = rng.random() * 2 * math.pi, math.acos(2 * rng.random() - 1)
        is_hair = (math.cos(vv) > 0.16) or (math.cos(uu) < -0.32)
        qp.append([[-0.16 + math.sin(vv) * math.cos(uu) * 0.115, 2.20 + math.cos(vv) * 0.125, math.sin(vv) * math.sin(uu) * 0.105]])
        qc.append([[44, 30, 24] if is_hair else [250, 208, 178]])
    at = np.linspace(0, 1, 38)
    qp.append(np.stack([-0.09 + at * 0.22, 1.76 + np.sin(at * math.pi) * 0.08, np.full_like(at, 0.15)], axis=1))
    qc.append(np.tile(np.array([252.0, 212.0, 188.0]), (at.size, 1)))
    cpl_pts = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in qp])
    cpl_rgb = np.vstack([np.asarray(x, dtype=np.float32).reshape(-1, 3) for x in qc])

    # Swirling crystalline snowflakes strictly inside the globe
    n_s = 520
    snow = (
        rng.random(n_s) * 2 * math.pi,
        0.24 + np.power(rng.random(n_s), 0.65) * 0.88,
        1.06 + rng.random(n_s) * 2.08,
        0.22 + rng.random(n_s) * 0.34,
        (0.35 + rng.random(n_s) * 0.72) * rng.choice([-1, 1], n_s),
    )
    return ped_pts, ped_rgb, cnd_pts, cnd_rgb, flames, gl_pts, gl_rgb, cpl_pts, cpl_rgb, snow


def render_p1(t, sphere, book, a):
    ped_p, ped_c, cnd_p, cnd_c, flames, gl_p, gl_c, cpl_p, cpl_c, snow = a
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(canvas, glow, sphere, t)
    render_animated_book(canvas, glow, book, t)

    rev_p = ease_out_cubic(clamp01((t - 3.95) / 1.35))
    if rev_p > 0.01:
        pp = ped_p.copy()
        pp[:, 1] -= (1.0 - rev_p) * 0.60
        splat_3d(canvas, glow, pp, ped_c, np.full(pp.shape[0], 1.7), solid_radius=2, opacity=rev_p)

    rev_c = ease_out_cubic(clamp01((t - 4.75) / 1.25))
    if rev_c > 0.01:
        cp = cnd_p.copy()
        cp[:, 1] -= (1.0 - rev_c) * 0.45
        splat_3d(canvas, glow, cp, cnd_c, np.full(cp.shape[0], 1.6), solid_radius=2, opacity=rev_c)
        flame_p = smoothstep(5.35, 6.25, t)
        if flame_p > 0.01:
            for fp in flames:
                fy = np.linspace(0, 0.42, 72)
                sway = math.sin(t * 7.2 + fp[0]) * 0.042 * (fy / 0.42)
                fx = fp[0] + sway + np.sin(fy * 26 + t * 11) * 0.012
                fcol = np.stack([np.full_like(fy, 255), 242 - fy * 280, 158 - fy * 340], axis=1)
                splat_3d(canvas, glow, np.stack([fx, fp[1] + fy, np.zeros_like(fy)], axis=1), np.clip(fcol, 0, 255), np.full_like(fy, 2.45), additive=True, opacity=flame_p)

    rev_g = ease_out_cubic(clamp01((t - 5.55) / 1.65))
    if rev_g > 0.01:
        waltz = (t - 5.55) * 1.05
        cp_r = rot_y(cpl_p, waltz)
        cp_r[:, 1] += math.sin(t * 3.1) * 0.03 - (1.0 - rev_g) * 0.42
        splat_3d(canvas, glow, cp_r, cpl_c, np.full(cp_r.shape[0], 1.7), solid_radius=2, glyph_step=36, glyph_seed=int(t * 3), opacity=rev_g)
        splat_3d(canvas, glow, gl_p, gl_c, np.full(gl_p.shape[0], 1.25), additive=True, opacity=rev_g)

        rev_s = smoothstep(6.6, 8.2, t)
        if rev_s > 0.01:
            sa, sr, sy0, sspd, ssw = snow
            sy = 1.06 + ((sy0 - 1.06 - t * sspd) % 2.08)
            dy = sy - 2.16
            max_r = np.sqrt(np.maximum(0.02, 1.12 ** 2 - dy ** 2))
            rr = np.minimum(sr, max_r * 0.94)
            aa = sa + t * ssw
            sp = np.stack([np.cos(aa) * rr, sy, np.sin(aa) * rr], axis=1)
            splat_3d(canvas, glow, sp, np.full((sp.shape[0], 3), [230.0, 242.0, 255.0]), np.full(sp.shape[0], 1.55), additive=True, opacity=rev_s)

    render_magic_sparkles(canvas, glow, t, smoothstep(4.2, 6.2, t), seed=101)
    return finalize(canvas, glow, bloom_sigma=4.2, bloom_amt=0.44)


# ---------------------------------------------------------------------------
# PAGE 2: ROYAL SPINNING HORSE CAROUSEL
# ---------------------------------------------------------------------------
def build_p2_assets():
    rng = np.random.default_rng(2002)
    pts, rgb = [], []

    # Stepped gold & crimson-velvet circular platform
    for y, r, col in (
        (0.40, 1.48, LEATHER_RGB * 1.25),
        (0.48, 1.44, GOLD_RGB),
        (0.58, 1.40, np.array([248, 236, 210], dtype=np.float32)),
        (0.63, 1.42, GOLD_RGB),
    ):
        for dy in (-0.018, 0.0, 0.018):
            a = np.linspace(0, 2 * math.pi, 220, endpoint=False)
            pts.append(np.stack([np.cos(a) * r, np.full_like(a, y + dy), np.sin(a) * r], axis=1))
            rgb.append(np.tile(col, (220, 1)))
    rr = np.sqrt(rng.random(3600)) * 1.38
    aa = rng.random(3600) * 2 * math.pi
    pts.append(np.stack([np.cos(aa) * rr, np.full_like(rr, 0.62), np.sin(aa) * rr], axis=1))
    rgb.append(np.tile(np.array([238, 218, 192], dtype=np.float32), (3600, 1)))

    # Central mirrored golden column
    for y in np.linspace(0.62, 2.24, 52):
        a = np.linspace(0, 2 * math.pi, 60, endpoint=False)
        spec = np.power(np.maximum(0, np.sin(a - 0.3)), 3.0) * 0.5
        lit = 0.52 + 0.48 * np.maximum(0, np.sin(a + 0.3)) + spec
        pts.append(np.stack([np.cos(a) * 0.34, np.full_like(a, y), np.sin(a) * 0.34], axis=1))
        rgb.append(np.clip(GOLD_RGB * lit[:, None], 0, 255))

    # Striped crimson & ivory conical canopy
    for t in np.linspace(0, 1, 70):
        r = 1.48 * (1 - t) + 0.05
        y = 2.28 + t * 0.92
        n = max(30, int(r * 195))
        a = np.linspace(0, 2 * math.pi, n, endpoint=False)
        stripe = (np.floor((a / (2 * math.pi)) * 12) % 2) == 0
        lit = 0.68 + 0.38 * np.maximum(0, np.sin(a + 0.4))
        col = np.where(stripe[:, None], np.array([196.0, 32.0, 56.0]), np.array([252.0, 240.0, 224.0])) * lit[:, None]
        pts.append(np.stack([np.cos(a) * r, np.full_like(a, y), np.sin(a) * r], axis=1))
        rgb.append(np.clip(col, 0, 255))

    # Scalloped crimson-and-gold canopy valance & ruby finial
    for k in range(12):
        ac = k * (2 * math.pi / 12)
        da = np.linspace(-math.pi / 12, math.pi / 12, 28)
        aa_s = ac + da
        yy = 2.08 + np.cos(da * 6) * 0.20
        pts.append(np.stack([np.cos(aa_s) * 1.48, yy, np.sin(aa_s) * 1.48], axis=1))
        rgb.append(np.tile(np.array([148, 22, 48], dtype=np.float32), (28, 1)))
        pts.append(np.stack([np.cos(aa_s) * 1.49, yy + 0.045, np.sin(aa_s) * 1.49], axis=1))
        rgb.append(np.tile(GOLD_BRIGHT_RGB, (28, 1)))
    ft = np.linspace(0, 0.54, 34)
    for ox in (-0.02, 0.0, 0.02):
        pts.append(np.stack([np.full_like(ft, ox), 3.20 + ft, np.zeros_like(ft)], axis=1))
        rgb.append(np.where((ft > 0.34)[:, None], np.array([255, 62, 82]), GOLD_BRIGHT_RGB))
    base_pts, base_rgb = np.vstack(pts).astype(np.float32), np.vstack(rgb).astype(np.float32)

    # 6 prancing horses with unified gold-crimson-ivory accents
    horses = []
    saddles = ([186, 26, 50], [218, 162, 48], [136, 22, 44], [218, 162, 48], [186, 26, 50], [136, 22, 44])
    for hi in range(6):
        ang = hi * (2 * math.pi / 6)
        hx, hz = math.cos(ang) * 0.99, math.sin(ang) * 0.99
        tx, tz = -math.sin(ang), math.cos(ang)
        rx_n, rz_n = math.cos(ang), math.sin(ang)
        py = np.linspace(0.62, 2.24, 44)
        pole_p = np.stack([np.full_like(py, hx), py, np.full_like(py, hz)], axis=1).astype(np.float32)
        pole_c = np.tile(GOLD_BRIGHT_RGB, (py.size, 1))
        hp, hc = [], []
        for u in np.linspace(-0.24, 0.24, 30):
            pr = 0.12 * math.sqrt(max(0.06, 1 - (u / 0.27) ** 2))
            for v in np.linspace(0, 2 * math.pi, 18, endpoint=False):
                hp.append([hx + tx * u + rx_n * math.cos(v) * pr * 0.80, 1.36 + math.sin(v) * pr, hz + tz * u + rz_n * math.cos(v) * pr * 0.80])
                hc.append(saddles[hi] if abs(u) < 0.10 and math.sin(v) > -0.15 else [254, 248, 240])
        for s in np.linspace(0, 1, 18):
            nx = 0.16 + s * 0.13
            ny = 1.40 + math.sin(s * math.pi * 0.65) * 0.32
            nr = 0.075 * (1 - s * 0.28)
            for v in np.linspace(0, 2 * math.pi, 12, endpoint=False):
                hp.append([hx + tx * nx + rx_n * math.cos(v) * nr * 0.65, ny + math.sin(v) * nr, hz + tz * nx + rz_n * math.cos(v) * nr * 0.65])
                hc.append(saddles[hi] if math.cos(v) < -0.45 else [254, 248, 240])
        for s in np.linspace(0, 1, 12):
            for dv in (-0.036, -0.018, 0.0, 0.018, 0.036):
                hp.append([hx + tx * (0.29 + s * 0.13), 1.64 - s * 0.065 + dv, hz + tz * (0.29 + s * 0.13)])
                hc.append([254, 248, 240])
        for s in np.linspace(0, 1, 16):
            for off in (-0.025, 0.0, 0.025):
                hp.append([hx + tx * (-0.24 - s * 0.15), 1.38 - s * s * 0.28 + off, hz + tz * (-0.24 - s * 0.15)])
                hc.append(saddles[hi])
        for lp in (((0.16, 1.26), (0.28, 1.10), (0.22, 0.92)), ((0.12, 1.26), (0.18, 1.08), (0.10, 0.94)), ((-0.16, 1.26), (-0.28, 1.07), (-0.31, 0.92)), ((-0.12, 1.26), (-0.18, 1.08), (-0.16, 0.94))):
            for k in range(2):
                for s in np.linspace(0, 1, 10):
                    lx = lp[k][0] + (lp[k + 1][0] - lp[k][0]) * s
                    ly = lp[k][1] + (lp[k + 1][1] - lp[k][1]) * s
                    for w in (-0.014, 0.0, 0.014):
                        hp.append([hx + tx * (lx + w), ly, hz + tz * (lx + w)])
                        hc.append([250, 242, 232])
        horses.append((pole_p, pole_c, np.asarray(hp, dtype=np.float32), np.asarray(hc, dtype=np.float32), hi * 1.05))
    return base_pts, base_rgb, horses


def render_p2(t, sphere, book, a):
    base_p, base_c, horses = a
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(canvas, glow, sphere, t)
    render_animated_book(canvas, glow, book, t)

    rev = ease_out_cubic(clamp01((t - 4.05) / 1.85))
    if rev > 0.01:
        spin = max(0.0, t - 3.95) * 0.88
        bp = rot_y(base_p, spin)
        bp[:, 1] -= (1.0 - rev) * 0.65
        splat_3d(canvas, glow, bp, base_c, np.full(bp.shape[0], 1.7), solid_radius=2, glyph_step=52, glyph_seed=int(t * 3), opacity=rev)
        for pp, pc, hp, hc, ph in horses:
            pr = rot_y(pp, spin)
            pr[:, 1] -= (1.0 - rev) * 0.65
            splat_3d(canvas, glow, pr, pc, np.full(pr.shape[0], 1.6), solid_radius=2, opacity=rev)
            hr = rot_y(hp, spin)
            hr[:, 1] += math.sin(t * 2.8 + ph) * 0.13 - (1.0 - rev) * 0.65
            splat_3d(canvas, glow, hr, hc, np.full(hr.shape[0], 1.8), solid_radius=2, opacity=rev)
        ba = np.linspace(0, 2 * math.pi, 24, endpoint=False) + spin
        bulb_p = np.stack([np.cos(ba) * 1.50, np.full_like(ba, 2.28 - (1.0 - rev) * 0.65), np.sin(ba) * 1.50], axis=1)
        tw = 0.65 + 0.35 * np.sin(t * 5.2 + np.arange(24) * 1.1)
        splat_3d(canvas, glow, bulb_p, GOLD_BRIGHT_RGB * tw[:, None], np.full(24, 2.3), additive=True, opacity=rev)

    render_magic_sparkles(canvas, glow, t, smoothstep(4.2, 6.2, t), seed=202)
    return finalize(canvas, glow, bloom_sigma=4.0, bloom_amt=0.42)


# ---------------------------------------------------------------------------
# SOFTLY FEATHERED 3D HOLOGRAM HELPER (PAGES 3 & 4 — ZERO HARSH RECT EDGES!)
# ---------------------------------------------------------------------------
def compute_soft_feather(us, vs, rx=0.50, ry=0.50, power=1.8, bottom_soft=0.10):
    nx = (us - 0.5) / rx
    ny = (vs - 0.50) / ry
    # Gentle rounded super-ellipse keeps corners/subtitles crisp while melting borders seamlessly into black!
    dist = np.power(np.abs(nx), 4.0) + np.power(np.abs(ny), 4.0)
    mask = np.clip(1.0 - np.power(np.clip(dist - 0.68, 0.0, 1.0) / 0.32, power), 0.0, 1.0)
    bot = np.clip((1.0 - vs) / max(0.01, bottom_soft), 0.0, 1.0)
    return mask * np.power(bot, 0.65)


def build_p3_assets():
    im = cv2.cvtColor(cv2.imread(SRC_P3), cv2.COLOR_BGR2RGB)
    cols, rows = 240, 340
    sm = cv2.resize(im, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)
    lum = 0.299 * sm[:, :, 0] + 0.587 * sm[:, :, 1] + 0.114 * sm[:, :, 2]
    vivid = np.clip(lum[:, :, None] + (sm - lum[:, :, None]) * 1.48, 0, 255)
    vivid = np.clip(np.power(vivid / 255.0, 0.84) * 255.0 * 1.26, 0, 255)
    us, vs = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
    feather = compute_soft_feather(us, vs, rx=0.51, ry=0.51, power=1.5, bottom_soft=0.12)
    keep = (lum * feather) > 5
    u, v = us[keep], vs[keep]
    f_k = feather[keep]
    x = (u - 0.5) * 3.45
    y = 0.56 + (1.0 - v) * 4.20
    z = (lum[keep] / 255.0) * 0.24 - 0.06
    return (
        np.stack([x, y, z], axis=1).astype(np.float32),
        (vivid[keep] * f_k[:, None]).astype(np.float32),
        np.full(x.size, 1.5, dtype=np.float32),
        (u, v, f_k),
    )


def render_p3(t, sphere, book, cloud):
    pts, rgb, sz, (u, v, f_k) = cloud
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(canvas, glow, sphere, t)
    render_animated_book(canvas, glow, book, t)

    rev = ease_out_cubic(clamp01((t - 4.05) / 1.85))
    if rev > 0.01:
        c = rgb.copy()
        wmask = (v > 0.54) & (v < 0.78)
        c[wmask] = np.clip(c[wmask] * (0.86 + 0.26 * np.sin(v[wmask] * 115 - t * 5.0 + u[wmask] * 26))[:, None], 0, 255)
        pp = rot_y(pts, math.sin(t * 0.45) * 0.055)
        pp[:, 1] -= (1.0 - rev) * 0.48
        splat_3d(canvas, glow, pp, c, sz, solid_radius=2, glyph_step=58, glyph_seed=int(t * 2), opacity=rev)
        rng = np.random.default_rng(77)
        sx = (rng.random(52) - 0.5) * 3.8
        sy = 2.8 + rng.random(52) * 1.9
        szz = np.full(52, -0.22)
        tw = 0.5 + 0.5 * np.sin(t * 3.5 + np.arange(52) * 0.8)
        splat_3d(canvas, glow, np.stack([sx, sy, szz], axis=1), np.array([224, 238, 255]) * tw[:, None], np.full(52, 1.85), additive=True, opacity=rev)

    render_magic_sparkles(canvas, glow, t, smoothstep(4.2, 6.2, t), seed=303)
    return finalize(canvas, glow, bloom_sigma=3.8, bloom_amt=0.40)


def build_p4_feather_grid(cols=215, rows=330):
    us, vs = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows))
    feather = compute_soft_feather(us, vs, rx=0.53, ry=0.53, power=1.5, bottom_soft=0.07)
    return cols, rows, us, vs, feather


def render_p4(rgb_frame, t, sphere, book, grid):
    cols, rows, us, vs, feather = grid
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(canvas, glow, sphere, t)
    render_animated_book(canvas, glow, book, t)

    rev = ease_out_cubic(clamp01((t - 4.05) / 1.55))
    if rev > 0.01:
        sm = cv2.resize(rgb_frame, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)
        lum = 0.299 * sm[:, :, 0] + 0.587 * sm[:, :, 1] + 0.114 * sm[:, :, 2]
        vivid = np.clip(lum[:, :, None] + (sm - lum[:, :, None]) * 1.38, 0, 255)
        vivid = np.clip(np.power(vivid / 255.0, 0.90) * 255.0 * 1.15, 0, 255)
        keep = (lum * feather) > 9
        u, v = us[keep], vs[keep]
        f_k = feather[keep]
        x = (u - 0.5) * 2.90
        y = 0.72 + (1.0 - v) * 4.08 - (1.0 - rev) * 0.36
        z = (lum[keep] / 255.0) * 0.12
        pts = np.stack([x, y, z], axis=1).astype(np.float32)
        pts = rot_y(pts, math.sin(t * 0.35) * 0.03)
        splat_3d(canvas, glow, pts, vivid[keep] * f_k[:, None], np.full(x.size, 1.5), solid_radius=2, glyph_step=76, glyph_seed=int(t * 2), opacity=rev)

    render_magic_sparkles(canvas, glow, t, smoothstep(4.2, 6.2, t), seed=404)
    return finalize(canvas, glow, bloom_sigma=3.0, bloom_amt=0.34)


# ---------------------------------------------------------------------------
# VIDEO ENCODER (EXACT P5–P9 SPEC: 720x928 @ 30fps, 15.0s, AAC 44100 Hz)
# ---------------------------------------------------------------------------
def open_writer(out_path, audio_src, pad_audio=False, crf=21):
    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}", "-r", str(FPS), "-i", "-",
    ]
    if audio_src and os.path.exists(audio_src):
        cmd += ["-i", audio_src, "-map", "0:v:0", "-map", "1:a:0"]
        if pad_audio:
            cmd += ["-af", f"apad=whole_dur={DURATION:.2f}"]
        cmd += ["-c:a", "aac", "-ar", "44100", "-ac", "2", "-b:a", "128k"]
    cmd += [
        "-t", f"{DURATION:.2f}",
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1",
        "-preset", "medium", "-crf", str(crf), "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", out_path,
    ]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)


def run_previews(out_dir=None):
    pdir = out_dir or os.path.join(ROOT_DIR, "scripts", "previews")
    os.makedirs(pdir, exist_ok=True)
    sphere = build_intro_sphere()
    book = build_book_halves()

    # Check Act 1 sphere, Act 2 opening book, and Act 4 full scene for P1–P4!
    p1a = build_p1_assets()
    p2a = build_p2_assets()
    p3a = build_p3_assets()
    p4g = build_p4_feather_grid()
    cap = cv2.VideoCapture(SRC_P4)
    cap.set(cv2.CAP_PROP_POS_FRAMES, 180)
    _, f4 = cap.read()
    cap.release()
    f4_rgb = cv2.cvtColor(f4, cv2.COLOR_BGR2RGB)

    # Save timeline preview for Page 1
    row1 = [cv2.resize(cv2.cvtColor(render_p1(ts, sphere, book, p1a), cv2.COLOR_RGB2BGR), (240, 310)) for ts in (0.9, 2.5, 4.2, 7.5, 11.5)]
    cv2.imwrite(os.path.join(pdir, "p1_unified_timeline.jpg"), np.hstack(row1), [int(cv2.IMWRITE_JPEG_QUALITY), 92])

    # Save full showcase comparison across P1–P4
    tiles = [
        ("P1 Globe", render_p1(11.5, sphere, book, p1a)),
        ("P2 Carousel", render_p2(11.5, sphere, book, p2a)),
        ("P3 Night Shore", render_p3(11.5, sphere, book, p3a)),
        ("P4 Video", render_p4(f4_rgb, 11.5, sphere, book, p4g)),
    ]
    out_tiles = []
    for label, rgb in tiles:
        bgr = cv2.resize(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), (300, 386))
        cv2.putText(bgr, label, (10, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (140, 225, 255), 2, cv2.LINE_AA)
        out_tiles.append(bgr)
    cv2.imwrite(os.path.join(pdir, "p1_4_unified_preview.jpg"), np.hstack(out_tiles), [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    print("Saved previews to", pdir, flush=True)


def render_page(page_num):
    os.makedirs(OUT_DIR, exist_ok=True)
    sphere = build_intro_sphere(700 + page_num)
    book = build_book_halves(40 + page_num)
    t0 = time.time()

    if page_num == 1:
        out_tmp = os.path.join(OUT_DIR, "page1_unified.tmp.mp4")
        out_final = os.path.join(OUT_DIR, "page1_unified.mp4")
        assets = build_p1_assets()
        w = open_writer(out_tmp, AUDIO_P1, pad_audio=False)
        for fi in range(TOTAL_FRAMES):
            w.stdin.write(render_p1(fi / FPS, sphere, book, assets).tobytes())
        w.stdin.close()
        rc = w.wait()
    elif page_num == 2:
        out_tmp = os.path.join(OUT_DIR, "page2_unified.tmp.mp4")
        out_final = os.path.join(OUT_DIR, "page2_unified.mp4")
        assets = build_p2_assets()
        w = open_writer(out_tmp, AUDIO_P2, pad_audio=False)
        for fi in range(TOTAL_FRAMES):
            w.stdin.write(render_p2(fi / FPS, sphere, book, assets).tobytes())
        w.stdin.close()
        rc = w.wait()
    elif page_num == 3:
        out_tmp = os.path.join(OUT_DIR, "page3_unified.tmp.mp4")
        out_final = os.path.join(OUT_DIR, "page3_unified.mp4")
        assets = build_p3_assets()
        w = open_writer(out_tmp, AUDIO_P3, pad_audio=False)
        for fi in range(TOTAL_FRAMES):
            w.stdin.write(render_p3(fi / FPS, sphere, book, assets).tobytes())
        w.stdin.close()
        rc = w.wait()
    elif page_num == 4:
        out_tmp = os.path.join(OUT_DIR, "page4_unified.tmp.mp4")
        out_final = os.path.join(OUT_DIR, "page4_unified.mp4")
        grid = build_p4_feather_grid()
        cap = cv2.VideoCapture(SRC_P4)
        last_rgb = None
        w = open_writer(out_tmp, SRC_P4, pad_audio=True)
        for fi in range(TOTAL_FRAMES):
            ret, fr = cap.read()
            if ret:
                last_rgb = cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)
            w.stdin.write(render_p4(last_rgb, fi / FPS, sphere, book, grid).tobytes())
        cap.release()
        w.stdin.close()
        rc = w.wait()
    else:
        raise ValueError(f"Unsupported page number: {page_num}")

    if rc != 0 or not os.path.exists(out_tmp) or os.path.getsize(out_tmp) < 10000:
        raise RuntimeError(f"Encoding page {page_num} failed (rc={rc})")
    # Atomic replace (with clear log filename)
    if os.path.exists(out_final):
        try:
            os.replace(out_tmp, out_final)
        except PermissionError:
            os.remove(out_final)
            os.replace(out_tmp, out_final)
    else:
        os.replace(out_tmp, out_final)
    print(
        f"[page{page_num}_unified.mp4] OK | frames={TOTAL_FRAMES} | {OUT_W}x{OUT_H}@{FPS}fps | "
        f"size={os.path.getsize(out_final)/1024/1024:.2f}MB | {time.time()-t0:.1f}s",
        flush=True,
    )


def main():
    args = sys.argv[1:]
    if args and args[0] == "preview":
        out_dir = args[1] if len(args) > 1 else None
        run_previews(out_dir)
    elif args:
        for a in args:
            render_page(int(a))
    else:
        for p in (1, 2, 3, 4):
            render_page(p)


if __name__ == "__main__":
    main()
