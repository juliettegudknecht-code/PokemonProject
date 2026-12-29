"""Build docs/assets/dex, the local artwork used by the site.

Usage: python analysis/bundle_art.py path/to/PokeAPI/sprites
Needs Pillow and rsvg-convert. Not needed to run the analysis.
"""
import csv
import io
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/assets/dex'
SIZE = 320  # Twice the largest portrait, so it stays sharp on phones.


def main(source):
    folder = Path(source) / 'sprites/pokemon'
    with open(ROOT / 'Pokemon.csv', encoding='utf8') as file:
        ids = sorted({int(row['#']) for row in csv.DictReader(file)})
    OUT.mkdir(parents=True, exist_ok=True)

    def convert(number):
        svg = folder / f'other/dream-world/{number}.svg'
        target = OUT / f'{number}.webp'
        if svg.exists():
            png = subprocess.run(
                ['rsvg-convert', '-w', str(SIZE), '-h', str(SIZE), '--keep-aspect-ratio', str(svg)],
                check=True, capture_output=True).stdout
            Image.open(io.BytesIO(png)).convert('RGBA').save(target, quality=75, alpha_quality=85, method=4)
        else:
            # A few Generation VI species only have the small game sprite.
            Image.open(folder / f'{number}.png').convert('RGBA').save(target, lossless=True, method=6)

    with ThreadPoolExecutor() as pool:
        list(pool.map(convert, ids))
    print(len(ids), 'images,', round(sum(p.stat().st_size for p in OUT.iterdir()) / 1e6, 1), 'MB')


if __name__ == '__main__':
    main(sys.argv[1])
