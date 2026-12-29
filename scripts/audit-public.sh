#!/usr/bin/env bash
# Public-safety audit for the Free repo (Rev 3 §3.2, §11 step 12, §12).
# Fails if anything Pro-shaped, secret-shaped, or database-shaped is present.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
note() { printf "  %-8s %s\n" "$1" "$2"; }

echo "Public-safety audit"

# 1. No entitlement / billing / database code.
hits=$(grep -rniE "autumn|entitle|failOpen|drizzle|d1_databases|clerkMiddleware|ClerkProvider|CLERK_SECRET|license_key|keyHash" \
  --include='*.ts' --include='*.tsx' --include='*.jsonc' --include='*.json' --include='*.mjs' \
  app components lib scripts packages/brand/src packages/cli/src wrangler.jsonc next.config.ts open-next.config.ts package.json 2>/dev/null \
  | grep -viE "pro\.swiftpieces\.com|x-license-key|licenseKey|license key|readLicenseKey|writeLicenseKey|LICENSE_KEY|auth\.json|/license" )
if [ -n "$hits" ]; then note FAIL "entitlement/billing/db references:"; echo "$hits" | sed 's/^/           /'; fail=1; else note ok "no entitlement, billing or database code"; fi

# 2. No Pro categories or tiers in the registry schema/build. Blocks are a free type too (registry/blocks); Pro's
#    blocks are listed by name in lib/blocks.ts, and their source never lives here.
if grep -qE '"app-ui"|"screens"|"templates"|"agent-kit"|tier:' lib/registry-schema.ts scripts/build-registry.ts; then note FAIL "Pro categories or tiers in registry schema/build"; fail=1; else note ok "registry has no Pro categories or tiers"; fi
if [ -d registry/swift/blocks ] || [ -d registry/swift/screens ] || [ -d registry/swift/templates ] || [ -d registry/swift/app-ui ]; then note FAIL "Pro source folders under registry/swift"; fail=1; else note ok "no Pro source folders"; fi
if [ -d registry/blocks ]; then
  pro_names=$(sed -n 's/^ *name: "\([A-Za-z0-9]*Block\)",.*/\1/p' lib/blocks.ts)
  pro_src=""
  for n in $pro_names; do pro_src="$pro_src$(grep -rlE "(struct|class|enum) $n\b" registry 2>/dev/null)"; done
  themed=$(grep -rlE "spTheme|SPTheme|availability:" registry/blocks 2>/dev/null)
  if [ -n "$pro_src$themed" ]; then note FAIL "Pro block source or Pro theming under registry/:"; printf '%s\n' $pro_src $themed | sed 's/^/           /'; fail=1; else note ok "free blocks only: no Pro block source, no Pro theming"; fi
fi

# 3. Env: only NEXT_PUBLIC_ placeholders, and no secret-looking values anywhere tracked.
if git ls-files 2>/dev/null | grep -E '(^|/)\.env($|\.)|(^|/)\.dev\.vars$' | grep -q .; then note FAIL "an env file is tracked by git"; fail=1; else note ok "no env files tracked by git"; fi
for f in .env .env.local .env.production .dev.vars; do grep -qxF "$f" .gitignore || { note FAIL "$f missing from .gitignore"; fail=1; }; done
# phx_ is a PostHog personal API key (lib/views.ts reads one from a Worker secret); the phc_ project
# token is public by design and is not matched.
# git grep, not grep -r: only tracked files can ever be published, and a working tree holds
# build output that is not. The loose re_ pattern matches identifiers inside Xcode's build index
# and wrangler's dev bundle, both gitignored, so scanning the tree failed this gate every time it
# ran locally. A gate that always fails is a gate nobody reads.
# sp_live_ is a SwiftPieces Pro license key (Pro's lib/license.ts): 32 characters after the prefix, so
# usage text and test placeholders ("sp_live_test") stay well under the 16 this asks for.
if git grep -lE "(sk|pk)_(live|test)_[A-Za-z0-9]{12,}|am_sk_[A-Za-z0-9]{8,}|re_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|phx_[A-Za-z0-9]{20,}|sp_live_[A-Za-z0-9]{16,}" -- . ':!*.example*' 2>/dev/null | grep -q .; then note FAIL "secret-looking values in tracked files"; fail=1; else note ok "no secret-looking values in tracked files"; fi

# 4. No premium Swift in public/ or built assets (every free piece is MIT + Commons Clause, so we only check nothing outside registry/ ships Swift).
#    _registry-items/ is the free registry's own items, one per file (lib/registry-items.ts): private, checked below.
if grep -rl --exclude-dir=_registry-items "import SwiftUI" public .open-next/assets 2>/dev/null | grep -q .; then note FAIL "Swift source under public/ or built assets"; fail=1; else note ok "no Swift source in public assets"; fi
#    Those files are static assets, public unless the Worker runs first for them and middleware refuses them:
#    an advent piece must stay unreadable until its door opens.
if grep -qF '"/_registry-items/*"' wrangler.jsonc && grep -qF '_registry-items' middleware.ts; then note ok "registry item assets are private (run_worker_first + middleware)"; else note FAIL "public/_registry-items is not private: wrangler.jsonc run_worker_first and middleware.ts must both cover it"; fail=1; fi
#    Every item must reach the assets, or installs fail for it (the Worker no longer bundles items.json).
if [ -d .open-next/assets ]; then
  want=$(node -e 'console.log(Object.keys(require("./registry/__registry__/items.json")).length)')
  have=$(find .open-next/assets/_registry-items -name '*.json' 2>/dev/null | wc -l | tr -d ' ')
  if [ "$want" = "$have" ]; then note ok "all $have registry items in built assets"; else note FAIL "built assets hold $have of $want registry items (npm run registry:build before the OpenNext build)"; fail=1; fi
fi

# 5. No references into a sibling pro/ checkout.
if grep -rn "\.\./\.\./pro\|\.\./pro/" --include='*.ts' --include='*.tsx' --include='*.json' app components lib scripts packages 2>/dev/null | grep -q .; then note FAIL "imports reach into ../pro"; fail=1; else note ok "no imports into ../pro"; fi

# 6. The app library: only the free apps' remixes are built here. The Pro apps' screens live in the
#    Pro repo and reach Pro sessions through the Pro API, never this repo or its bundle. A stale
#    builder dist (tsc never deletes) counts too: it is what Next bundles.
recreations=packages/builder/src/definitions/catalog/recreations
free=$(sed -n 's/^export const FREE_RECREATIONS.*= \[\(.*\)\];$/\1/p' "$recreations/index.ts" | tr -d '" ' | tr ',' '\n' | sort)
built=$(ls "$recreations" | sed -n 's/\.build\.ts$//p' | sort)
if [ -n "$free" ] && [ "$free" = "$built" ]; then note ok "only the free apps' remixes are built here ($(echo "$free" | wc -l | tr -d ' '))"; else note FAIL "app remix builds here don't match FREE_RECREATIONS: $(echo $built)"; fail=1; fi
#    File names alone miss a build kept under any other name, so no tracked file but the free apps'
#    <slug>.build.ts may define an app build at all.
stray=$(git grep -l "export const build: CatalogBuilder" -- . ":!scripts/audit-public.sh" 2>/dev/null | grep -v -x -F "$(echo "$free" | sed "s|^|$recreations/|; s|$|.build.ts|")")
if [ -z "$stray" ]; then note ok "no app build outside the free apps' build files"; else note FAIL "app builds outside the free apps' build files: $(echo $stray)"; fail=1; fi
if [ -d packages/builder/dist/definitions/catalog/recreations ]; then
  dist=$(ls packages/builder/dist/definitions/catalog/recreations | sed -n 's/\.build\.js$//p' | sort)
  if [ "$dist" = "$free" ]; then note ok "the builder dist holds only the free apps' builds"; else note FAIL "the builder dist holds other builds (stale? npm run builder:build): $(echo $dist)"; fail=1; fi
fi

# Source maps: built client assets must not ship .map files or point at one, so DevTools only
# ever shows minified bundles.
for dir in .next/static .open-next/assets; do
  [ -d "$dir" ] || continue
  maps=$(find "$dir" -name '*.map' 2>/dev/null | head -5)
  refs=$(grep -rlE "sourceMappingURL=" "$dir" --include='*.js' --include='*.css' 2>/dev/null | head -5)
  if [ -n "$maps$refs" ]; then note FAIL "source maps under $dir:"; printf '%s\n' $maps $refs | sed 's/^/           /'; fail=1; else note ok "no source maps under $dir"; fi
done

# Asset cache policy: public/_headers must reach the Workers assets directory, or every
# content-hashed /_next/static chunk goes back to `max-age=0, must-revalidate` and the browser
# revalidates the whole bundle on every navigation. Silent when it regresses, so it is checked.
if [ -d .open-next/assets ]; then
  if grep -q "max-age=31536000, immutable" .open-next/assets/_headers 2>/dev/null; then
    note ok "immutable cache policy present in built assets"
  else
    note FAIL "_headers missing or without an immutable policy in .open-next/assets"; fail=1
  fi
fi

# Worker size: Cloudflare refuses a Worker over 64 MiB uncompressed, on every plan. lib/source.ts is
# the docs' compiled MDX (about 20 MB with every piece's highlighted source), and each server entry
# that imports it bundles its own copy, so only the docs pages may: search and the sitemap read
# registry/__registry__/docs.json. Three copies is what broke the 2026-10-02 deploy.
importers=$(grep -rlE "from ['\"]@/lib/source['\"]" app components lib 2>/dev/null | grep -v "^app/docs/")
if [ -n "$importers" ]; then note FAIL "lib/source.ts imported outside app/docs (each importer adds a ~20 MB copy):"; echo "$importers" | sed 's/^/           /'; fail=1; else note ok "only the docs pages import the compiled MDX"; fi
handler=.open-next/server-functions/default/handler.mjs
if [ -f "$handler" ]; then
  mib=$(( $(wc -c < "$handler") / 1048576 ))
  if [ "$mib" -ge 56 ]; then note FAIL "server bundle is ${mib} MiB uncompressed (Cloudflare's limit is 64 MiB for the whole Worker)"; fail=1; else note ok "server bundle ${mib} MiB uncompressed (Cloudflare's limit: 64)"; fi
fi

# Cache interception (open-next.config.ts) must answer a segment prefetch with that segment. An
# @opennextjs/aws without the `segmentData` branch answers it with the whole page, and the client
# re-prefetches in a loop.
interceptor=node_modules/@opennextjs/aws/dist/core/routing/cacheInterceptor.js
if ! grep -qE "enableCacheInterception:\s*true" open-next.config.ts; then
  note ok "cache interception is off"
elif grep -q "segmentData" "$interceptor" 2>/dev/null; then
  note ok "cache interception answers segment prefetches with their segment"
else
  note FAIL "cache interception is on, but $interceptor has no segmentData branch (segment prefetches would loop)"; fail=1
fi

[ $fail -eq 0 ] && echo "Audit passed." || { echo "Audit failed."; exit 1; }
