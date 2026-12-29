"""
Ultra-Crisp Etalon-Grade @kodakku.ascii Animator for Pages 1 & 2 (Sehrli Kitob).
Matches Page 5 (page5_aladdin.mp4) 1-to-1 in sharpness, contrast, coverage,
molten-gold vs cyan-turquoise luminescence, cosmic black depth, and 4-Act motion!

Output specs (100% identical to Pages 5–9):
  - 720x928, 30.00 FPS, 450 frames (15.00 s)
  - H.264 Main Profile (yuv420p, +faststart, crf=18 for razor-sharp particles!)
  - AAC 44100 Hz stereo 128 kbps
  - Bottom safety band y=872..928 strictly pure #000000 for cropBottomUv=0.055

Usage:
  python scripts/render_p1_p2_etalon.py <page1_img> <page2_img>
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
ART_H = 870  # Pure pitch-black footer zone y=870..928 matching Pages 5–9
FPS = 30
DURATION = 15.0
TOTAL_FRAMES = int(round(DURATION * FPS))  # 450

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT_DIR, "public", "media")
MUSIC_DIR = os.path.join(ROOT_DIR, "public", "music")
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

AUDIO_P1 = os.path.join(MUSIC_DIR, "page1.m4a")
AUDIO_P2 = os.path.join(MUSIC_DIR, "page2.m4a")

FONT_PATH = r"C:\Windows\Fonts\consolab.ttf"
if not os.path.exists(FONT_PATH):
    FONT_PATH = r"C:\Windows\Fonts\courbd.ttf"

SPHERE_CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ#%@*+=-"
SP_W, SP_H = 20, 24
SP_FONT = ImageFont.truetype(FONT_PATH, 23)

MICRO_CHARS = ".:+*#@"
MC_W, MC_H = 6, 8
MC_FONT = ImageFont.truetype(FONT_PATH, 8)


def build_glyphs(chars, w, h, font):
    arr = np.zeros((len(chars), h, w), dtype=np.float32)
    for i, ch in enumerate(chars):
        im = Image.new("L", (w, h), 0)
        ImageDraw.Draw(im).text((w // 2, h // 2), ch, fill=255, font=font, anchor="mm")
        arr[i] = np.asarray(im, dtype=np.float32) / 255.0
    return arr


SPHERE_GLYPHS = build_glyphs(SPHERE_CHARS, SP_W, SP_H, SP_FONT)
MICRO_GLYPHS = build_glyphs(MICRO_CHARS, MC_W, MC_H, MC_FONT)


def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / np.maximum(1e-6, e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def ease_out_cubic(t):
    t = np.clip(t, 0.0, 1.0)
    return 1.0 - (1.0 - t) ** 3


def prepare_etalon_artwork(img_path):
    """
    Loads the high-res etalon illustration, scales with LANCZOS4 into 720x870
    with zero distortion, crushes near-black background cleanly to #000000,
    enhances micro-clarity (zero blur!), and feathers edges invisibly into void.
    """
    bgr = cv2.imread(img_path, cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(f"Could not read artwork: {img_path}")
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]

    # Fit cleanly inside 720x870 preserving exact aspect ratio (never stretches or crops!)
    scale = min(OUT_W / w, ART_H / h)
    nw = int(round(w * scale))
    nh = int(round(h * scale))
    resized = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)

    # Subtle razor-sharp unsharp mask (micro-particle crispness, zero halo!)
    blur = cv2.GaussianBlur(resized, (0, 0), sigmaX=1.05, sigmaY=1.05)
    sharpened = np.clip(resized + (resized - blur) * 0.58, 0.0, 255.0)

    # High-contrast grade matching Page 5 (deep velvet black + vibrant gold/cyan)
    norm = sharpened / 255.0
    lum = 0.299 * norm[:, :, 0] + 0.587 * norm[:, :, 1] + 0.114 * norm[:, :, 2]

    # Deep black crush removes any faint gray halo around edges
    black_mask = smoothstep(0.032, 0.115, lum)
    # Rich S-curve vibrance boost
    graded = np.power(np.clip(norm, 0.0, 1.0), 0.94)
    lum_g = 0.299 * graded[:, :, 0] + 0.587 * graded[:, :, 1] + 0.114 * graded[:, :, 2]
    sat_boost = lum_g[:, :, None] + (graded - lum_g[:, :, None]) * 1.18
    graded = np.clip(sat_boost * 255.0, 0.0, 255.0) * black_mask[:, :, None]

    # Seamless edge feather so zero rectangular frame can ever appear against #000000
    ys = np.linspace(0.0, 1.0, nh)[:, None]
    xs = np.linspace(0.0, 1.0, nw)[None, :]
    edge_x = np.minimum(smoothstep(0.0, 0.045, xs), smoothstep(0.0, 0.045, 1.0 - xs))
    edge_y = np.minimum(smoothstep(0.0, 0.035, ys), smoothstep(0.0, 0.045, 1.0 - ys))
    graded *= (edge_x * edge_y)[:, :, None]

    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    ox = (OUT_W - nw) // 2
    oy = ART_H - nh  # Anchor gracefully at bottom safe line above black footer
    canvas[oy : oy + nh, ox : ox + nw] = graded
    return canvas


def build_micro_ascii_layer(art_rgb, seed=11):
    """Builds a crisp shimmering micro-ASCII character overlay matching @kodakku.ascii texture."""
    rng = np.random.default_rng(seed)
    lum = 0.299 * art_rgb[:, :, 0] + 0.587 * art_rgb[:, :, 1] + 0.114 * art_rgb[:, :, 2]
    mask = np.zeros((OUT_H, OUT_W), dtype=np.float32)
    for y in range(12, ART_H - MC_H, MC_H + 4):
        for x in range(12, OUT_W - MC_W, MC_W + 4):
            lv = float(lum[y + MC_H // 2, x + MC_W // 2])
            if 38.0 < lv < 220.0 and rng.random() < 0.24:
                gi = min(len(MICRO_CHARS) - 1, int((lv / 240.0) * len(MICRO_CHARS)))
                patch = mask[y : y + MC_H, x : x + MC_W]
                mask[y : y + MC_H, x : x + MC_W] = np.maximum(patch, MICRO_GLYPHS[gi])
    return mask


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
    if t >= 2.15:
        return
    alpha = float(smoothstep(0.0, 0.50, t) * (1.0 - smoothstep(1.32, 2.05, t)))
    if alpha <= 0.01:
        return
    pts, gids, cols = sphere
    morph = float(ease_out_cubic(clamp01((t - 1.05) / 0.90)))
    sy = t * 1.75
    sx = math.sin(t * 1.15) * 0.26
    cy, s_y = math.cos(sy), math.sin(sy)
    cx, s_x = math.cos(sx), math.sin(sx)
    p = pts * (1.0 - morph * 0.52)
    x1 = p[:, 0] * cy + p[:, 2] * s_y
    z1 = -p[:, 0] * s_y + p[:, 2] * cy
    y2 = p[:, 1] * cx - z1 * s_x
    z2 = p[:, 1] * s_x + z1 * cx

    order = np.argsort(-z2)
    f = 720.0
    cz_base = 5.4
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


def build_living_particles(seed, count_stars=110, count_sparks=95, count_snow=0):
    rng = np.random.default_rng(seed)
    stars = {
        "x": rng.integers(8, OUT_W - 8, size=count_stars),
        "y": rng.integers(10, ART_H - 180, size=count_stars),
        "ph": rng.random(count_stars) * 6.283,
        "spd": 1.6 + rng.random(count_stars) * 3.4,
        "gold": rng.random(count_stars) < 0.35,
    }
    sparks = {
        "x0": rng.random(count_sparks) * (OUT_W - 120) + 60.0,
        "y0": rng.random(count_sparks) * (ART_H - 120) + 40.0,
        "spd": 14.0 + rng.random(count_sparks) * 26.0,
        "sw": 10.0 + rng.random(count_sparks) * 22.0,
        "ph": rng.random(count_sparks) * 6.283,
        "cyan": rng.random(count_sparks) < 0.56,
        "big": rng.random(count_sparks) < 0.28,
    }
    snow = None
    if count_snow > 0:
        snow = {
            "x0": rng.random(count_snow) * 360.0 + 180.0,
            "y0": rng.random(count_snow) * 340.0 + 260.0,
            "spd": 24.0 + rng.random(count_snow) * 38.0,
            "sw": 8.0 + rng.random(count_snow) * 18.0,
            "ph": rng.random(count_snow) * 6.283,
            "sz": np.where(rng.random(count_snow) < 0.25, 2, 1),
        }
    return stars, sparks, snow


def build_assembly_map(art_rgb, seed=55):
    """Creates a sweeping bottom-up particle-assembly arrival mask & scattered launch particles."""
    rng = np.random.default_rng(seed)
    ys, xs = np.indices((OUT_H, OUT_W), dtype=np.float32)
    y_norm = 1.0 - np.clip(ys / float(ART_H), 0.0, 1.0)  # 0 bottom (book) -> 1 top (moon/stars)
    x_dist = np.abs(xs - OUT_W * 0.5) / (OUT_W * 0.5)
    noise = cv2.GaussianBlur(rng.random((OUT_H // 4, OUT_W // 4)).astype(np.float32), (0, 0), 2.5)
    noise = cv2.resize(noise, (OUT_W, OUT_H), interpolation=cv2.INTER_LINEAR)
    # Book arrives first (t ≈ 1.8..3.8s), centerpiece rises next (t ≈ 3.2..6.8s), moon/sky settles (t ≈ 4.6..7.2s)
    reveal_time = 1.75 + y_norm * 3.85 + x_dist * 0.45 + (noise - 0.5) * 0.70

    # Sparse bright launch sparks that dance on the leading edge of the materialization wave!
    lum = 0.299 * art_rgb[:, :, 0] + 0.587 * art_rgb[:, :, 1] + 0.114 * art_rgb[:, :, 2]
    py_all, px_all = np.nonzero(lum > 46.0)
    pick = rng.choice(py_all.size, size=min(4200, py_all.size), replace=False)
    py_s = py_all[pick]
    px_s = px_all[pick]
    launch = {
        "tx": px_s.astype(np.float32),
        "ty": py_s.astype(np.float32),
        "col": art_rgb[py_s, px_s].astype(np.float32),
        "rt": reveal_time[py_s, px_s].astype(np.float32),
        "dx": (rng.random(py_s.size) - 0.5).astype(np.float32) * 145.0,
        "dy": (rng.random(py_s.size) * 115.0 + 35.0).astype(np.float32),
    }
    return reveal_time, launch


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


def render_frame(t, art_rgb, ascii_mask, sphere, reveal_time, launch, living, page_num):
    frame = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    glow = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    stars, sparks, snow = living

    # Act 1: Swirling ASCII letter sphere
    render_intro_sphere(frame, glow, sphere, t)

    # Act 2–4: Dynamic bottom-up particle materialization into razor-sharp etalon art
    alpha = smoothstep(reveal_time - 0.55, reveal_time + 0.35, t)
    frame += art_rgb * alpha[:, :, None]

    # Subtle living @kodakku.ascii micro-character shimmer overlay on sculptural highlights
    if t > 3.2:
        shimmer = 0.22 + 0.14 * math.sin(t * 2.8 + page_num)
        glint = ascii_mask * alpha * shimmer
        frame = np.clip(frame + art_rgb * glint[:, :, None] * 0.62, 0.0, 255.0)

    # Leading-edge swirling assembly sparks flying into place!
    if 1.2 < t < 7.6:
        dt = launch["rt"] - t
        active = (dt > -0.18) & (dt < 1.25)
        if np.any(active):
            prog = np.clip(dt[active] / 1.25, 0.0, 1.0)
            arc = prog * prog
            px = launch["tx"][active] + launch["dx"][active] * arc
            py = launch["ty"][active] + launch["dy"][active] * arc
            # Mix warm gold & electric cyan sparks cleanly on leading edge
            w_a = np.sin((1.0 - prog) * math.pi)
            cols = launch["col"][active] * (0.95 * w_a[:, None]) + np.array([45.0, 165.0, 255.0]) * (0.38 * w_a[:, None])
            xi = np.round(px).astype(np.int32)
            yi = np.round(py).astype(np.int32)
            ok = (xi >= 1) & (xi < OUT_W - 1) & (yi >= 1) & (yi < ART_H - 1)
            np.add.at(glow, (yi[ok], xi[ok]), cols[ok])
            np.add.at(glow, (yi[ok], xi[ok] + 1), cols[ok] * 0.42)
            np.add.at(glow, (yi[ok] + 1, xi[ok]), cols[ok] * 0.42)

    # Living Act 4 effects: twinkling stars, cyan-gold drifting magic dust, subtle breathing glow
    vis_env = float(smoothstep(3.8, 6.8, t))
    if vis_env > 0.01:
        # Gentle radiant candle / moon / bulb breathing luminescence (never blurs sharpness!)
        breath = 1.0 + 0.045 * math.sin(t * (2.6 if page_num == 1 else 2.2))
        frame *= breath

        # Twinkling pinpoint cosmic stars
        tw = (0.35 + 0.65 * np.sin(t * stars["spd"] + stars["ph"]) ** 2) * vis_env
        for i in range(stars["x"].size):
            c = np.array([255.0, 224.0, 148.0]) if stars["gold"][i] else np.array([210.0, 238.0, 255.0])
            add_dot(glow, stars["x"][i], stars["y"][i], c * tw[i] * 0.85, radius=1)

        # Drifting cyan-turquoise & gold magic sparks
        stw = (0.30 + 0.70 * np.sin(t * 2.4 + sparks["ph"]) ** 2) * vis_env
        for i in range(sparks["x0"].size):
            yy = (sparks["y0"][i] - t * sparks["spd"][i]) % (ART_H - 80) + 28.0
            xx = sparks["x0"][i] + math.sin(t * 1.15 + sparks["ph"][i]) * sparks["sw"][i]
            c = np.array([82.0, 210.0, 255.0]) if sparks["cyan"][i] else np.array([255.0, 214.0, 108.0])
            add_dot(glow, xx, yy, c * stw[i] * 0.90, radius=2 if sparks["big"][i] else 1)

        # Live swirling crystalline snowflakes strictly inside Page 1 snow globe dome!
        if snow is not None:
            for i in range(snow["x0"].size):
                sy = 278.0 + ((snow["y0"][i] - 278.0 + t * snow["spd"][i]) % 275.0)
                sx = snow["x0"][i] + math.sin(t * 1.35 + snow["ph"][i]) * snow["sw"][i]
                dx = (sx - 360.0) / 140.0
                dy = (sy - 418.0) / 138.0
                if dx * dx + dy * dy <= 1.0:
                    add_dot(glow, sx, sy, np.array([235.0, 248.0, 255.0]) * (0.94 * vis_env), radius=int(snow["sz"][i]))

    # Crisp selective bloom (keeps fine detail razor-sharp while lighting gold & cyan halos!)
    bloom_b = cv2.GaussianBlur(glow, (0, 0), sigmaX=3.4, sigmaY=3.4)
    out = np.clip(frame + glow * 0.95 + bloom_b * 0.42, 0.0, 255.0)
    # Guarantee strictly pure #000000 bottom crop safety strip
    out[ART_H:, :, :] = 0.0
    return out.astype(np.uint8)


def encode_page(page_num, img_path, audio_path, out_name):
    t0 = time.time()
    out_tmp = os.path.join(OUT_DIR, out_name.replace(".mp4", ".tmp.mp4"))
    out_final = os.path.join(OUT_DIR, out_name)

    art_rgb = prepare_etalon_artwork(img_path)
    ascii_mask = build_micro_ascii_layer(art_rgb, seed=100 + page_num)
    sphere = build_intro_sphere(seed=700 + page_num)
    reveal_time, launch = build_assembly_map(art_rgb, seed=50 + page_num)
    living = build_living_particles(seed=300 + page_num, count_snow=(95 if page_num == 1 else 0))

    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}", "-r", str(FPS), "-i", "-",
        "-i", audio_path, "-map", "0:v:0", "-map", "1:a:0",
        "-c:a", "aac", "-ar", "44100", "-ac", "2", "-b:a", "128k",
        "-t", f"{DURATION:.2f}",
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1",
        "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", out_tmp,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
    for fi in range(TOTAL_FRAMES):
        fr = render_frame(fi / FPS, art_rgb, ascii_mask, sphere, reveal_time, launch, living, page_num)
        proc.stdin.write(fr.tobytes())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0 or not os.path.exists(out_tmp) or os.path.getsize(out_tmp) < 50000:
        raise RuntimeError(f"Encoding failed for {out_name} (rc={rc})")

    if os.path.exists(out_final):
        try:
            os.replace(out_tmp, out_final)
        except PermissionError:
            os.remove(out_final)
            os.replace(out_tmp, out_final)
    else:
        os.replace(out_tmp, out_final)

    print(
        f"[{out_name}] OK | {OUT_W}x{OUT_H}@{FPS}fps | frames={TOTAL_FRAMES} | "
        f"size={os.path.getsize(out_final)/1024/1024:.2f}MB | {time.time()-t0:.1f}s",
        flush=True,
    )


def main():
    if len(sys.argv) < 3:
        print("Usage: python scripts/render_p1_p2_etalon.py <page1_img> <page2_img>")
        sys.exit(1)
    p1_img, p2_img = sys.argv[1], sys.argv[2]
    encode_page(1, p1_img, AUDIO_P1, "page1_unified.mp4")
    encode_page(2, p2_img, AUDIO_P2, "page2_unified.mp4")


if __name__ == "__main__":
    main()
