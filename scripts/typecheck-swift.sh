#!/usr/bin/env bash
# Type-checks every registry Swift file against the iOS simulator SDK so no
# invented API can ship. Metal files are compiled with the Metal compiler.
#
# Each piece is checked twice, because people copy it into both kinds of app:
#   default     Swift 6 with the default (nonisolated) isolation, as in older projects.
#   main-actor  the way an app created with Xcode 26 or later builds it: the main actor as the default
#               isolation, with Approachable Concurrency on. Helpers that run off the main actor (layout
#               keys, shape paths, animatable data, color providers) must be `nonisolated` to build here,
#               and warnings fail, since here they mark main-actor code reached from off the main actor.
set -euo pipefail
cd "$(dirname "$0")/.."

SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
SDK_VERSION=$(xcrun --sdk iphonesimulator --show-sdk-version)
TARGET="arm64-apple-ios${SDK_VERSION}-simulator"
fail=0

echo "Swift type-check against iOS ${SDK_VERSION} simulator SDK"
# The foundation files are checked as one: liquid sections build on motion sections (a press, a pop), and in a piece
# they always arrive together in one file. Everything in them is private, so separately neither could see the other.
cat registry/foundation/PieceMotion.swift registry/foundation/PieceLiquid.swift registry/foundation/PieceSound.swift > /tmp/swiftpieces-foundation.swift

# Every check is its own swiftc run (one file, or a block with its pieces), and each one reloads the SDK, so they run
# side by side, one per core (SWIFT_TYPECHECK_JOBS to change it). Results print in the same order as before, once
# all are done. Each job is a line: mode, then the files to check together, tab-separated.
JOBS=${SWIFT_TYPECHECK_JOBS:-$(sysctl -n hw.ncpu 2>/dev/null || nproc 2>/dev/null || echo 2)}
WORK=$(mktemp -d /tmp/swiftpieces-typecheck.XXXXXX)
trap 'rm -rf "$WORK"' EXIT
jobs_file="$WORK/jobs"
: > "$jobs_file"
while IFS= read -r file; do
  for mode in default main-actor; do printf '%s\t%s\n' "$mode" "$file" >> "$jobs_file"; done
done < <( { find registry/swift -name '*.swift'; echo /tmp/swiftpieces-foundation.swift; } | sort)

# A block is checked together with the pieces it is built from (its header's registryDependencies), the way it
# lands in an app: the CLI installs them beside it, and it uses their public types.
if [ -d registry/blocks ]; then
  while IFS= read -r file; do
    deps=$(sed -n 's/^\/\/ registryDependencies: *\[\(.*\)\]$/\1/p' "$file" | tr -d ' "' | tr ',' '\n')
    sources="$file"
    for dep in $deps; do
      dep_file=$(find registry/swift -name "${dep}.swift" | head -1)
      if [ -z "$dep_file" ]; then printf "  FAIL  %s: no piece named %s\n" "$file" "$dep"; fail=1; continue; fi
      sources="$sources"$'\t'"$dep_file"
    done
    for mode in default main-actor; do printf '%s\t%s\n' "$mode" "$sources" >> "$jobs_file"; done
  done < <(find registry/blocks -name '*.swift' | sort)
fi

# One job: type-check its files, and leave "ok" or "FAIL" plus the compiler's output in $WORK/<line number>.
check() {
  local n=$1 line mode
  line=$(sed -n "${n}p" "$jobs_file")
  mode=${line%%$'\t'*}
  local IFS=$'\t'
  # shellcheck disable=SC2206
  local sources=(${line#*$'\t'})
  local flags=()
  if [ "$mode" = main-actor ]; then flags=(-default-isolation MainActor -enable-upcoming-feature InferIsolatedConformances
    -enable-upcoming-feature NonisolatedNonsendingByDefault -warnings-as-errors); fi
  # `${flags[@]+...}` keeps an empty array from tripping `set -u` in the bash 3.2 macOS ships.
  if xcrun swiftc -typecheck -parse-as-library -target "$TARGET" -sdk "$SDK" -swift-version 6 ${flags[@]+"${flags[@]}"} "${sources[@]}" >"$WORK/$n.log" 2>&1; then
    printf "  ok    %-10s %s\n" "$mode" "${sources[0]}" > "$WORK/$n"
  else
    printf "  FAIL  %-10s %s\n" "$mode" "${sources[0]}" > "$WORK/$n"; cat "$WORK/$n.log" >> "$WORK/$n"
  fi
}
export -f check
export jobs_file WORK TARGET SDK
total=$(wc -l < "$jobs_file" | tr -d ' ')
seq 1 "$total" | xargs -P "$JOBS" -I{} bash -c 'check {}'
for n in $(seq 1 "$total"); do
  cat "$WORK/$n"
  if grep -q '^  FAIL' "$WORK/$n"; then fail=1; fi
done

# UIKit runs a dynamic color's provider on whatever thread resolves the color, and SwiftUI resolves colors
# on its render thread. A provider written in main-actor code inherits the main actor unless it is
# @Sendable, and Swift then traps when it runs there (issue #40). The compiler can't see this one.
unsendable=$(grep -rnE 'UIColor *\{|dynamicProvider: *\{' registry/swift $( [ -d registry/blocks ] && echo registry/blocks ) --include='*.swift' | grep -v '@Sendable' | grep -vE -- '-> *UIColor *\{' || true)
if [ -n "$unsendable" ]; then
  echo "  FAIL  UIColor providers must be @Sendable:"; echo "$unsendable"; fail=1
fi

# Liquid glass (LIQUID_GLASS.md). A piece's own code is everything before its vendored "Piece motion" or
# "Piece liquid" block; the foundation's code inside those blocks is allowed what pieces are not.
own() { awk '/^\/\/ MARK: - Piece (motion|liquid)$/ { exit } { print FILENAME ":" FNR ": " $0 }' "$1"; }
pieces=$(find registry/swift $( [ -d registry/blocks ] && echo registry/blocks ) -name '*.swift' | sort)
# Two font weights (Clear glass, 2026-12-16): regular and medium, for every string and SF Symbol. Nothing
# lighter, nothing heavier. Haptic weights (`.impact(weight: .light)`) are not fonts.
weights=$(for f in $pieces; do own "$f"; done | grep -E 'weight: *\.(ultraLight|thin|light|semibold|bold|heavy|black)\b|\.(weight|fontWeight)\(\.(ultraLight|thin|light|semibold|bold|heavy|black)\)|\.bold\(\)|Font\.Weight\.(ultraLight|thin|light|semibold|bold|heavy|black)\b' | grep -vE 'impact\(|SensoryFeedback|sensoryFeedback' || true)
if [ -n "$weights" ]; then
  echo "  FAIL  font weights other than regular and medium (LIQUID_GLASS.md, rule 13):"; echo "$weights"; fail=1
fi
# Glass only through the foundation, except a piece whose subject is glass itself, marked on the line.
raw=$(for f in $pieces; do own "$f"; done | grep -E '\.glassEffect\(|GlassEffectContainer|\.(ultraThin|thin|regular|thick|ultraThick)Material\b' | grep -v 'liquid: native' || true)
if [ -n "$raw" ]; then
  echo "  FAIL  glass written outside the foundation; use .pieceLiquid and PieceLiquidGroup (LIQUID_GLASS.md, rule 1):"; echo "$raw"; fail=1
fi

while IFS= read -r file; do
  if xcrun -sdk iphonesimulator metal -c "$file" -o /tmp/swiftpieces-shader.air 2>/tmp/swiftpieces-metal.log; then
    printf "  ok    %s\n" "$file"
  else
    printf "  FAIL  %s\n" "$file"; cat /tmp/swiftpieces-metal.log; fail=1
  fi
done < <(find registry/swift -name '*.metal' | sort)

exit $fail
