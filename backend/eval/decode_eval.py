"""QR decoding robustness using zxing-cpp (the engine behind the browser WASM fallback).

This measures image decoding only. Real-camera results come from the device matrix.
"""
import csv
import random
from pathlib import Path

import qrcode
import zxingcpp
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT.parent / "testdata" / "dataset.csv"
OUT = ROOT.parent / "docs" / "results" / "decode_results.md"
random.seed(7)


def make_qr(text: str) -> Image.Image:
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=8, border=4)
    qr.add_data(text)
    qr.make(fit=True)
    return qr.make_image(fill_color="black", back_color="white").convert("RGB")


def noisy(im: Image.Image) -> Image.Image:
    return Image.blend(im, Image.effect_noise(im.size, 40).convert("RGB"), 0.25)


def with_logo(im: Image.Image) -> Image.Image:
    im = im.copy()
    w, h = im.size
    s = int(min(w, h) * 0.18)
    ImageDraw.Draw(im).rectangle([(w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2], fill=(120, 120, 120))
    return im


VARIANTS = {
    "clean": lambda im: im,
    "rotated 15 deg": lambda im: im.rotate(15, expand=True, fillcolor="white"),
    "rotated 45 deg": lambda im: im.rotate(45, expand=True, fillcolor="white"),
    "blurred": lambda im: im.filter(ImageFilter.GaussianBlur(1.2)),
    "small (150 px)": lambda im: im.resize((150, 150), Image.NEAREST),
    "low contrast": lambda im: ImageEnhance.Contrast(im).enhance(0.35),
    "noisy": noisy,
    "centre obstruction (~3%)": with_logo,
}


def main() -> None:
    urls = [r["url"] for r in csv.DictReader(DATA.open(encoding="utf-8")) if len(r["url"]) <= 300]
    sample = random.sample(urls, min(60, len(urls)))
    results = {name: 0 for name in VARIANTS}

    for url in sample:
        base = make_qr(url)
        for name, fn in VARIANTS.items():
            found = zxingcpp.read_barcodes(fn(base), formats=zxingcpp.BarcodeFormat.QRCode)
            results[name] += int(any(r.text == url for r in found))

    lines = [f"# QR decoding robustness (zxing-cpp, {len(sample)} codes per condition)", "",
             "| Condition | Decoded | Success rate |", "|---|---|---|"]
    for name, ok in results.items():
        lines.append(f"| {name} | {ok}/{len(sample)} | {ok / len(sample) * 100:.1f}% |")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))


if __name__ == "__main__":
    main()