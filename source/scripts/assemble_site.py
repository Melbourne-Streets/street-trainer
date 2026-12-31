"""Build the game page from template.html + embedded data (no network needed).
usage: python3 scripts/assemble_site.py <template.html> <out.html>   (run from the source folder)"""
import re, sys
SRC = {
  'LEAFLET_CSS': 'vendor/leaflet.css', 'LEAFLET_JS': 'vendor/leaflet.js',
  'STREETS': 'data/streets.min.json', 'LANDMARKS': 'data/landmarks.min.json', 'GRID': 'data/grid.json',
  'AREA3': 'data/area3.json', 'BASE': 'data/base.json', 'NUMBERS': 'data/numbers.json',
  'ROADS': 'data/roads.min.json',
}
t = open(sys.argv[1], encoding='utf-8').read()
parts = {k: open(v, encoding='utf-8').read() for k, v in SRC.items()}
# single pass, so embedded data can never be re-substituted
out = re.sub(r'/\*(%s)\*/' % '|'.join(SRC), lambda m: parts[m.group(1)], t)
missing = [k for k in SRC if '/*%s*/' % k in t and parts[k] == '']
assert not missing, missing
open(sys.argv[2], 'w', encoding='utf-8').write(out)
print(sys.argv[2], len(out))
