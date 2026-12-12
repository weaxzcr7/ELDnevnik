#!/usr/bin/env python3
"""Build the standalone public/avatar.html from avatar.src.html.

The source page loads three.js from a CDN through an import map. This script
bundles the page script together with three.js (esbuild) and inlines it, so the
result is one HTML file that works offline.

Usage:  python3 build.py [DEPS_DIR]
DEPS_DIR must contain node_modules with three@0.160.0 and esbuild
(npm i three@0.160.0 esbuild). Defaults to this folder.
"""
import os, re, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
deps = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else here)
src = open(os.path.join(here, 'avatar.src.html'), encoding='utf-8').read()
pat = r'<script type="importmap">.*?</script>\s*<script type="module">(.*?)</script>'
m = re.search(pat, src, re.S)
entry = os.path.join(deps, '_avatar_entry.js')
out_js = os.path.join(deps, '_avatar_bundle.js')
open(entry, 'w', encoding='utf-8').write(m.group(1))
subprocess.run([os.path.join(deps, 'node_modules', '.bin', 'esbuild'), entry, '--bundle', '--minify',
                '--format=iife', '--target=es2020', '--outfile=' + out_js], check=True, cwd=deps)
js = open(out_js, encoding='utf-8').read()
assert '</script' not in js.lower()
js = js.replace('<!--', '<\\!--')
html = re.sub(pat, lambda _: '<script>' + js + '</script>', src, flags=re.S)
dst = os.path.join(here, '..', 'public', 'avatar.html')
open(dst, 'w', encoding='utf-8').write(html)
print('wrote', os.path.normpath(dst), len(html), 'bytes')
