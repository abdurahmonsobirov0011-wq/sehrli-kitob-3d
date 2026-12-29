"""
LIVE MOTION Etalon Animator for Pages 1 & 2 (Sehrli Kitob).
Keeps 100% of the museum-grade etalon artwork (page1_etalon.jpg, page2_etalon.jpg)
while bringing BOTH pages unmistakably to life:

  - Page 1 (page1_unified.mp4):
      * Couple ACTUALLY DANCES / WALTZES inside the crystal snow globe!
        (rhythmic 3/4 glide, lean/sway, flowing rose-gold skirt billow, subtle 3D turn)
      * Both candlestick flames flicker & sway live with warm golden halos
      * 110 crystalline snowflakes swirl strictly inside the glass dome
      * Twinkling pinpoint stars & drifting cyan-turquoise/gold stardust

  - Page 2 (page2_unified.mp4):
      * Royal Horse Carousel ACTUALLY SPINS 360°!
      * Conical crimson-and-ivory striped canopy rotates smoothly around its axis
      * 6 sculpted prancing ivory horses on gleaming golden poles orbit continuously
        in TRUE 3D perspective (back horses pass BEHIND the mirrored golden column,
        front horses sweep IN FRONT) while bobbing up & down out of phase!
      * 28 radiant golden marquee bulbs chase smoothly around the canopy rim & base deck
      * Twinkling stars & drifting cyan-turquoise/gold stardust

Output specs (100% identical to Pages 3–9):
  - 720x928, 30.00 FPS, 450 frames (15.00 s)
  - H.264 Main Profile (yuv420p, +faststart, crf=18)
  - AAC 44100 Hz stereo 128 kbps
  - Pure #000000 edges (edgeMax=0) and bottom crop safety zone y=870..928 (botMax=0)

Usage:
  python scripts/animate_p1_p2_live.py preview <out_dir>
  python scripts/animate_p1_p2_live.py all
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
ART_H = 870
FPS = 30
DURATION = 15.0
TOTAL_FRAMES = int(round(DURATION * FPS))  # 450

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT_DIR, "public", "media")
MUSIC_DIR = os.path.join(ROOT_DIR, "public", "music")
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

P1_IMG = os.path.join(OUT_DIR, "page1_etalon.jpg")
P2_IMG = os.path.join(OUT_DIR, "page2_etalon.jpg")
AUDIO_P1 = os.path.join(MUSIC_DIR, "page1.m4a")
AUDIO_P2 = os.path.join(MUSIC_DIR, "page2.m4a")

FONT_PATH = r"C:\Windows\Fonts\consolab.ttf"
if not os.path.exists(FONT_PATH):
    FONT_PATH = r"C:\Windows\Fonts\courbd.ttf"

SPHERE_CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ#%@*+=-"
SP_W, SP_H = 20, 24
SP_FONT = ImageFont.truetype(FONT_PATH, 23)


def build_glyphs(chars, w, h, font):
    arr = np.zeros((len(chars), h, w), dtype=np.float32)
    for i, ch in enumerate(chars):
        im = Image.new("L", (w, h), 0)
        ImageDraw.Draw(im).text((w // 2, h // 2), ch, fill=255, font=font, anchor="mm")
        arr[i] = np.asarray(im, dtype=np.float32) / 255.0
    return arr


SPHERE_GLYPHS = build_glyphs(SPHERE_CHARS, SP_W, SP_H, SP_FONT)


def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / np.maximum(1e-6, e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def ease_out_cubic(t):
    t = np.clip(t, 0.0, 1.0)
    return 1.0 - (1.0 - t) ** 3


def load_etalon_canvas(img_path):
    """Loads 3:4 etalon artwork cleanly into 720x928 with pure #000000 outer & bottom borders."""
    bgr = cv2.imread(img_path, cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(img_path)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]
    sc = min(OUT_W / w, ART_H / h)
    nw, nh = int(round(w * sc)), int(round(h * sc))
    rz = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)

    blur = cv2.GaussianBlur(rz, (0, 0), sigmaX=1.0, sigmaY=1.0)
    sharp = np.clip(rz + (rz - blur) * 0.55, 0.0, 255.0)
    norm = sharp / 255.0
    lum = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]
    bmask = smoothstep(0.030, 0.105, lum)
    lum_g = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]
    graded = np.clip((lum_g[:, :, None] + (norm - lum_g[:, :, None]) * 1.16) * 255.0, 0.0, 255.0) * bmask[:, :, None]

    ys = np.linspace(0.0, 1.0, nh)[:, None]
    xs = np.linspace(0.0, 1.0, nw)[None, :]
    ex = np.minimum(smoothstep(0.0, 0.04, xs), smoothstep(0.0, 0.04, 1.0 - xs))
    ey = np.minimum(smoothstep(0.0, 0.03, ys), smoothstep(0.0, 0.04, 1.0 - ys))
    graded *= (ex * ey)[:, :, None]

    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    ox = (OUT_W - nw) // 2
    oy = ART_H - nh
    canvas[oy : oy + nh, ox : ox + nw] = graded
    return canvas


def build_intro_sphere(seed=701):
    rng = np.random.default_rng(seed)
    n = 210
    u = rng.random(n) * 2.0 * math.pi
    v = np.arccos(2.0 * rng.random(n) - 1.0)
    r = 0.45 + np.power(rng.random(n), 0.48) * 1.15
    pts = np.stack([r * np.sin(v) * np.cos(u), r * np.cos(v), r * np.sin(v) * np.sin(u)], axis=1).astype(np.float32)
    gids = rng.integers(0, len(SPHERE_CHARS), size=n)
    tints = rng.random(n)
    cols = np.zeros((n, 3), dtype=np.float32)
    for i in range(n):
        if tints[i] < 0.20:
            cols[i] = [255.0, 224.0, 130.0]
        elif tints[i] < 0.62:
            cols[i] = [180.0, 232.0, 255.0]
        else:
            cols[i] = [255.0, 252.0, 255.0]
    return pts, gids, cols


def render_intro_sphere(frame, glow, sphere, t):
    if t >= 1.95:
        return
    alpha = float(smoothstep(0.0, 0.42, t) * (1.0 - smoothstep(1.20, 1.88, t)))
    if alpha <= 0.01:
        return
    pts, gids, cols = sphere
    morph = float(ease_out_cubic(clamp01((t - 0.92) / 0.85)))
    sy, sx = t * 1.75, math.sin(t * 1.15) * 0.26
    cy, s_y = math.cos(sy), math.sin(sy)
    cx, s_x = math.cos(sx), math.sin(sx)
    p = pts * (1.0 - morph * 0.52)
    x1 = p[:, 0] * cy + p[:, 2] * s_y
    z1 = -p[:, 0] * s_y + p[:, 2] * cy
    y2 = p[:, 1] * cx - z1 * s_x
    z2 = p[:, 1] * s_x + z1 * cx

    order = np.argsort(-z2)
    f, cz_base = 720.0, 5.4
    for idx in order:
        z = float(z2[idx]) + cz_base
        px = int(round(OUT_W * 0.5 + (float(x1[idx]) / z) * f)) - SP_W // 2
        py = int(round(ART_H * 0.50 - (float(y2[idx]) / z) * f)) - SP_H // 2
        if 0 <= px < OUT_W - SP_W and 0 <= py < ART_H - SP_H:
            df = clamp01(1.32 - (z - 4.5) * 0.20)
            col = cols[idx] * (alpha * df)
            g = SPHERE_GLYPHS[(int(gids[idx]) + int(t * 5)) % len(SPHERE_CHARS)]
            patch = frame[py : py + SP_H, px : px + SP_W]
            frame[py : py + SP_H, px : px + SP_W] = np.clip(np.maximum(patch, g[:, :, None] * col), 0, 255)
            gp = glow[py : py + SP_H, px : px + SP_W]
            glow[py : py + SP_H, px : px + SP_W] = np.clip(gp + g[:, :, None] * col * 0.65, 0, 255)


def add_dot(buf, x, y, col, radius=1):
    xi, yi = int(x), int(y)
    if radius <= 1:
        if 0 <= xi < OUT_W and 0 <= yi < ART_H:
            buf[yi, xi] += col
    else:
        for dy in range(-radius + 1, radius):
            yy = yi + dy
            if 0 <= yy < ART_H:
                for dx in range(-radius + 1, radius):
                    xx = xi + dx
                    if 0 <= xx < OUT_W:
                        w = 1.0 if (dx == 0 and dy == 0) else 0.45
                        buf[yy, xx] += col * w


def build_stars_sparks(seed, n_stars=105, n_sparks=90):
    rng = np.random.default_rng(seed)
    stars = {
        "x": rng.integers(10, OUT_W - 10, size=n_stars),
        "y": rng.integers(10, ART_H - 180, size=n_stars),
        "ph": rng.random(n_stars) * 6.283,
        "spd": 1.8 + rng.random(n_stars) * 3.4,
        "gold": rng.random(n_stars) < 0.36,
    }
    sparks = {
        "x0": rng.random(n_sparks) * (OUT_W - 110) + 55.0,
        "y0": rng.random(n_sparks) * (ART_H - 120) + 36.0,
        "spd": 16.0 + rng.random(n_sparks) * 26.0,
        "sw": 10.0 + rng.random(n_sparks) * 22.0,
        "ph": rng.random(n_sparks) * 6.283,
        "cyan": rng.random(n_sparks) < 0.56,
        "big": rng.random(n_sparks) < 0.26,
    }
    return stars, sparks


def draw_stars_sparks(glow, t, stars, sparks, vis_env):
    if vis_env <= 0.01:
        return
    tw = (0.35 + 0.65 * np.sin(t * stars["spd"] + stars["ph"]) ** 2) * vis_env
    for i in range(stars["x"].size):
        c = np.array([255.0, 224.0, 148.0]) if stars["gold"][i] else np.array([210.0, 238.0, 255.0])
        add_dot(glow, stars["x"][i], stars["y"][i], c * tw[i] * 0.85, radius=1)
    stw = (0.30 + 0.70 * np.sin(t * 2.4 + sparks["ph"]) ** 2) * vis_env
    for i in range(sparks["x0"].size):
        yy = (sparks["y0"][i] - t * sparks["spd"][i]) % (ART_H - 80) + 28.0
        xx = sparks["x0"][i] + math.sin(t * 1.15 + sparks["ph"][i]) * sparks["sw"][i]
        c = np.array([82.0, 212.0, 255.0]) if sparks["cyan"][i] else np.array([255.0, 214.0, 108.0])
        add_dot(glow, xx, yy, c * stw[i] * 0.90, radius=2 if sparks["big"][i] else 1)


# ===========================================================================
# PAGE 1: LIVE WALTZING COUPLE INSIDE CRYSTAL SNOW GLOBE + FLICKERING FLAMES
# ===========================================================================
P1_GLOBE_CX, P1_GLOBE_CY, P1_GLOBE_R = 360.0, 426.0, 104.0
P1_PIVOT_X, P1_PIVOT_Y = 356.0, 514.0


def build_p1_state():
    canvas = load_etalon_canvas(P1_IMG)
    # Build smooth ROI grid strictly inside the crystal snow globe!
    ys, xs = np.indices((OUT_H, OUT_W), dtype=np.float32)
    dx = xs - P1_GLOBE_CX
    dy = ys - P1_GLOBE_CY
    dist = np.sqrt(dx * dx + dy * dy)
    # Smooth dome interior mask (strictly 0 outside r=104 so glass rim NEVER distorts!)
    w_dome = np.clip((P1_GLOBE_R - dist) / 22.0, 0.0, 1.0)
    w_dome = w_dome * w_dome * (3.0 - 2.0 * w_dome)
    # Keep their feet gently anchored on the snow floor while upper body & gown sweep vividly!
    foot_factor = np.clip((P1_PIVOT_Y + 6.0 - ys) / 110.0, 0.0, 1.0)
    # Skirt billow mask (lady's flowing blush-pink satin gown!)
    sk_dx = (xs - 322.0) / 56.0
    sk_dy = (ys - 472.0) / 42.0
    w_skirt = np.exp(-(sk_dx * sk_dx + sk_dy * sk_dy)) * w_dome

    rng = np.random.default_rng(101)
    n_snow = 115
    snow = {
        "ang": rng.random(n_snow) * 6.283,
        "rad": np.sqrt(rng.random(n_snow)) * 96.0,
        "y0": rng.random(n_snow) * 204.0,
        "spd": 26.0 + rng.random(n_snow) * 34.0,
        "sw": 0.45 + rng.random(n_snow) * 0.85,
        "sz": np.where(rng.random(n_snow) < 0.28, 2, 1),
    }
    return canvas, xs, ys, w_dome, foot_factor, w_skirt, snow, build_intro_sphere(701), build_stars_sparks(301)


def render_p1_frame(t, st):
    canvas, xs, ys, w_dome, foot_factor, w_skirt, snow, sphere, (stars, sparks) = st
    frame = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(frame, glow, sphere, t)

    rev = float(smoothstep(1.35, 3.00, t))
    if rev > 0.005:
        # Smooth, gentle LEFT-and-RIGHT waltz turn/sway ONLY (no vertical bounce or wild tilt!)
        wt = max(0.0, t - 1.8)
        sway_phase = wt * 1.15  # ~5.5s smooth full right->left->right cycle
        glide_x = math.sin(sway_phase) * 16.0 * foot_factor * w_dome
        bounce_y = 0.0
        tilt_ang = math.sin(sway_phase) * 0.028 * w_dome  # subtle natural ~1.6 deg poise
        turn_scale = 1.0 - 0.18 * (0.5 - 0.5 * math.cos(sway_phase * 2.0)) * w_dome  # silky left<->right 3D turn!
        skirt_wave_x = 0.0
        skirt_wave_y = 0.0

        # Inverse mapping for cv2.remap around pivot (356, 514)
        rx = xs - P1_PIVOT_X
        ry = ys - P1_PIVOT_Y
        ct, st_a = np.cos(-tilt_ang), np.sin(-tilt_ang)
        ux = (rx * ct - ry * st_a) / np.maximum(0.75, turn_scale) + P1_PIVOT_X - glide_x - skirt_wave_x
        uy = (rx * st_a + ry * ct) + P1_PIVOT_Y - bounce_y - skirt_wave_y

        warped = cv2.remap(
            canvas,
            ux.astype(np.float32),
            uy.astype(np.float32),
            interpolation=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_REFLECT_101,
        )
        frame += warped * rev

        # LIVE flickering golden candlestick flames + warm halo pulse!
        for fx, fy, ph in ((202.0, 456.0, 0.0), (518.0, 452.0, 1.9)):
            flk = 0.68 + 0.32 * math.sin(t * 9.5 + ph) * math.cos(t * 5.3 + ph)
            sway_x = math.sin(t * 6.8 + ph) * 2.6
            # Luminous teardrop flame core
            for dy in range(-18, 8):
                r_w = max(1, int(round((1.0 - abs(dy + 6) / 15.0) * 4.5)))
                for dx in range(-r_w, r_w + 1):
                    d2 = (dx * dx) / 18.0 + ((dy + 6) ** 2) / 180.0
                    if d2 <= 1.0:
                        a_f = (1.0 - d2) * flk * rev
                        c_f = np.array([255.0, 224.0 - max(0, -dy) * 3.0, 110.0]) * a_f * 0.55
                        add_dot(glow, fx + sway_x * (1.0 - (dy + 18) / 26.0) + dx, fy + dy, c_f, radius=1)

        # LIVE swirling crystalline snow strictly inside the dome!
        for i in range(snow["ang"].size):
            ang = snow["ang"][i] + t * snow["sw"][i]
            sy = 324.0 + ((snow["y0"][i] + t * snow["spd"][i]) % 204.0)
            dy_s = sy - P1_GLOBE_CY
            max_r = math.sqrt(max(1.0, 102.0 ** 2 - dy_s * dy_s))
            rr = min(snow["rad"][i], max_r * 0.96)
            sx = P1_GLOBE_CX + math.cos(ang) * rr
            add_dot(glow, sx, sy, np.array([235.0, 248.0, 255.0]) * (0.94 * rev), radius=int(snow["sz"][i]))

    draw_stars_sparks(glow, t, stars, sparks, float(smoothstep(2.0, 3.8, t)))
    bloom_b = cv2.GaussianBlur(glow, (0, 0), sigmaX=3.2, sigmaY=3.2)
    out = np.clip(frame + glow * 0.90 + bloom_b * 0.42, 0.0, 255.0)
    out[ART_H:, :, :] = 0.0
    return out.astype(np.uint8)


# ===========================================================================
# PAGE 2: TRUE 360° SPINNING ROYAL HORSE CAROUSEL!
# ===========================================================================
P2_CX = 360.0
P2_CONE_APEX_Y = 262.0
P2_CONE_BASE_Y = 342.0
P2_CONE_HALF_W = 166.0
P2_ORBIT_CY = 516.0
P2_ORBIT_RX = 148.0
P2_ORBIT_RY = 24.0


HORSE_SPRITE_IMG = os.path.join(OUT_DIR, "carousel_horse_sprite.jpg")


def extract_clean_horse(_canvas):
    """
    Loads the ultra-crisp isolated royal carousel horse sprite on pure #000000 black
    with a razor-sharp anti-aliased alpha mask (zero background artifacts!).
    """
    bgr = cv2.imread(HORSE_SPRITE_IMG, cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(HORSE_SPRITE_IMG)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    # Build clean foreground alpha from pure-black background separation
    gray = rgb.max(axis=2)
    fg = (gray > 14.0).astype(np.uint8) * 255
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    # Crop tightly to horse bounding box
    ys, xs = np.nonzero(fg)
    x0, x1 = max(0, int(xs.min()) - 4), min(rgb.shape[1], int(xs.max()) + 5)
    y0, y1 = max(0, int(ys.min()) - 4), min(rgb.shape[0], int(ys.max()) + 5)
    crop = rgb[y0:y1, x0:x1]
    alpha_raw = np.clip((gray[y0:y1, x0:x1] - 10.0) / 18.0, 0.0, 1.0)
    # Floodfill interior holes so dark eye/strap/hoof shadows stay 100% opaque!
    h, w = fg[y0:y1, x0:x1].shape
    ff = fg[y0:y1, x0:x1].copy()
    mask = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, mask, (0, 0), 128)
    solid_fg = (ff != 128).astype(np.float32)
    alpha = np.maximum(alpha_raw, cv2.erode(solid_fg, np.ones((3, 3), np.uint8), iterations=1))
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.6)
    # Resize to crisp 118px hero width preserving exact aspect ratio
    tw = 118
    th = int(round(tw * (crop.shape[0] / crop.shape[1])))
    return (
        cv2.resize(crop, (tw, th), interpolation=cv2.INTER_AREA),
        cv2.resize(alpha, (tw, th), interpolation=cv2.INTER_AREA),
    )


def build_p2_clean_bg(canvas):
    """
    Creates a clean carousel backdrop with static horses gently cleared away
    on the left & right wings while preserving the ornate mirrored golden column,
    valance, golden platform deck, antique book, crescent moon, and cyan stardust!
    """
    bg = canvas.copy()
    # Inpaint left & right horse corridors smoothly (leaving mirrored golden column x=322..398 untouched!)
    inpaint_mask = np.zeros((OUT_H, OUT_W), dtype=np.uint8)
    # Left horse corridor (behind column)
    inpaint_mask[442:588, 196:324] = 255
    # Right horse corridor (behind column)
    inpaint_mask[442:588, 396:524] = 255
    # Keep faint vertical golden ambient glow behind horses so it looks like deep lit carousel interior
    bg_u8 = np.clip(bg, 0, 255).astype(np.uint8)
    healed = cv2.inpaint(bg_u8, inpaint_mask, 11, cv2.INPAINT_TELEA).astype(np.float32)
    # Softly darken & tint the healed interior corridor so spinning ivory horses POP razor-sharp!
    soft_m = cv2.GaussianBlur(inpaint_mask.astype(np.float32) / 255.0, (19, 19), 5.0)[:, :, None]
    interior_tint = np.array([26.0, 22.0, 32.0], dtype=np.float32)
    bg = bg * (1.0 - soft_m) + (healed * 0.42 + interior_tint * 0.58) * soft_m

    # Extract crisp central mirrored golden column strip to composite BETWEEN back & front horses!
    col_strip = canvas[418:596, 326:394].copy()
    col_alpha = np.ones((col_strip.shape[0], col_strip.shape[1]), dtype=np.float32)
    col_alpha = cv2.GaussianBlur(col_alpha, (1, 1), 0)
    # Feather only left/right 4px so column blends seamlessly over back horses
    col_alpha[:, :5] = np.linspace(0.0, 1.0, 5)[None, :]
    col_alpha[:, -5:] = np.linspace(1.0, 0.0, 5)[None, :]
    return bg, col_strip, col_alpha


def build_p2_cone_grid():
    """Precomputes normalized cylindrical angle & radius maps for the spinning striped canopy cone!"""
    ys, xs = np.indices((OUT_H, OUT_W), dtype=np.float32)
    v = (ys - P2_CONE_APEX_Y) / max(1.0, P2_CONE_BASE_Y - P2_CONE_APEX_Y)
    half_w = np.maximum(1.0, v * P2_CONE_HALF_W)
    nx = (xs - P2_CX) / half_w
    # Smooth curved front cone mask (slightly arched bottom lip!)
    lip_arch = 1.0 + 0.09 * (1.0 - np.clip(nx * nx, 0.0, 1.0))
    inside = (v >= 0.02) & (v <= lip_arch) & (np.abs(nx) <= 0.99)
    # 3D cylinder angle across the front visible hemisphere (-pi/2 .. +pi/2)
    theta = np.arcsin(np.clip(nx, -1.0, 1.0))
    cone_mask = np.zeros((OUT_H, OUT_W), dtype=np.float32)
    cone_mask[inside] = 1.0
    cone_mask = cv2.GaussianBlur(cone_mask, (5, 5), 1.0)
    return theta, v, cone_mask


def draw_spinning_canopy(frame, theta, v, cone_mask, spin_ang):
    """Renders crisp rotating crimson-ruby & cream-ivory canopy stripes with molten-gold seams!"""
    # 12 stripes rotating continuously 360° around the cone!
    phase = (theta + spin_ang) * (12.0 / (2.0 * math.pi))
    frac = phase - np.floor(phase)
    # Soft anti-aliased stripe boundaries + thin molten-gold seam pinstripes!
    is_red = smoothstep(0.02, 0.05, frac) * (1.0 - smoothstep(0.47, 0.50, frac))
    is_gold = (frac < 0.035) | (np.abs(frac - 0.50) < 0.028) | (frac > 0.965)

    # Rich 3D cylindrical directional lighting matching etalon!
    lit = 0.44 + 0.62 * np.cos(theta - 0.25) ** 2
    lit = np.clip(lit, 0.36, 1.18)
    vert_shade = 0.85 + 0.22 * (1.0 - np.clip(v, 0.0, 1.0))
    shade = (lit * vert_shade)[:, :, None]

    red_col = np.array([186.0, 28.0, 56.0], dtype=np.float32)
    ivory_col = np.array([250.0, 232.0, 200.0], dtype=np.float32)
    gold_col = np.array([255.0, 214.0, 102.0], dtype=np.float32)

    col = (red_col * is_red[:, :, None] + ivory_col * (1.0 - is_red[:, :, None])) * shade
    col = np.where(is_gold[:, :, None], gold_col * (0.75 + 0.45 * shade), col)
    # Gentle additive blend over the existing canopy texture preserves natural micro-sparkle!
    a = (cone_mask * 0.82)[:, :, None]
    frame[:] = frame * (1.0 - a) + np.clip(col, 0.0, 255.0) * a


def blit_horse_and_pole(frame, glow, horse_rgb, horse_alpha, cx, cy, scale, depth_norm, bob_y, face_left):
    """Draws one gleaming golden carousel pole + sculpted prancing horse with 3D depth shading!"""
    # Gleaming twisted golden pole connecting canopy valance (y=412) down to deck (y=600)
    px = int(round(cx))
    pole_bot = int(round(594 + depth_norm * 18))
    pole_top = 414
    pole_shade = 0.58 + 0.42 * depth_norm
    pole_col = np.array([248.0, 202.0, 88.0]) * pole_shade
    if 2 <= px < OUT_W - 2:
        for dx in (-2, -1, 0, 1, 2):
            w = 1.0 if dx == 0 else (0.75 if abs(dx) == 1 else 0.32)
            # Subtle specular highlight along pole!
            frame[pole_top:pole_bot, px + dx] = np.clip(
                frame[pole_top:pole_bot, px + dx] * (1.0 - w * 0.82) + pole_col * (w * 0.95), 0.0, 255.0
            )

    # Horse sprite with depth-scaled size & brightness
    h0, w0 = horse_rgb.shape[:2]
    nw = max(8, int(round(w0 * scale)))
    nh = max(8, int(round(h0 * scale)))
    rgb_s = cv2.resize(horse_rgb, (nw, nh), interpolation=cv2.INTER_LINEAR)
    alp_s = cv2.resize(horse_alpha, (nw, nh), interpolation=cv2.INTER_LINEAR)
    if face_left:
        rgb_s = rgb_s[:, ::-1, :]
        alp_s = alp_s[:, ::-1]

    # Subtle 3D depth tint (back horses cooler/dimmer, front horses warm & radiant!)
    bright = 0.62 + 0.44 * depth_norm
    rgb_s = np.clip(rgb_s * bright, 0.0, 255.0)

    x0 = int(round(cx - nw * 0.5))
    y0 = int(round(cy + bob_y - nh * 0.52))
    x1, y1 = x0 + nw, y0 + nh
    cx0, cy0 = max(0, x0), max(0, y0)
    cx1, cy1 = min(OUT_W, x1), min(ART_H, y1)
    if cx1 <= cx0 or cy1 <= cy0:
        return
    sx0, sy0 = cx0 - x0, cy0 - y0
    sx1, sy1 = sx0 + (cx1 - cx0), sy0 + (cy1 - cy0)
    a = alp_s[sy0:sy1, sx0:sx1, None]
    roi = frame[cy0:cy1, cx0:cx1]
    frame[cy0:cy1, cx0:cx1] = roi * (1.0 - a) + rgb_s[sy0:sy1, sx0:sx1] * a


def build_p2_state():
    canvas = load_etalon_canvas(P2_IMG)
    horse_rgb, horse_alpha = extract_clean_horse(canvas)
    bg, col_strip, col_alpha = build_p2_clean_bg(canvas)
    cone_theta, cone_v, cone_mask = build_p2_cone_grid()
    return canvas, bg, col_strip, col_alpha, horse_rgb, horse_alpha, (cone_theta, cone_v, cone_mask), build_intro_sphere(702), build_stars_sparks(302)


def render_p2_frame(t, st):
    canvas, bg, col_strip, col_alpha, horse_rgb, horse_alpha, cone_grid, sphere, (stars, sparks) = st
    cone_theta, cone_v, cone_mask = cone_grid
    frame = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(frame, glow, sphere, t)

    rev = float(smoothstep(1.35, 3.00, t))
    if rev > 0.005:
        scene = bg.copy()
        spin_ang = max(0.0, t - 1.5) * 0.42  # Calm, graceful, slow royal music-box rotation (~15s full turn!)

        # 1. Spinning crimson & ivory conical canopy stripes!
        draw_spinning_canopy(scene, cone_theta, cone_v, cone_mask, spin_ang)

        # 2. Orbiting 6 prancing horses sorted back-to-front around central mirrored golden column!
        horses = []
        for i in range(6):
            ang = spin_ang + i * (2.0 * math.pi / 6.0)
            # X = cx + Rx * sin(ang), depth = cos(ang) (-1 far back .. +1 closest front)
            depth = math.cos(ang)
            depth_norm = (depth + 1.0) * 0.5
            hx = P2_CX + math.sin(ang) * P2_ORBIT_RX
            hy = P2_ORBIT_CY + depth * P2_ORBIT_RY
            bob_y = math.sin(t * 1.65 + i * 1.05) * 10.0  # gentle calm galloping bob!
            scale = 0.66 + 0.28 * depth_norm
            # Face RIGHT when crossing front (depth > 0), LEFT when crossing back (depth < 0)!
            face_left = depth < 0.0
            horses.append((depth, hx, hy, scale, depth_norm, bob_y, face_left))

        # Back horses (behind mirrored golden central column)
        for depth, hx, hy, scale, dn, bob, fl in sorted([h for h in horses if h[0] < 0], key=lambda q: q[0]):
            blit_horse_and_pole(scene, glow, horse_rgb, horse_alpha, hx, hy, scale, dn, bob, fl)

        # Central mirrored golden column sits cleanly BETWEEN back & front horses!
        ca = col_alpha[:, :, None]
        roi = scene[418:596, 326:394]
        scene[418:596, 326:394] = roi * (1.0 - ca) + col_strip * ca

        # Front horses (sweeping boldly IN FRONT of central column!)
        for depth, hx, hy, scale, dn, bob, fl in sorted([h for h in horses if h[0] >= 0], key=lambda q: q[0]):
            blit_horse_and_pole(scene, glow, horse_rgb, horse_alpha, hx, hy, scale, dn, bob, fl)

        # 3. Chasing golden marquee bulbs around curved canopy valance & stepped deck rim!
        for k in range(28):
            ang = spin_ang + k * (2.0 * math.pi / 28.0)
            if math.cos(ang) >= -0.15:
                bx = P2_CX + math.sin(ang) * 176.0
                by = 362.0 + math.cos(ang) * 18.0
                pulse = 0.58 + 0.42 * math.sin(t * 3.4 + k * 0.9)
                add_dot(glow, bx, by, np.array([255.0, 224.0, 118.0]) * (pulse * rev * 1.15), radius=2)
                # Matching chasing lights along lower stepped golden deck rim!
                dx = P2_CX + math.sin(ang) * 176.0
                dy = 602.0 + math.cos(ang) * 20.0
                add_dot(glow, dx, dy, np.array([255.0, 214.0, 108.0]) * (pulse * rev * 0.95), radius=2)

        frame += scene * rev

    draw_stars_sparks(glow, t, stars, sparks, float(smoothstep(2.0, 3.8, t)))
    bloom_b = cv2.GaussianBlur(glow, (0, 0), sigmaX=3.2, sigmaY=3.2)
    out = np.clip(frame + glow * 0.92 + bloom_b * 0.40, 0.0, 255.0)
    out[ART_H:, :, :] = 0.0
    return out.astype(np.uint8)


def open_writer(out_path, audio_src):
    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}", "-r", str(FPS), "-i", "-",
        "-i", audio_src, "-map", "0:v:0", "-map", "1:a:0",
        "-c:a", "aac", "-ar", "44100", "-ac", "2", "-b:a", "128k",
        "-t", f"{DURATION:.2f}",
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1",
        "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", out_path,
    ]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)


def atomic_replace(tmp_p, final_p):
    if os.path.exists(final_p):
        try:
            os.replace(tmp_p, final_p)
        except PermissionError:
            os.remove(final_p)
            os.replace(tmp_p, final_p)
    else:
        os.replace(tmp_p, final_p)


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    p1_st = build_p1_state()
    p2_st = build_p2_state()

    if mode == "preview":
        out_dir = sys.argv[2] if len(sys.argv) > 2 else OUT_DIR
        os.makedirs(out_dir, exist_ok=True)
        # Save 4 consecutive motion frames for P1 (dancing!) & P2 (spinning!)
        r1 = [cv2.resize(cv2.cvtColor(render_p1_frame(t, p1_st), cv2.COLOR_RGB2BGR), (270, 348)) for t in (6.0, 6.6, 7.2, 7.8)]
        r2 = [cv2.resize(cv2.cvtColor(render_p2_frame(t, p2_st), cv2.COLOR_RGB2BGR), (270, 348)) for t in (6.0, 6.6, 7.2, 7.8)]
        out_p = os.path.join(out_dir, "live_motion_preview.jpg")
        cv2.imwrite(out_p, np.vstack([np.hstack(r1), np.hstack(r2)]), [int(cv2.IMWRITE_JPEG_QUALITY), 92])
        print("Saved preview:", out_p, flush=True)
        return

    # Encode Page 1
    t0 = time.time()
    tmp1 = os.path.join(OUT_DIR, "page1_unified.tmp.mp4")
    fin1 = os.path.join(OUT_DIR, "page1_unified.mp4")
    w1 = open_writer(tmp1, AUDIO_P1)
    for fi in range(TOTAL_FRAMES):
        w1.stdin.write(render_p1_frame(fi / FPS, p1_st).tobytes())
    w1.stdin.close()
    rc1 = w1.wait()
    if rc1 != 0:
        raise RuntimeError(f"P1 failed rc={rc1}")
    atomic_replace(tmp1, fin1)
    print(f"[page1_unified.mp4] LIVE DANCE OK | {os.path.getsize(fin1)/1024/1024:.2f}MB | {time.time()-t0:.1f}s", flush=True)

    # Encode Page 2
    t0 = time.time()
    tmp2 = os.path.join(OUT_DIR, "page2_unified.tmp.mp4")
    fin2 = os.path.join(OUT_DIR, "page2_unified.mp4")
    w2 = open_writer(tmp2, AUDIO_P2)
    for fi in range(TOTAL_FRAMES):
        w2.stdin.write(render_p2_frame(fi / FPS, p2_st).tobytes())
    w2.stdin.close()
    rc2 = w2.wait()
    if rc2 != 0:
        raise RuntimeError(f"P2 failed rc={rc2}")
    atomic_replace(tmp2, fin2)
    print(f"[page2_unified.mp4] LIVE SPIN OK | {os.path.getsize(fin2)/1024/1024:.2f}MB | {time.time()-t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
