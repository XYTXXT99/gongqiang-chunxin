"""Count Chinese source-authored narrative characters, excluding comments,
UI-only modules, documentation, and the prose rewrite dictionary. Do not
count hypothetical combinations or repeated rendered text as new words.
Baseline 0.28.0: story modules 93,810 Han characters; all game text 120,949.
"""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
fixed='chronicle chronicle-view lantern-lines night-view exchanges visit-tales late-letters private-scenes festival-tales maid-tales heir-tales garden outings lives audience echoes years royal-view weddings succession birthday ministry rank life intrigue judgment inquest chronicle-stories dialogue-variety royal-dialogue romance-night'.split()
prefix=['place-stories-','visit-stories-','court-stories-','maid-stories-','letter-stories-','heir-stories-','festival-stories-','royal-stories-','royal-episodes-','chronicle-stories-']
mods=[p for p in (root/'game').glob('*.js') if p.stem in fixed or any(p.stem.startswith(x) for x in prefix)]
def count(p):
 s='\n'.join(x for x in p.read_text().splitlines() if not x.lstrip().startswith('//'))
 return len(re.findall(r'[\u3400-\u9fff]',s))
stats={p.name:count(p) for p in sorted(mods)}
print('Narrative source CJK:',sum(stats.values()),'target:',150000,'remaining:',max(0,150000-sum(stats.values())))
for name,val in stats.items():print(f'{val:6} {name}')
allfiles=[p for p in (root/'game').glob('*.js') if p.stem!='prose']+[root/'index.html',root/'game'/'screen.html']
print('All game CJK:',sum(count(p) for p in allfiles))
