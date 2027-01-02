"""Create a complete source-text font plus GB2312 common glyphs, from OFL Noto Serif CJK SC Regular.
Usage: python tools/build_font.py /path/to/NotoSerifCJK-Regular.ttc
Select the Simplified Chinese font, never a Japanese/Traditional fallback face.
"""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import sys
root=Path(__file__).resolve().parents[1]
files=[*root.glob('game/*.js'),*root.glob('game/*.css'),*root.glob('game/*.html'),root/'index.html']
source=set(ord(x) for p in files for x in p.read_text() if ord(x)>=32)
common=set()
# Use the full first-level GB2312 common characters and common punctuation
# including all language used in this game. Extra uncommon user input may use
# the OS's regular Song-style fallback.
for hi in range(0xB0,0xD8):
 for lo in range(0xA1,0xFF):
  try:common.add(ord(bytes([hi,lo]).decode('gb2312')))
  except (UnicodeDecodeError,TypeError):pass
chars=source|common|set(range(32,127))|set(range(0x3000,0x3040))|set(range(0xff00,0xff60))
font=TTFont(sys.argv[1],fontNumber=2)
cmap=font.getBestCmap()
missing={cp for cp in source if 0x3400<=cp<=0x9fff and cp not in cmap}
assert not missing,missing
options=subset.Options();options.flavor='woff';options.layout_features=['*']
subsetter=subset.Subsetter(options=options);subsetter.populate(unicodes=chars);subsetter.subset(font)
font.flavor='woff';font.save(root/'game/song.woff')
check=TTFont(root/'game/song.woff');rem={cp for cp in source if 0x3400<=cp<=0x9fff and cp not in check.getBestCmap()}
assert not rem,rem
print('weight',check['OS/2'].usWeightClass,'glyphs',len(check.getBestCmap()),'source CJK missing',len(rem),'bytes',(root/'game/song.woff').stat().st_size)
