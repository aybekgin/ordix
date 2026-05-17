#!/usr/bin/env bash
# Prepend the AGPL SPDX header to any .ts/.tsx file (passed as args) that doesn't already have one.
# Designed to be invoked by lint-staged with the staged filenames as arguments.
# lint-staged automatically re-stages files modified by this script.

set -euo pipefail

HEADER="// SPDX-License-Identifier: AGPL-3.0-only"

[ $# -eq 0 ] && exit 0

modified=0
for f in "$@"; do
  [ -f "$f" ] || continue
  case "$f" in
    *.ts|*.tsx) ;;
    *) continue ;;
  esac

  if head -3 "$f" | grep -q "SPDX-License-Identifier"; then
    continue
  fi

  tmp="$(mktemp)"
  printf '%s\n\n' "$HEADER" > "$tmp"
  cat "$f" >> "$tmp"
  mv "$tmp" "$f"
  modified=$((modified + 1))
done

if [ "$modified" -gt 0 ]; then
  echo "Added SPDX header to $modified file(s)."
fi
