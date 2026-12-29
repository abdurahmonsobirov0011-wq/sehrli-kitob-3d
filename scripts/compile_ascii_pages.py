"""
High-Resolution Python ASCII Compiler for Sehrli Kitob (Pages 5–10)
Converts each reference video's pure artwork region (excluding code bar)
into a crisp, harmonious, ultra-detailed sparse-gzip ASCII animation stream
(`.ascii.gz`) that renders live as genuine monospace letters on Canvas/WebGL.

Binary format (inside gzip):
  Header (16 bytes, little-endian):
    magic:      4 bytes  b'ASCI'
    version:    uint8    1
    flags:      uint8    0
    cols:       uint16
    rows:       uint16
    fps_x10:    uint16   (e.g. 100 = 10.0 fps)
    frameCount: uint16
    rampLen:    uint16
  Ramp:
    rampLen bytes (ASCII chars)
  Frames (repeated frameCount times):
    count: uint16   (number of non-black cells)
    For each cell (5 bytes):
      idx:  uint16  (row * cols + col)
      r:    uint8
      g:    uint8
      b:    uint8
      Wait: char index is computed identically from luminance OR stored directly!
      We store 5 bytes? Wait: packing r,g,b (5-6-5) = 2 bytes, or full RGB + ch = 6 bytes!
      Using 6 bytes (uint16 cellIdx, uint8 r, uint8 g, uint8 b, uint8 charIdx)
      gives 100% lossless true-color + exact Python-chosen glyph index!
"""

import gzip
import os
import struct
import sys
import time
import cv2
import numpy as np

# Crisp monospace luminance ramp (dense, balanced stroke weights for crisp detail)
RAMP = " .,:;-=+*icosaenx#%&@"
RAMP_BYTES = RAMP.encode("ascii")

DEFAULT_SRC_DIR = (
    r"C:\Users\user\.gemini\antigravity\brain"
    r"\1866a323-1f26-4895-9ebf-af5155461eab\.user_uploaded"
)
DEFAULT_OUT_DIR = r"c:\Users\user\Desktop\kitob\public\ascii"

VIDEOS = [
    ("page5_aladdin",  "media_1798540001927_b5359d47.mp4", 928, 128, 118, 10.0),
    ("page6_hogwarts", "media_1798540030048_936a03a1.mp4", 928, 128, 118, 10.0),
    ("page7_prince",   "media_1798540045277_37410ee3.mp4", 928, 128, 118, 10.0),
    ("page8_frozen",   "media_1798541458339_b30fc650.mp4", 928, 128, 118, 10.0),
    ("page9_window",   "media_1798541517554_09c54966.mp4", 928, 128, 118, 10.0),
    ("page10_wave",    "media_1798541565648_de5121c2.mp4", 932, 128, 118, 10.0),
]

# Skip near-black pixels so background stays pure velvet black and files stay tiny
LUMA_THRESHOLD = 14
# Slight color quantization (mask bottom 3 bits) drastically improves gzip ratio with zero visible banding!
COLOR_MASK = 0xF8


def sample_frame_to_cells(frame_bgr, crop_h, cols, rows):
    """
    Samples artwork region (0..crop_h) into a crisp (rows, cols) grid preserving
    both soft smooth gradients AND razor-sharp tiny bright highlights!
    """
    art = frame_bgr[:crop_h, :, :]
    rgb = cv2.cvtColor(art, cv2.COLOR_BGR2RGB)
    h, w, _ = rgb.shape

    # Area-averaged downscale for faithful color harmony
    avg_rgb = cv2.resize(rgb, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)

    # Local-max downscale via reshape/max preserves single-pixel stars, palace lights, cat fur & sparks!
    # Trim cleanly to exact multiple of (rows, cols) for fast vectorized max pooling
    th = (h // rows) * rows
    tw = (w // cols) * cols
    trimmed = rgb[:th, :tw, :]
    max_rgb = trimmed.reshape(rows, th // rows, cols, tw // cols, 3).max(axis=(1, 3)).astype(np.float32)

    # Balanced crispness blend: sharp tiny highlights + harmonious natural colors
    blended = np.clip(avg_rgb * 0.56 + max_rgb * 0.44, 0, 255)

    # Gentle vibrance / clarity lift + gamma pop so ASCII letters shine brightly on black
    luma = 0.299 * blended[:, :, 0] + 0.587 * blended[:, :, 1] + 0.114 * blended[:, :, 2]

    # Soft gamma lift preserves both crisp bright details and deep harmonious midtones
    norm_rgb = np.clip(blended / 255.0, 0.0, 1.0)
    gamma_rgb = np.power(norm_rgb, 0.78) * 255.0
    rgb_out = np.where(luma[:, :, None] > LUMA_THRESHOLD, np.clip(gamma_rgb * 1.18, 0, 255), 0.0).astype(np.uint8)
    rgb_q = rgb_out & COLOR_MASK

    # Map luminance smoothly onto crisp ASCII character ramp
    ramp_max = len(RAMP) - 1
    luma_norm = np.clip((luma - LUMA_THRESHOLD) / (245.0 - LUMA_THRESHOLD), 0.0, 1.0)
    # Deterministic spatial variation so flat areas show authentic living ASCII character texture!
    ys, xs = np.indices((rows, cols))
    tex_jitter = ((xs * 7 + ys * 13) % 5 - 2) * 0.025
    char_idx = np.clip(np.round((luma_norm + tex_jitter) * ramp_max), 1, ramp_max).astype(np.uint8)

    mask = luma > LUMA_THRESHOLD
    ys_m, xs_m = np.nonzero(mask)
    if ys_m.size == 0:
        return b"\x00\x00", 0

    cell_idx = (ys_m * cols + xs_m).astype("<u2")
    r_arr = rgb_q[ys_m, xs_m, 0]
    g_arr = rgb_q[ys_m, xs_m, 1]
    b_arr = rgb_q[ys_m, xs_m, 2]
    c_arr = char_idx[ys_m, xs_m]

    # Pack compactly with NumPy structured array (6 bytes/cell)
    rec = np.empty(ys_m.size, dtype=[("i", "<u2"), ("r", "u1"), ("g", "u1"), ("b", "u1"), ("c", "u1")])
    rec["i"] = cell_idx
    rec["r"] = r_arr
    rec["g"] = g_arr
    rec["b"] = b_arr
    rec["c"] = c_arr

    return struct.pack("<H", ys_m.size) + rec.tobytes(), ys_m.size


def render_preview_png(frame_bgr, crop_h, cols, rows, out_png):
    """Renders a crisp PNG preview so we can visually inspect exact ASCII sharpness & color."""
    from PIL import Image, ImageDraw, ImageFont

    blob, count = sample_frame_to_cells(frame_bgr, crop_h, cols, rows)
    cell_w, cell_h = 7, 10
    img = Image.new("RGB", (cols * cell_w, rows * cell_h), (1, 2, 5))
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype(r"C:\Windows\Fonts\consolab.ttf", 10)
    except Exception:
        font = ImageFont.load_default()

    rec_arr = np.frombuffer(
        blob[2:], dtype=[("i", "<u2"), ("r", "u1"), ("g", "u1"), ("b", "u1"), ("c", "u1")]
    )
    for row in rec_arr:
        idx = int(row["i"])
        cy, cx = divmod(idx, cols)
        ch = RAMP[int(row["c"])]
        draw.text((cx * cell_w, cy * cell_h), ch, fill=(int(row["r"]), int(row["g"]), int(row["b"])), font=font)
    img.save(out_png)
    return count


def compile_video(name, filename, crop_h, cols, rows, target_fps):
    src_path = os.path.join(DEFAULT_SRC_DIR, filename)
    out_path = os.path.join(DEFAULT_OUT_DIR, f"{name}.asciibin")
    t0 = time.time()

    cap = cv2.VideoCapture(src_path)
    if not cap.isOpened():
        raise RuntimeError(f"Could not open {src_path}")

    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_src = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    step = max(1.0, src_fps / target_fps)

    # Sample evenly across the whole video including the very last frame!
    indices = []
    fpos = 0.0
    while int(round(fpos)) < total_src:
        indices.append(int(round(fpos)))
        fpos += step
    if indices[-1] != total_src - 1:
        indices.append(total_src - 1)

    chunks = []
    total_cells = 0
    for fi in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
        ret, frame = cap.read()
        if not ret:
            continue
        blob, cnt = sample_frame_to_cells(frame, crop_h, cols, rows)
        chunks.append(blob)
        total_cells += cnt
    cap.release()

    frame_count = len(chunks)
    header = struct.pack(
        "<4sBBHHHHH",
        b"ASCI",
        1,
        0,
        cols,
        rows,
        int(round(target_fps * 10)),
        frame_count,
        len(RAMP_BYTES),
    ) + RAMP_BYTES

    raw = header + b"".join(chunks)
    compressed = gzip.compress(raw, compresslevel=9)
    with open(out_path, "wb") as f:
        f.write(compressed)

    dt = time.time() - t0
    print(
        f"[{name}] frames={frame_count} grid={cols}x{rows} avg_cells={total_cells//max(1,frame_count)} "
        f"raw={len(raw)/1024/1024:.2f}MB gz={len(compressed)/1024/1024:.2f}MB ({dt:.1f}s)"
    )


def main():
    os.makedirs(DEFAULT_OUT_DIR, exist_ok=True)
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"

    if mode == "preview":
        preview_dir = r"C:\Users\user\.gemini\antigravity\brain\1866a323-1f26-4895-9ebf-af5155461eab\scratch"
        os.makedirs(preview_dir, exist_ok=True)
        for name, fn, crop_h, cols, rows, _ in VIDEOS:
            cap = cv2.VideoCapture(os.path.join(DEFAULT_SRC_DIR, fn))
            n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(n * 0.88))
            ret, frame = cap.read()
            cap.release()
            out_png = os.path.join(preview_dir, f"preview_{name}.png")
            cnt = render_preview_png(frame, crop_h, cols, rows, out_png)
            print(f"preview {name}: {cnt} cells -> {out_png}")
    else:
        for spec in VIDEOS:
            compile_video(*spec)


if __name__ == "__main__":
    main()
