"""
Avtomatik tekshiruv va taqqoslash skripti (1–12-sahifalar bir xilligi uchun).

Tekshiradi:
  1. public/media/ ichidagi barcha 12 MP4 fayl:
     - Fayl butunligi (moov atom / kadrlar soni)
     - O'lcham (1–9: 720x928, 10–12: 720x932)
     - FPS (30.00) va davomiylik (1–9: ~15.0s, 10–12: ~12.0s)
     - Audio oqimi (AAC, 44100 Hz)
     - 1–4-sahifalarda pastki qirqish zonasi (y=868..928) toza qora ekanligi
  2. Frontend kodlarining yagona shablonga mosligi (src/pagesConfig.js, main.js,
     animationController.js, interaction.js, hdAsciiVideoStage.js).
  3. Ixtiyoriy ravishda --sheet <chiqish.jpg> orqali 12 sahifali umumiy
     taqqoslash rasmini yaratadi.

Ishlatish:
  python scripts/verify_pages_unified.py
  python scripts/verify_pages_unified.py --sheet previews/all_12_verified.jpg
"""

import argparse
import os
import re
import subprocess
import sys
import cv2
import imageio_ffmpeg
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIA_DIR = os.path.join(ROOT, "public", "media")
SRC_DIR = os.path.join(ROOT, "src")
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

EXPECTED_PAGES = [
    ("page1_unified.mp4", 720, 928, 30.0, 15.0, True),
    ("page2_unified.mp4", 720, 928, 30.0, 15.0, True),
    ("page3_unified.mp4", 720, 928, 30.0, 15.0, True),
    ("page4_unified.mp4", 720, 928, 30.0, 15.0, True),
    ("page5_aladdin.mp4", 720, 928, 30.0, 15.0, False),
    ("page6_hogwarts.mp4", 720, 928, 30.0, 15.0, False),
    ("page7_prince.mp4", 720, 928, 30.0, 15.0, False),
    ("page8_frozen.mp4", 720, 928, 30.0, 15.0, False),
    ("page9_window.mp4", 720, 928, 30.0, 15.0, False),
    ("page10_wave.mp4", 720, 932, 30.0, 12.0, False),
    ("page11_biowave.mp4", 720, 932, 30.0, 12.0, False),
    ("page12_aurora.mp4", 720, 932, 30.0, 12.0, False),
    ("page13_gargantua.mp4", 720, 928, 30.0, 10.1, False),
]


def probe_audio(path):
    res = subprocess.run([FFMPEG, "-i", path], capture_output=True, text=True)
    m = re.search(r"Audio:\s*([^\n]+)", res.stderr)
    return m.group(1).strip() if m else ""


def check_videos(sheet_path=None):
    errors = []
    thumbs = []
    print(f"{'Fayl':22s} | {'WxH':9s} | {'FPS':6s} | {'Dur':6s} | {'Audio':18s} | {'Holat'}")
    print("-" * 82)

    for fname, ew, eh, efps, edur, check_bottom_black in EXPECTED_PAGES:
        fpath = os.path.join(MEDIA_DIR, fname)
        if not os.path.exists(fpath):
            print(f"{fname:22s} | {'MISSING':9s} | {'-':6s} | {'-':6s} | {'-':18s} | XATO")
            errors.append(f"{fname}: fayl topilmadi")
            continue

        cap = cv2.VideoCapture(fpath)
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        nframes = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        dur = nframes / fps if fps > 0 else 0.0

        aud = probe_audio(fpath)
        has_aac_44k = ("aac" in aud.lower()) and ("44100 hz" in aud.lower())

        frame_ok = False
        bottom_ok = True
        if nframes > 0:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(nframes * 0.78))
            frame_ok, frame = cap.read()
            if frame_ok and check_bottom_black:
                bottom_max = int(frame[872:, :, :].max())
                bottom_ok = bottom_max <= 4
            if frame_ok and sheet_path:
                t = cv2.resize(frame, (240, 310), interpolation=cv2.INTER_AREA)
                cv2.putText(
                    t, fname.replace(".mp4", ""), (8, 22),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.52, (120, 235, 255), 1, cv2.LINE_AA
                )
                thumbs.append(t)
        cap.release()

        page_errs = []
        if not frame_ok or w == 0 or h == 0:
            page_errs.append("buzilgan video")
        if (w, h) != (ew, eh):
            page_errs.append(f"o'lcham {w}x{h} != {ew}x{eh}")
        if abs(fps - efps) > 0.1:
            page_errs.append(f"fps {fps:.2f} != {efps:.2f}")
        if abs(dur - edur) > 0.25:
            page_errs.append(f"dur {dur:.2f}s != {edur:.2f}s")
        if not has_aac_44k:
            page_errs.append("audio AAC 44100Hz emas")
        if not bottom_ok:
            page_errs.append("pastki qirqish zonasi qora emas")

        status = "OK" if not page_errs else "XATO: " + ", ".join(page_errs)
        aud_short = "AAC 44100 Hz" if has_aac_44k else (aud[:18] or "YO'Q")
        print(f"{fname:22s} | {w}x{h:<5} | {fps:6.2f} | {dur:5.2f}s | {aud_short:18s} | {status}")
        if page_errs:
            errors.append(f"{fname}: {', '.join(page_errs)}")

    if sheet_path and len(thumbs) >= 12:
        os.makedirs(os.path.dirname(os.path.abspath(sheet_path)), exist_ok=True)
        pad_n = (4 - (len(thumbs) % 4)) % 4
        if pad_n:
            thumbs.extend([np.zeros_like(thumbs[0]) for _ in range(pad_n)])
        rows = [np.hstack(thumbs[r * 4 : (r + 1) * 4]) for r in range(len(thumbs) // 4)]
        cv2.imwrite(sheet_path, np.vstack(rows), [int(cv2.IMWRITE_JPEG_QUALITY), 92])
        print(f"\nTaqqoslash rasmi saqlandi: {sheet_path}")

    return errors


def check_frontend():
    errors = []
    files = {
        "pagesConfig.js": os.path.join(SRC_DIR, "pagesConfig.js"),
        "main.js": os.path.join(SRC_DIR, "main.js"),
        "animationController.js": os.path.join(SRC_DIR, "animationController.js"),
        "interaction.js": os.path.join(SRC_DIR, "interaction.js"),
        "hdAsciiVideoStage.js": os.path.join(SRC_DIR, "videoScenes", "hdAsciiVideoStage.js"),
    }
    contents = {}
    for name, path in files.items():
        if not os.path.exists(path):
            errors.append(f"src/{name} topilmadi")
            continue
        with open(path, "r", encoding="utf-8") as f:
            contents[name] = f.read()

    # 1. Barcha 12 sahifa bitta PAGES_CONFIG da ekanligi
    if "pagesConfig.js" in contents:
        ids = re.findall(r"id:\s*'page-(\d+)'", contents["pagesConfig.js"])
        if [int(i) for i in ids] != list(range(1, len(EXPECTED_PAGES) + 1)):
            errors.append(f"PAGES_CONFIG sahifalar tartibi noto'g'ri: {ids}")

    # 2. Eski takrorlanuvchi o'zgaruvchilar olib tashlanganligi
    forbidden = ["p1PyStage", "p2PyStage", "p1Reveal", "p2Reveal", "aladdinReveal", "hogwartsReveal"]
    for name in ("main.js", "animationController.js", "interaction.js"):
        txt = contents.get(name, "")
        for sym in forbidden:
            if sym in txt:
                errors.append(f"src/{name} ichida eski takrorlanuvchi kod qolgan: {sym}")

    # 3. main.js barcha sahifalarni PAGES_CONFIG.map bilan qurishi
    if "PAGES_CONFIG.map" not in contents.get("main.js", ""):
        errors.append("src/main.js barcha sahifalarni PAGES_CONFIG.map orqali qurmayapti")

    # 4. hdAsciiVideoStage silliq opacity fade qo'llashi
    if "mat.opacity = p" not in contents.get("hdAsciiVideoStage.js", ""):
        errors.append("hdAsciiVideoStage.js da silliq opacity fade topilmadi")

    print("\nFrontend shablon tekshiruvi:", "OK (100% yagona)" if not errors else f"XATO ({len(errors)})")
    for e in errors:
        print("  -", e)
    return errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet", default="", help="12 sahifali taqqoslash rasmi yo'li")
    args = parser.parse_args()

    v_err = check_videos(args.sheet or None)
    f_err = check_frontend()
    all_err = v_err + f_err
    print("\nYakuniy natija:", "BARCHA TEKSHIRUVLAR O'TDI!" if not all_err else f"{len(all_err)} ta muammo topildi.")
    sys.exit(0 if not all_err else 1)


if __name__ == "__main__":
    main()
