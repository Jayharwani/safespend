"""Cut Google Sans Flex (OFL-1.1) down to the axes and characters Headroom uses.

Run:  python scripts/gen-fonts.py     (needs: pip install fonttools brotli)

text    : wght 400-700, straight terminals, for everything you read
display : wght 500-800 x wdth 100-130, fully rounded, for the big numbers
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "node_modules/@fontsource-variable/google-sans-flex/files"
OUT = ROOT / "src/assets/fonts"

LATIN = "".join(chr(c) for c in range(0x20, 0x7F)) + "\u00a0£©·×–—‘’“”•…€−"
JOBS = [
    ("latin", "text", {"wght": (400, 700), "ROND": 0, "wdth": 100, "opsz": 17, "GRAD": 0, "slnt": 0}, LATIN),
    ("latin", "display", {"wght": (500, 800), "wdth": (100, 130), "ROND": 100, "opsz": 72, "GRAD": 0, "slnt": 0},
     "0123456789$£€−-,. " + "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'’?!:"),
    ("latin-ext", "rupee-text", {"wght": (400, 700), "ROND": 0, "wdth": 100, "opsz": 17, "GRAD": 0, "slnt": 0}, "₹"),
    ("latin-ext", "rupee-display", {"wght": (500, 800), "wdth": (100, 130), "ROND": 100, "opsz": 72, "GRAD": 0, "slnt": 0}, "₹"),
]

def build(job):
    src, name, limits, chars = job
    f = TTFont(SRC / f"google-sans-flex-{src}-full-normal.woff2")
    # Subset first: instancing 100 glyphs is far quicker than instancing all of them.
    o = subset.Options(); o.layout_features = ["kern", "liga", "tnum", "lnum", "ccmp", "locl", "mark", "case"]
    o.name_IDs = ["*"]; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(text=chars); s.subset(f)
    axes = {a.axisTag: (a.minValue, a.maxValue) for a in f["fvar"].axes}
    f = instancer.instantiateVariableFont(f, {k: v for k, v in limits.items() if k in axes})
    f.flavor = "woff2"
    out = OUT / f"gsf-{name}.woff2"; f.save(out)
    has = f.getBestCmap()
    missing = [c for c in chars if ord(c) not in has]
    return f"{out.name:26} {out.stat().st_size/1024:6.1f} KB  missing={missing}  axes={axes if name=='text' else ''}"

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for line in ex.map(build, JOBS): print(line)
