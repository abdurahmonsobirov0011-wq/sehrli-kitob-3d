"""
Ultra-Crisp Etalon-Grade @kodakku.ascii Animator for Pages 3 & 4 (Sehrli Kitob).
Preserves 100% of the REAL Page 3 4K night photograph (page3_4k.jpg) and
100% of the REAL Page 4 live story video (page4.mp4 + original audio!) inside
the EXACT museum-grade antique burgundy-and-gold open book + golden moon +
S-curved electric cyan-turquoise stardust portal matching Pages 1, 2, and 5!

Output specs (100% identical to Pages 1, 2, and 5–9):
  - 720x928, 30.00 FPS, 450 frames (15.00 s)
  - H.264 Main Profile (yuv420p, +faststart, crf=18)
  - AAC 44100 Hz stereo 128 kbps
  - Pure #000000 edges (edgeMax=0) and bottom safety band y=870..928 (botMax=0)

Usage:
  python scripts/render_p3_p4_etalon.py <p3_stage_img> <p4_stage_img>
  python scripts/render_p3_p4_etalon.py <p3_stage_img> <p4_stage_img> preview <out_dir>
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

AUDIO_P3 = os.path.join(MUSIC_DIR, "page3.mp3")
SRC_P3 = os.path.join(OUT_DIR, "page3_4k.jpg")
SRC_P4 = os.path.join(OUT_DIR, "page4.mp4")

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


def prepare_stage_bg(img_path):
    """Loads 3:4 cosmic book-and-stardust stage base, crushes near-black cleanly to #000000."""
    bgr = cv2.imread(img_path, cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(img_path)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]
    scale = min(OUT_W / w, ART_H / h)
    nw, nh = int(round(w * scale)), int(round(h * scale))
    resized = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)

    # Micro-clarity sharpen
    blur = cv2.GaussianBlur(resized, (0, 0), sigmaX=1.0, sigmaY=1.0)
    sharp = np.clip(resized + (resized - blur) * 0.52, 0.0, 255.0)

    # Deep black crush + vibrance boost
    norm = sharp / 255.0
    lum = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]
    bmask = smoothstep(0.032, 0.110, lum)
    lum_g = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]
    graded = np.clip((lum_g[:, :, None] + (norm - lum_g[:, :, None]) * 1.16) * 255.0, 0.0, 255.0) * bmask[:, :, None]

    # Seamless zero-edge feather
    ys = np.linspace(0.0, 1.0, nh)[:, None]
    xs = np.linspace(0.0, 1.0, nw)[None, :]
    ex = np.minimum(smoothstep(0.0, 0.045, xs), smoothstep(0.0, 0.045, 1.0 - xs))
    ey = np.minimum(smoothstep(0.0, 0.035, ys), smoothstep(0.0, 0.045, 1.0 - ys))
    graded *= (ex * ey)[:, :, None]

    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    ox = (OUT_W - nw) // 2
    oy = ART_H - nh
    canvas[oy : oy + nh, ox : ox + nw] = graded
    return canvas


def build_p3_composite_layer(stage_bg):
    """
    Composites the REAL 4K Istanbul Maiden's Tower photograph seamlessly into the
    cosmic book-and-stardust stage (preserving the man's real face, suit, watch,
    bench & glowing golden tower with zero distortion and zero hard rectangle!).
    """
    bgr = cv2.imread(SRC_P3, cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(SRC_P3)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    sh, sw = rgb.shape[:2]

    # Crop vertically to remove excessive pure-black upper sky and focus lushly on man + tower + water!
    y0_crop = int(sh * 0.36)
    y1_crop = int(sh * 0.93)
    cropped = rgb[y0_crop:y1_crop, :, :]
    ch, cw = cropped.shape[:2]

    # Fit cleanly inside portal region above the open book: width=468px so cyan-gold stardust hugs both sides!
    target_w = 468
    target_h = int(round(target_w * (ch / cw)))
    resized = cv2.resize(cropped, (target_w, target_h), interpolation=cv2.INTER_AREA).astype(np.float32)

    # Crisp micro-clarity + warm golden highlights matching Page 5!
    blur = cv2.GaussianBlur(resized, (0, 0), sigmaX=1.1, sigmaY=1.1)
    sharp = np.clip(resized + (resized - blur) * 0.55, 0.0, 255.0)
    norm = np.power(np.clip(sharp / 255.0, 0.0, 1.0), 0.88)
    lum = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]
    vivid = np.clip((lum[:, :, None] + (norm - lum[:, :, None]) * 1.24) * 255.0 * 1.08, 0.0, 255.0)

    # Soft super-ellipse alpha feather so sky & sides melt invisibly into starry cosmic black!
    ys, xs = np.indices((target_h, target_w), dtype=np.float32)
    nx = (xs / target_w - 0.5) / 0.47
    ny = (ys / target_h - 0.52) / 0.47
    dist = np.power(np.abs(nx), 3.0) + np.power(np.abs(ny), 3.0)
    alpha = np.clip(1.0 - np.power(np.clip(dist - 0.44, 0.0, 1.0) / 0.56, 1.45), 0.0, 1.0)
    top_fade = smoothstep(0.0, 0.16, ys / target_h)
    bot_fade = smoothstep(0.0, 0.14, 1.0 - ys / target_h)
    alpha *= top_fade * bot_fade

    # Place cleanly centered right above the open book (bottom rests at y=652)
    ox = (OUT_W - target_w) // 2
    oy = 652 - target_h
    photo_layer = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    photo_alpha = np.zeros((OUT_H, OUT_W), dtype=np.float32)
    y_start = max(0, oy)
    y_end = min(ART_H, oy + target_h)
    src_y0 = y_start - oy
    src_y1 = src_y0 + (y_end - y_start)
    photo_layer[y_start:y_end, ox : ox + target_w] = vivid[src_y0:src_y1]
    photo_alpha[y_start:y_end, ox : ox + target_w] = alpha[src_y0:src_y1]

    # Blend over stage background keeping book & moon completely intact!
    # Also note exact water Y-band for live rippling tower reflections!
    water_y0 = oy + int(target_h * 0.34)
    water_y1 = oy + int(target_h * 0.66)
    return photo_layer, photo_alpha, (max(0, water_y0), min(ART_H, water_y1), ox, ox + target_w)


def build_p4_portal_mask(stage_bg):
    """
    Auto-detects the EXACT interior arched portal mask of page4_stage_etalon.jpg
    via floodfill from center so the live page4.mp4 video fills the golden filigree
    arch PIXEL-PERFECTLY with zero overlap on the frame and zero harsh corners!
    """
    gray = cv2.cvtColor(stage_bg.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    # Threshold frame wall (anything brighter than pure black inside/near border)
    wall = (gray > 14).astype(np.uint8)
    # Close tiny 3px gaps in filigree frame just in case
    wall = cv2.dilate(wall, np.ones((3, 3), np.uint8), iterations=1)
    h, w = wall.shape
    mask = np.zeros((h + 2, w + 2), np.uint8)
    fill_img = (wall == 0).astype(np.uint8) * 255
    # Floodfill connected interior cavity starting at exact portal center
    cv2.floodFill(fill_img, mask, (w // 2, 370), 128)
    interior = (fill_img == 128).astype(np.uint8)
    # Gently erode 1px so video tucks cleanly behind inner golden rim with zero bleed
    interior = cv2.erode(interior, np.ones((3, 3), np.uint8), iterations=1)

    ys, xs = np.nonzero(interior)
    ox, x1 = int(xs.min()), int(xs.max()) + 1
    oy, y1 = int(ys.min()), int(ys.max()) + 1
    pw, ph = x1 - ox, y1 - oy
    alpha = cv2.GaussianBlur(interior[oy:y1, ox:x1].astype(np.float32), (5, 5), 0.9)
    return ox, oy, pw, ph, alpha


def build_intro_sphere(seed=703):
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
        if tints[i] < 0.22:
            cols[i] = [255.0, 224.0, 130.0]
        elif tints[i] < 0.64:
            cols[i] = [180.0, 232.0, 255.0]
        else:
            cols[i] = [255.0, 252.0, 255.0]
    return pts, gids, cols


def render_intro_sphere(frame, glow, sphere, t):
    if t >= 2.05:
        return
    alpha = float(smoothstep(0.0, 0.48, t) * (1.0 - smoothstep(1.28, 1.98, t)))
    if alpha <= 0.01:
        return
    pts, gids, cols = sphere
    morph = float(ease_out_cubic(clamp01((t - 1.00) / 0.88)))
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


def build_living_particles(seed, n_stars=115, n_sparks=105):
    rng = np.random.default_rng(seed)
    stars = {
        "x": rng.integers(8, OUT_W - 8, size=n_stars),
        "y": rng.integers(10, ART_H - 180, size=n_stars),
        "ph": rng.random(n_stars) * 6.283,
        "spd": 1.6 + rng.random(n_stars) * 3.4,
        "gold": rng.random(n_stars) < 0.36,
    }
    sparks = {
        "x0": rng.random(n_sparks) * (OUT_W - 110) + 55.0,
        "y0": rng.random(n_sparks) * (ART_H - 110) + 36.0,
        "spd": 15.0 + rng.random(n_sparks) * 26.0,
        "sw": 10.0 + rng.random(n_sparks) * 22.0,
        "ph": rng.random(n_sparks) * 6.283,
        "cyan": rng.random(n_sparks) < 0.56,
        "big": rng.random(n_sparks) < 0.28,
    }
    return stars, sparks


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
                        w = 1.0 if (dx == 0 and dy == 0) else 0.46
                        buf[yy, xx] += col * w


def render_common_overlay(glow, t, stars, sparks, vis_env):
    if vis_env <= 0.01:
        return
    tw = (0.35 + 0.65 * np.sin(t * stars["spd"] + stars["ph"]) ** 2) * vis_env
    for i in range(stars["x"].size):
        c = np.array([255.0, 224.0, 148.0]) if stars["gold"][i] else np.array([208.0, 238.0, 255.0])
        add_dot(glow, stars["x"][i], stars["y"][i], c * tw[i] * 0.85, radius=1)

    stw = (0.30 + 0.70 * np.sin(t * 2.4 + sparks["ph"]) ** 2) * vis_env
    for i in range(sparks["x0"].size):
        yy = (sparks["y0"][i] - t * sparks["spd"][i]) % (ART_H - 80) + 28.0
        xx = sparks["x0"][i] + math.sin(t * 1.15 + sparks["ph"][i]) * sparks["sw"][i]
        c = np.array([82.0, 212.0, 255.0]) if sparks["cyan"][i] else np.array([255.0, 214.0, 108.0])
        add_dot(glow, xx, yy, c * stw[i] * 0.90, radius=2 if sparks["big"][i] else 1)


def render_p3_frame(t, stage_bg, photo_layer, photo_alpha, water_box, sphere, living):
    stars, sparks = living
    frame = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(frame, glow, sphere, t)

    # Act 2: Stage book + moon + stardust rises cleanly from black (1.5 -> 3.6s)
    bg_rev = float(smoothstep(1.50, 3.65, t))
    if bg_rev > 0.005:
        frame += stage_bg * bg_rev

    # Act 3–4: Real 4K Maiden's Tower photo blooms bright & razor-sharp (2.6 -> 4.6s)
    ph_rev = float(ease_out_cubic(clamp01((t - 2.60) / 1.95)))
    if ph_rev > 0.005:
        pl = photo_layer.copy()
        # Subtle live shimmering water ripple on Bosphorus golden tower reflection!
        wy0, wy1, wx0, wx1 = water_box
        if wy1 > wy0 and t > 3.2:
            ys = np.arange(wy0, wy1, dtype=np.float32)[:, None]
            xs = np.arange(wx0, wx1, dtype=np.float32)[None, :]
            rip = 0.90 + 0.16 * np.sin(ys * 0.42 - t * 4.2 + xs * 0.04)
            pl[wy0:wy1, wx0:wx1] = np.clip(pl[wy0:wy1, wx0:wx1] * rip[:, :, None], 0.0, 255.0)
        a = (photo_alpha * ph_rev)[:, :, None]
        frame = frame * (1.0 - a * 0.92) + pl * a

    # Soft breathing cosmic luminescence + twinkling stars & cyan-gold sparks
    vis_env = float(smoothstep(2.8, 5.2, t))
    render_common_overlay(glow, t, stars, sparks, vis_env)

    bloom_b = cv2.GaussianBlur(glow, (0, 0), sigmaX=3.4, sigmaY=3.4)
    out = np.clip(frame + glow * 0.95 + bloom_b * 0.42, 0.0, 255.0)
    out[ART_H:, :, :] = 0.0
    return out.astype(np.uint8)


def render_p4_frame(t, v_rgb, stage_bg, portal_cfg, sphere, living):
    ox, oy, pw, ph, p_alpha = portal_cfg
    stars, sparks = living
    frame = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)

    render_intro_sphere(frame, glow, sphere, t)

    # Act 2: Ornate antique book + golden-cyan portal frame rises cleanly (1.5 -> 3.4s)
    bg_rev = float(smoothstep(1.50, 3.40, t))
    if bg_rev > 0.005:
        frame += stage_bg * bg_rev

    # Act 3–4: Real LIVE 30fps page4.mp4 video shines BRIGHT & SHARP inside the arched portal!
    vid_rev = float(ease_out_cubic(clamp01((t - 2.35) / 1.45)))
    if vid_rev > 0.005 and v_rgb is not None:
        # Center-crop/cover horizontally so the 9:16 video fills the arched portal cleanly with zero stretching!
        vh, vw = v_rgb.shape[:2]
        scale = max(pw / vw, ph / vh)
        sw, sh = int(round(vw * scale)), int(round(vh * scale))
        v_scaled = cv2.resize(v_rgb, (sw, sh), interpolation=cv2.INTER_AREA).astype(np.float32)
        cx0 = max(0, (sw - pw) // 2)
        cy0 = max(0, (sh - ph) // 2)
        resized = v_scaled[cy0 : cy0 + ph, cx0 : cx0 + pw]
        if resized.shape[0] != ph or resized.shape[1] != pw:
            resized = cv2.resize(v_rgb, (pw, ph), interpolation=cv2.INTER_AREA).astype(np.float32)
        # Razor-sharp clarity + vivid contrast (NO dark/dim bug!)
        blur = cv2.GaussianBlur(resized, (0, 0), sigmaX=0.95, sigmaY=0.95)
        sharp = np.clip(resized + (resized - blur) * 0.45, 0.0, 255.0)
        norm = np.power(np.clip(sharp / 255.0, 0.0, 1.0), 0.92)
        lum = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]
        vivid = np.clip((lum[:, :, None] + (norm - lum[:, :, None]) * 1.18) * 255.0 * 1.06, 0.0, 255.0)

        a = (p_alpha * vid_rev)[:, :, None]
        roi = frame[oy : oy + ph, ox : ox + pw]
        frame[oy : oy + ph, ox : ox + pw] = roi * (1.0 - a) + vivid * a

    vis_env = float(smoothstep(2.6, 4.8, t))
    render_common_overlay(glow, t, stars, sparks, vis_env)

    bloom_b = cv2.GaussianBlur(glow, (0, 0), sigmaX=3.2, sigmaY=3.2)
    out = np.clip(frame + glow * 0.92 + bloom_b * 0.38, 0.0, 255.0)
    out[ART_H:, :, :] = 0.0
    return out.astype(np.uint8)


def open_writer(out_path, audio_src, pad_audio=False):
    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}", "-r", str(FPS), "-i", "-",
        "-i", audio_src, "-map", "0:v:0", "-map", "1:a:0",
    ]
    if pad_audio:
        cmd += ["-af", f"apad=whole_dur={DURATION:.2f}"]
    cmd += [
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
    p3_bg_path, p4_bg_path = sys.argv[1], sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else "all"

    p3_bg = prepare_stage_bg(p3_bg_path)
    p3_photo, p3_alpha, p3_water = build_p3_composite_layer(p3_bg)
    p4_bg = prepare_stage_bg(p4_bg_path)
    p4_portal = build_p4_portal_mask(p4_bg)

    if mode == "preview":
        out_dir = sys.argv[4] if len(sys.argv) > 4 else OUT_DIR
        os.makedirs(out_dir, exist_ok=True)
        cap = cv2.VideoCapture(SRC_P4)
        cap.set(1, 240)
        _, f4 = cap.read()
        cap.release()
        f4_rgb = cv2.cvtColor(f4, cv2.COLOR_BGR2RGB)
        im3 = render_p3_frame(11.0, p3_bg, p3_photo, p3_alpha, p3_water, build_intro_sphere(703), build_living_particles(303))
        im4 = render_p4_frame(11.0, f4_rgb, p4_bg, p4_portal, build_intro_sphere(704), build_living_particles(304))
        t3 = cv2.resize(cv2.cvtColor(im3, cv2.COLOR_RGB2BGR), (360, 464))
        t4 = cv2.resize(cv2.cvtColor(im4, cv2.COLOR_RGB2BGR), (360, 464))
        out_p = os.path.join(out_dir, "p3_p4_etalon_preview.jpg")
        cv2.imwrite(out_p, np.hstack([t3, t4]), [int(cv2.IMWRITE_JPEG_QUALITY), 94])
        print("Saved preview:", out_p, flush=True)
        return

    # Encode Page 3
    t0 = time.time()
    tmp3 = os.path.join(OUT_DIR, "page3_unified.tmp.mp4")
    fin3 = os.path.join(OUT_DIR, "page3_unified.mp4")
    sp3, lv3 = build_intro_sphere(703), build_living_particles(303)
    w3 = open_writer(tmp3, AUDIO_P3, pad_audio=False)
    for fi in range(TOTAL_FRAMES):
        w3.stdin.write(render_p3_frame(fi / FPS, p3_bg, p3_photo, p3_alpha, p3_water, sp3, lv3).tobytes())
    w3.stdin.close()
    rc3 = w3.wait()
    if rc3 != 0:
        raise RuntimeError(f"Page 3 encode failed (rc={rc3})")
    atomic_replace(tmp3, fin3)
    print(f"[page3_unified.mp4] OK | {OUT_W}x{OUT_H}@{FPS}fps | frames={TOTAL_FRAMES} | size={os.path.getsize(fin3)/1024/1024:.2f}MB | {time.time()-t0:.1f}s", flush=True)

    # Encode Page 4
    t0 = time.time()
    tmp4 = os.path.join(OUT_DIR, "page4_unified.tmp.mp4")
    fin4 = os.path.join(OUT_DIR, "page4_unified.mp4")
    sp4, lv4 = build_intro_sphere(704), build_living_particles(304)
    cap = cv2.VideoCapture(SRC_P4)
    last_rgb = None
    w4 = open_writer(tmp4, SRC_P4, pad_audio=True)
    for fi in range(TOTAL_FRAMES):
        ret, fr = cap.read()
        if ret:
            last_rgb = cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)
        w4.stdin.write(render_p4_frame(fi / FPS, last_rgb, p4_bg, p4_portal, sp4, lv4).tobytes())
    cap.release()
    w4.stdin.close()
    rc4 = w4.wait()
    if rc4 != 0:
        raise RuntimeError(f"Page 4 encode failed (rc={rc4})")
    atomic_replace(tmp4, fin4)
    print(f"[page4_unified.mp4] OK | {OUT_W}x{OUT_H}@{FPS}fps | frames={TOTAL_FRAMES} | size={os.path.getsize(fin4)/1024/1024:.2f}MB | {time.time()-t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
