"""把 Chrome 真实渲染的 1280x720 PNG 原图压成符合 kit 限制（<=256 KiB/张）的 JPEG 参赛截图。
只做 JPEG 编码与体积控制，不裁剪、不合成、不修图。"""
from __future__ import annotations
import io
import pathlib
from PIL import Image

ROOT = pathlib.Path(r"D:\NeonRiverTown")
RAW = ROOT / "scripts" / "raw"
OUT = ROOT / "screenshots"
LIMIT = 262144
TARGET = 250000
MAP = [
    ("panorama", "1-panorama.jpg"),
    ("bridge", "2-bridge.jpg"),
    ("market", "3-market.jpg"),
    ("lighthouse", "4-lighthouse.jpg"),
]

def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*"):
        if old.is_file():
            old.unlink()
    for src, dst in MAP:
        im = Image.open(RAW / f"{src}.png").convert("RGB")
        if im.size != (1280, 720):
            raise SystemExit(f"unexpected size for {src}: {im.size}")
        chosen = None
        for q in range(92, 74, -1):
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=q, optimize=True, progressive=True, subsampling=1)
            data = buf.getvalue()
            if len(data) <= TARGET:
                chosen = (q, data)
                break
        if chosen is None:
            raise SystemExit(f"{src}: cannot fit under limit")
        q, data = chosen
        (OUT / dst).write_bytes(data)
        assert len(data) <= LIMIT
        print(f"{dst}: {len(data)} bytes  q={q}  {im.size[0]}x{im.size[1]}")

if __name__ == "__main__":
    main()