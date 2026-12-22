"""Small copies of the pictures on the home page, for phones (assets/sm). Run by hand after a picture changes: python3 scripts/small-pictures.py"""
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent.parent / 'assets'
WIDTH = {'auyl-panorama': 1200, 'syrmaq': 480, 'home-night': 1100}
NAMES = ['auyl-panorama', 'syrmaq', 'people', 'history', 'traditions', 'music', 'sport', 'language', 'life', 'architecture',
         'era-ancient', 'era-medieval', 'era-turkic', 'era-khanate', 'era-imperial', 'era-soviet', 'era-modern',
         'home-night', 'home-lessons', 'home-games', 'home-cities', 'home-library']
(root / 'sm').mkdir(exist_ok=True)
for name in NAMES:
    picture = Image.open(root / f'{name}.webp').convert('RGB')
    w = min(picture.width, WIDTH.get(name, 480))
    picture.resize((w, round(picture.height * w / picture.width)), Image.LANCZOS).save(root / 'sm' / f'{name}.webp', quality=64, method=6)
    print(name, (root / 'sm' / f'{name}.webp').stat().st_size // 1024, 'KB')
