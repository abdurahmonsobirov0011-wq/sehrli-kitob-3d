"""
Upgraded High-Definition Python ASCII Video Renderer for Pages 1–4
- Vivid, rich, true-saturation @kodakku.ascii colors (NO white clipping/washout!)
- Gorgeous ornate open antique ASCII book underneath EVERY page (Pages 1–4),
  color-matched to each scene identically to Aladdin (P5), Little Prince (P7) & Frozen (P8)!
- Crisp H.264 Main Profile (+faststart, yuv420p) so ALL browsers open instantly!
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
CELL_W, CELL_H = 6, 8          # 120 × 116 crisp HD ASCII grid
COLS = OUT_W // CELL_W         # 120
ROWS = OUT_H // CELL_H         # 116

RAMP = " .,:;-=+*icosaenx#%&@"
RAMP_LEN = len(RAMP)

FONT_PATH = r"C:\Windows\Fonts\consolab.ttf"
FONT = ImageFont.truetype(FONT_PATH, 9)

SRC_P1 = (
    r"C:\Users\user\.gemini\antigravity\brain"
    r"\e6e7d004-77ed-4b3b-9d6c-162bd0ac633b\browser_sandbox\screenshots"
    r"\step_110_shot_1_unified_p1_globe.png"
)
SRC_P2 = (
    r"C:\Users\user\.gemini\antigravity\brain"
    r"\e6e7d004-77ed-4b3b-9d6c-162bd0ac633b\browser_sandbox\screenshots"
    r"\step_112_shot_1_unified_p2_carousel.png"
)
SRC_P3 = r"c:\Users\user\Desktop\kitob\public\media\page3_4k.jpg"
SRC_P4 = r"c:\Users\user\Desktop\kitob\public\media\page4.mp4"

AUDIO_P1 = r"c:\Users\user\Desktop\kitob\public\music\page1.m4a"
AUDIO_P2 = r"c:\Users\user\Desktop\kitob\public\music\page2.m4a"
AUDIO_P3 = r"c:\Users\user\Desktop\kitob\public\music\page3.mp3"

OUT_DIR = r"c:\Users\user\Desktop\kitob\public\media"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def build_glyph_atlas():
    atlas = np.zeros((RAMP_LEN, CELL_H, CELL_W), dtype=np.float32)
    for i, ch in enumerate(RAMP):
        im = Image.new("L", (CELL_W, CELL_H), 0)
        dr = ImageDraw.Draw(im)
        if ch != " ":
            dr.text((CELL_W // 2, CELL_H // 2), ch, fill=255, font=FONT, anchor="mm")
        atlas[i] = np.asarray(im, dtype=np.float32) / 255.0
    return atlas


GLYPH_ATLAS = build_glyph_atlas()


def build_open_ascii_book_rgb(leather_rgb=(98, 22, 42), gold_rgb=(228, 178, 62), page_rgb=(208, 190, 152)):
    """
    Renders a rich, ornate, perspective open antique leather & gold book base
    positioned cleanly at the bottom (y ≈ 690..908) matching Aladdin/Prince/Frozen!
    """
    canvas = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    rng = np.random.default_rng(777)

    y_top_back = 716
    y_bot_front = 868
    cx = OUT_W * 0.5

    for y in range(y_top_back - 24, y_bot_front + 36):
        if y < 0 or y >= OUT_H:
            continue
        t_y = (y - y_top_back) / max(1, (y_bot_front - y_top_back))  # 0 back -> 1 front
        if t_y < -0.14 or t_y > 1.24:
            continue

        # Perspective trapezoid widening smoothly toward viewer
        half_cover_w = 242 + t_y * 86
        half_page_w = half_cover_w - 20

        # Thick gilded stacked page edge & leather cover board beneath front lip
        if 1.0 < t_y <= 1.15:
            edge_t = (t_y - 1.0) / 0.15
            x0, x1 = int(cx - half_page_w), int(cx + half_page_w)
            stripe = 0.72 + 0.28 * math.sin(edge_t * math.pi * 6.0)
            col = np.array(gold_rgb, dtype=np.float32) * (0.78 * stripe)
            canvas[y, max(0, x0) : min(OUT_W, x1)] = col
            # Leather rim corners
            canvas[y, max(0, int(cx - half_cover_w)) : max(0, x0)] = np.array(leather_rgb) * 0.9
            canvas[y, min(OUT_W, x1) : min(OUT_W, int(cx + half_cover_w))] = np.array(leather_rgb) * 0.9
            continue

        if 1.15 < t_y <= 1.23:
            # Bottom leather cover lip with gold corner trim
            x0, x1 = int(cx - half_cover_w), int(cx + half_cover_w)
            col = np.array(leather_rgb, dtype=np.float32)
            canvas[y, max(0, x0) : min(OUT_W, x1)] = col
            canvas[y, max(0, x0) : max(0, x0 + 18)] = np.array(gold_rgb) * 0.95
            canvas[y, min(OUT_W, x1 - 18) : min(OUT_W, x1)] = np.array(gold_rgb) * 0.95
            continue

        if t_y < 0.0:
            continue

        # Top surface: leather outer rim + arched written parchment pages + glowing spine gutter!
        for side in (-1, 1):
            x_outer = int(cx + side * half_cover_w)
            x_page_outer = int(cx + side * half_page_w)
            xs_cover = range(min(x_outer, x_page_outer), max(x_outer, x_page_outer))
            for x in xs_cover:
                if 0 <= x < OUT_W:
                    canvas[y, x] = np.array(leather_rgb) * (0.85 + 0.15 * rng.random())
            # Crisp gold border strip
            bx = x_page_outer
            if 2 <= bx < OUT_W - 2:
                canvas[y, bx - 2 : bx + 2] = np.array(gold_rgb)

        # Open pages across [-half_page_w .. +half_page_w]
        px = np.arange(max(0, int(cx - half_page_w)), min(OUT_W, int(cx + half_page_w)))
        u = np.abs(px - cx) / max(1.0, half_page_w)  # 0 spine -> 1 outer edge

        # Graceful natural double-page arch shading (bright warm middle, deep shaded spine gutter!)
        arch_shade = 0.56 + 0.44 * np.sin(np.power(u, 0.85) * math.pi * 0.92)
        gutter_shadow = np.clip(u / 0.08, 0.25, 1.0)
        shade = arch_shade * gutter_shadow

        # Dense subtle calligraphic ink lines across both pages
        line_wave = math.sin(t_y * math.pi * 24.0)
        margin_mask = (u > 0.10) & (u < 0.88) & (t_y > 0.10) & (t_y < 0.90)
        word_gap = np.sin(u * 38.0 + int(t_y * 24) * 1.9) > -0.45
        is_text = margin_mask & (line_wave > 0.20) & word_gap

        base_p = np.array(page_rgb, dtype=np.float32) * shade[:, None]
        ink_p = base_p * 0.46
        page_row = np.where(is_text[:, None], ink_p, base_p)

        # Ornate antique gold inner margin hairline
        is_border = ((np.abs(u - 0.93) < 0.015) | ((u > 0.08) & (u < 0.93) & ((abs(t_y - 0.06) < 0.014) | (abs(t_y - 0.94) < 0.014))))
        page_row = np.where(is_border[:, None], np.array(gold_rgb, dtype=np.float32) * (0.85 * shade[:, None]), page_row)

        # Subtle warm center spine cord rings
        if u.size > 0:
            is_rib = (u < 0.025) & (abs(math.sin(t_y * math.pi * 5.0)) > 0.72)
            page_row = np.where(is_rib[:, None], np.array(gold_rgb, dtype=np.float32) * 1.05, page_row)

        canvas[y, px] = np.clip(page_row, 0, 255)

    return canvas.astype(np.uint8)


def place_above_book(img_rgb, book_rgb, crop_bottom_frac=0.0, top_y=18, max_h=752, max_w=640, zoom=1.0, trim_black=True):
    """Places a scene heroically & cleanly centered RIGHT ON TOP of the open ASCII book."""
    h, w, _ = img_rgb.shape
    if crop_bottom_frac > 0:
        img_rgb = img_rgb[: int(h * (1.0 - crop_bottom_frac)), :, :]
        h, w, _ = img_rgb.shape

    if trim_black:
        gray = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)
        ys, xs = np.nonzero(gray > 10)
        if ys.size > 100:
            y0, y1 = max(0, ys.min() - 8), min(h, ys.max() + 8)
            x0, x1 = max(0, xs.min() - 8), min(w, xs.max() + 8)
            img_rgb = img_rgb[y0:y1, x0:x1]
            h, w, _ = img_rgb.shape

    scale = min(max_w / w, max_h / h) * zoom
    nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
    resized = cv2.resize(img_rgb, (nw, nh), interpolation=cv2.INTER_AREA)

    canvas = book_rgb.copy()
    ox = (OUT_W - nw) // 2
    oy = top_y + (max_h - nh)
    # Composite cleanly keeping rich book visible beneath black areas!
    region = canvas[max(0, oy) : min(OUT_H, oy + nh), max(0, ox) : min(OUT_W, ox + nw)]
    rh, rw, _ = region.shape
    sub = resized[:rh, :rw]
    sub_gray = cv2.cvtColor(sub, cv2.COLOR_RGB2GRAY)
    alpha = np.clip((sub_gray.astype(np.float32) - 8.0) / 14.0, 0.0, 1.0)[:, :, None]
    canvas[max(0, oy) : min(OUT_H, oy + nh), max(0, ox) : min(OUT_W, ox + nw)] = np.clip(
        sub * alpha + region * (1.0 - alpha), 0, 255
    ).astype(np.uint8)
    return canvas


def render_ascii_hd(frame_rgb, time_seed=0.0, bloom_strength=0.28, sat_boost=1.48, brightness=1.18, luma_thresh=10):
    """
    Signature VIVID @kodakku.ascii renderer:
    Preserves TRUE rich color saturation (NO washed-out white clipping!)
    with crisp individual Consolas Bold letters and delicate jewel bloom!
    """
    avg = cv2.resize(frame_rgb, (COLS, ROWS), interpolation=cv2.INTER_AREA).astype(np.float32)
    peak = frame_rgb.reshape(ROWS, CELL_H, COLS, CELL_W, 3).max(axis=(1, 3)).astype(np.float32)
    sampled = avg * 0.72 + peak * 0.28

    luma = 0.299 * sampled[:, :, 0] + 0.587 * sampled[:, :, 1] + 0.114 * sampled[:, :, 2]

    # Rich saturation boost WITHOUT washing highlights to white!
    gray3 = luma[:, :, None]
    vivid = gray3 + (sampled - gray3) * sat_boost
    vivid = np.clip(vivid * brightness, 0.0, 255.0)
    vivid[luma <= luma_thresh] = 0.0

    # Gentle non-clipping luminance curve for crisp character weight
    ln = np.clip((luma - luma_thresh) / (230.0 - luma_thresh), 0.0, 1.0)
    ln = np.power(ln, 0.88)
    ys, xs = np.indices((ROWS, COLS))
    shimmer = np.sin(xs * 0.71 + ys * 1.13 + time_seed * 2.2) * 0.024
    idx = np.clip(np.round((ln + shimmer) * (RAMP_LEN - 1)), 0, RAMP_LEN - 1).astype(np.int32)
    idx[luma <= luma_thresh] = 0

    glyph_grid = GLYPH_ATLAS[idx]
    # Use vibrant pixel color directly so letters read RICH gold, ruby, rose, emerald, sapphire!
    ascii_f = (glyph_grid[:, :, :, :, None] * vivid[:, :, None, None, :]).transpose(0, 2, 1, 3, 4).reshape(OUT_H, OUT_W, 3)

    if bloom_strength > 0:
        glow = cv2.GaussianBlur(ascii_f, (0, 0), sigmaX=3.2, sigmaY=3.2)
        ascii_f = np.clip(ascii_f + glow * bloom_strength, 0.0, 255.0)

    return ascii_f.astype(np.uint8)


def open_ffmpeg_writer(out_path, audio_src=None, duration=None, fps=FPS, crf=21):
    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{OUT_W}x{OUT_H}",
        "-r", str(fps),
        "-i", "-",
    ]
    if audio_src and os.path.exists(audio_src):
        cmd += ["-i", audio_src, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "128k"]
        if duration:
            cmd += ["-t", f"{duration:.2f}"]
        else:
            cmd += ["-shortest"]
    cmd += [
        "-c:v", "libx264",
        "-profile:v", "main",
        "-level", "3.1",
        "-preset", "medium",
        "-crf", str(crf),
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        out_path,
    ]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)


def apply_radial_reveal(frame, progress, cy_frac=0.58, feather=0.14):
    if progress >= 1.0:
        return frame
    h, w, _ = frame.shape
    ys, xs = np.indices((h, w), dtype=np.float32)
    nx = (xs - w * 0.5) / (w * 0.58)
    ny = (ys - h * cy_frac) / (h * 0.62)
    dist = np.sqrt(nx * nx + ny * ny)
    r = progress * 1.52
    mask = np.clip((r - dist) / feather, 0.0, 1.0)
    edge = np.exp(-((dist - r) / 0.04) ** 2) * (1.0 - progress * 0.35)
    out = frame.astype(np.float32) * mask[:, :, None]
    out += edge[:, :, None] * np.array([255.0, 198.0, 78.0]) * 0.65 * (mask < 0.99)[:, :, None]
    return np.clip(out, 0, 255).astype(np.uint8)


def add_sparkles(frame_rgb, t, count=120, seed=7, region_circle=None):
    rng = np.random.default_rng(seed)
    xs0 = rng.uniform(20, OUT_W - 20, count)
    ys0 = rng.uniform(20, 710, count)
    spds = rng.uniform(16, 48, count)
    phases = rng.uniform(0, math.pi * 2, count)
    warm = rng.random(count) > 0.62
    out = frame_rgb.copy()
    for i in range(count):
        px = int((xs0[i] + math.sin(t * 1.3 + phases[i]) * 18) % OUT_W)
        py = int((ys0[i] + t * spds[i]) % 710)
        if region_circle is not None:
            cx, cy, rad = region_circle
            if (px - cx) ** 2 + (py - cy) ** 2 > rad ** 2:
                continue
        tw = 0.55 + 0.45 * math.sin(t * 3.8 + phases[i])
        col = (int(255 * tw), int(206 * tw), int(92 * tw)) if warm[i] else (int(195 * tw), int(232 * tw), int(255 * tw))
        cv2.circle(out, (px, py), 2 if tw > 0.8 else 1, col, -1)
    return out


# Pre-build scene-matched ornate open antique ASCII books!
BOOK_RUBY = build_open_ascii_book_rgb(leather_rgb=(112, 22, 46), gold_rgb=(242, 188, 66), page_rgb=(218, 198, 152))
BOOK_VIOLET = build_open_ascii_book_rgb(leather_rgb=(92, 28, 76), gold_rgb=(242, 188, 66), page_rgb=(220, 200, 158))
BOOK_SAPPHIRE = build_open_ascii_book_rgb(leather_rgb=(24, 48, 108), gold_rgb=(238, 192, 74), page_rgb=(204, 198, 178))
BOOK_CRIMSON = build_open_ascii_book_rgb(leather_rgb=(104, 24, 34), gold_rgb=(242, 188, 66), page_rgb=(212, 192, 156))


def compose_p1():
    src = cv2.cvtColor(cv2.imread(SRC_P1), cv2.COLOR_BGR2RGB)
    return place_above_book(src, BOOK_RUBY, crop_bottom_frac=0.18, top_y=36, max_h=725, max_w=600)


def compose_p2():
    src = cv2.cvtColor(cv2.imread(SRC_P2), cv2.COLOR_BGR2RGB)
    return place_above_book(src, BOOK_VIOLET, crop_bottom_frac=0.18, top_y=40, max_h=715, max_w=610)


def compose_p3():
    src = cv2.cvtColor(cv2.imread(SRC_P3), cv2.COLOR_BGR2RGB)
    # Keep full portrait centered nicely right above the sapphire book!
    return place_above_book(src, BOOK_SAPPHIRE, crop_bottom_frac=0.0, top_y=18, max_h=710, max_w=540, trim_black=False)


def compose_p4(rgb):
    return place_above_book(rgb, BOOK_CRIMSON, crop_bottom_frac=0.0, top_y=18, max_h=710, max_w=540, trim_black=False)


def render_page1_snow_globe(duration=12.0):
    t0 = time.time()
    base = compose_p1()
    out_path = os.path.join(OUT_DIR, "page1_ascii.mp4")
    proc = open_ffmpeg_writer(out_path, AUDIO_P1, duration=duration, fps=FPS, crf=20)
    for fi in range(int(duration * FPS)):
        t = fi / FPS
        rev = min(1.0, max(0.0, (t - 0.1) / 2.6))
        rev_e = rev * rev * (3.0 - 2.0 * rev)
        work = add_sparkles(base, t, count=140, seed=11, region_circle=(OUT_W // 2, 260, 195))
        work = apply_radial_reveal(work, rev_e, cy_frac=0.60)
        proc.stdin.write(render_ascii_hd(work, t, bloom_strength=0.28, sat_boost=1.62, brightness=1.24).tobytes())
    proc.stdin.close()
    rc = proc.wait()
    print(f"[page1_ascii] rc={rc} size={os.path.getsize(out_path)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)


def render_page2_carousel(duration=12.0):
    t0 = time.time()
    base = compose_p2()
    out_path = os.path.join(OUT_DIR, "page2_ascii.mp4")
    proc = open_ffmpeg_writer(out_path, AUDIO_P2, duration=duration, fps=FPS, crf=20)
    for fi in range(int(duration * FPS)):
        t = fi / FPS
        rev = min(1.0, max(0.0, (t - 0.1) / 2.6))
        rev_e = rev * rev * (3.0 - 2.0 * rev)
        work = add_sparkles(base, t, count=95, seed=22)
        work = apply_radial_reveal(work, rev_e, cy_frac=0.60)
        proc.stdin.write(render_ascii_hd(work, t, bloom_strength=0.26, sat_boost=1.62, brightness=1.22).tobytes())
    proc.stdin.close()
    rc = proc.wait()
    print(f"[page2_ascii] rc={rc} size={os.path.getsize(out_path)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)


def render_page3_night_photo(duration=12.0):
    t0 = time.time()
    base = compose_p3()
    out_path = os.path.join(OUT_DIR, "page3_ascii.mp4")
    proc = open_ffmpeg_writer(out_path, AUDIO_P3, duration=duration, fps=FPS, crf=20)
    for fi in range(int(duration * FPS)):
        t = fi / FPS
        rev = min(1.0, max(0.0, (t - 0.1) / 2.8))
        rev_e = rev * rev * (3.0 - 2.0 * rev)
        work = add_sparkles(base, t, count=75, seed=33, region_circle=(OUT_W // 2, 185, 250))
        work = apply_radial_reveal(work, rev_e, cy_frac=0.58)
        proc.stdin.write(render_ascii_hd(work, t, bloom_strength=0.30, sat_boost=1.55, brightness=1.34, luma_thresh=8).tobytes())
    proc.stdin.close()
    rc = proc.wait()
    print(f"[page3_ascii] rc={rc} size={os.path.getsize(out_path)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)


def render_page4_video():
    t0 = time.time()
    cap = cv2.VideoCapture(SRC_P4)
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    out_path = os.path.join(OUT_DIR, "page4_ascii.mp4")
    proc = open_ffmpeg_writer(out_path, SRC_P4, duration=None, fps=src_fps, crf=22)
    fi = 0
    while True:
        ret, frame_bgr = cap.read()
        if not ret:
            break
        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        canvas = compose_p4(rgb)
        proc.stdin.write(render_ascii_hd(canvas, fi / src_fps, bloom_strength=0.26, sat_boost=1.48, brightness=1.22, luma_thresh=10).tobytes())
        fi += 1
    cap.release()
    proc.stdin.close()
    rc = proc.wait()
    print(f"[page4_ascii] frames={fi}/{total} rc={rc} size={os.path.getsize(out_path)/1024/1024:.2f}MB ({time.time()-t0:.1f}s)", flush=True)


def render_previews():
    preview_dir = r"C:\Users\user\.gemini\antigravity\brain\1866a323-1f26-4895-9ebf-af5155461eab\scratch"
    os.makedirs(preview_dir, exist_ok=True)
    cv2.imwrite(os.path.join(preview_dir, "vivid_p1.png"), cv2.cvtColor(render_ascii_hd(add_sparkles(compose_p1(), 1.5, 140, 11, (OUT_W // 2, 260, 195)), 1.5, 0.28, 1.62, 1.24), cv2.COLOR_RGB2BGR))
    cv2.imwrite(os.path.join(preview_dir, "vivid_p2.png"), cv2.cvtColor(render_ascii_hd(add_sparkles(compose_p2(), 1.5, 95, 22), 1.5, 0.26, 1.62, 1.22), cv2.COLOR_RGB2BGR))
    cv2.imwrite(os.path.join(preview_dir, "vivid_p3.png"), cv2.cvtColor(render_ascii_hd(add_sparkles(compose_p3(), 1.5, 75, 33, (OUT_W // 2, 185, 250)), 1.5, 0.30, 1.55, 1.34, 8), cv2.COLOR_RGB2BGR))
    cap = cv2.VideoCapture(SRC_P4)
    cap.set(cv2.CAP_PROP_POS_FRAMES, 90)
    _, f4 = cap.read()
    cap.release()
    cv2.imwrite(os.path.join(preview_dir, "vivid_p4.png"), cv2.cvtColor(render_ascii_hd(compose_p4(cv2.cvtColor(f4, cv2.COLOR_BGR2RGB)), 1.5, 0.26, 1.48, 1.22, 10), cv2.COLOR_RGB2BGR))
    print("Saved 4 vivid book-backed previews!")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    if mode == "preview":
        render_previews()
    else:
        render_page1_snow_globe()
        render_page2_carousel()
        render_page3_night_photo()
        render_page4_video()
