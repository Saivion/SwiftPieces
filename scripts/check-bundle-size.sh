#!/usr/bin/env bash
# Fails if the final bundled Worker exceeds the compressed limit (spec §4a: gate at ~8 MB).
set -euo pipefail
cd "$(dirname "$0")/.."
LIMIT_BYTES=$(( ${BUNDLE_LIMIT_MB:-8} * 1024 * 1024 ))
OUT=$(mktemp -d)
npx wrangler deploy --dry-run --outdir "$OUT" >/dev/null
# The Worker is several modules (main plus edge/gen/*.mjs, scripts/split-server-bundle.mjs), so the
# gate counts every uploaded module, each compressed on its own as Cloudflare stores them.
SIZE=0
while IFS= read -r -d '' f; do SIZE=$((SIZE + $(gzip -c "$f" | wc -c | tr -d ' '))); done < <(find "$OUT" -type f \( -name '*.js' -o -name '*.mjs' \) -print0)
printf "Worker bundle: %.2f MB compressed (limit %s MB)\n" "$(awk "BEGIN { print $SIZE / 1048576 }")" "${BUNDLE_LIMIT_MB:-8}"
if [ "$SIZE" -gt "$LIMIT_BYTES" ]; then
  echo "::error::Worker bundle exceeds limit"; exit 1
fi
