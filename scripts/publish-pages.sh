#!/usr/bin/env bash
# Builds the static Coarena build and publishes it to the gh-pages branch.
# Live URL: https://nasim8499.github.io/coarena-ai/
set -euo pipefail
BASE="/coarena-ai"
OUT="$(mktemp -d)"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

NITRO_PRESET=node-server bunx vite build --base="${BASE}/" >/dev/null

PORT=4173 node .output/server/index.mjs & SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
for i in $(seq 1 40); do curl -sf "http://127.0.0.1:4173${BASE}/" -o /dev/null && break; sleep 0.5; done
curl -s "http://127.0.0.1:4173${BASE}/" -o "$OUT/index.html"
kill $SRV 2>/dev/null || true
trap - EXIT

cp -r .output/public/. "$OUT/"
cp "$OUT/index.html" "$OUT/404.html"
touch "$OUT/.nojekyll"

python3 - "$OUT" "$BASE" <<'PY'
import json, sys, pathlib, re
out, base = pathlib.Path(sys.argv[1]), sys.argv[2]
m = out / "manifest.webmanifest"
d = json.loads(m.read_text())
d["id"] = base
d["start_url"] = base + "/"
d["scope"] = base + "/"
for s in d.get("shortcuts", []):
    s["url"] = base + s["url"]
for i in d.get("icons", []):
    if i["src"].startswith("/"):
        i["src"] = base + i["src"]
m.write_text(json.dumps(d, indent=2))
sw = out / "sw.js"
t = sw.read_text()
t = re.sub(r'"/(?!/)', f'"{base}/', t)
sw.write_text(t)
PY

cd "$OUT"
git init -q
git checkout -q -b gh-pages
git add -A
git -c user.email=agent@base44.local -c user.name=Superagent commit -qm "Static Coarena build (${BASE})"
git push -q -f "$(git -C "$ROOT" remote get-url origin)" gh-pages
echo "published -> https://nasim8499.github.io${BASE}/"
