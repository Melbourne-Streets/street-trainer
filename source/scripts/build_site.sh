#!/bin/sh
# Builds the website folder (../site) that goes on GitHub Pages. Run from the source folder.
set -e
mkdir -p ../site
python3 scripts/assemble_site.py template.html ../site/index.html
touch ../site/.nojekyll
[ -f ../site/config.js ] || cp config.example.js ../site/config.js
