#!/usr/bin/env bash
# Builds the two résumé PDFs the site links to, without editing the master in the resume repo:
#   Alan_Zheng_Resume.pdf  one page, from tools/resume_web.tex (curated from resume_og.tex)
#   Alan_Zheng_CV.pdf      the full master resume_og.tex
# Both drop the phone number, and the website link points at this site.
#
# Usage: tools/build-resume.sh path/to/resume/original/resume_og.tex
# Needs pdflatex and pdfinfo (TeX Live latex-extra and fonts-recommended, poppler-utils).
set -euo pipefail

master=${1:?path to resume_og.tex}
site=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Phone: the "\small 437-... $|$" line becomes just "\small".
# Website: any juicedcooky.github.io/... link becomes the site root.
scrub() {
  sed -E \
    -e 's/^([[:space:]]*\\small)[[:space:]]*[0-9]{3}-[0-9]{3}-[0-9]{4}[[:space:]]*\$\|\$[[:space:]]*$/\1/' \
    -e 's#https://juicedcooky\.github\.io/[^}]*\}\{\\underline\{juicedcooky\.github\.io/[^}]*\}#https://juicedcooky.github.io/}{\\underline{juicedcooky.github.io}#' \
    "$1"
}

build() { # build <tex source> <output name> <max pages>
  local name=${2%.pdf}
  scrub "$1" > "$work/$name.tex"
  if grep -Eq '[0-9]{3}-[0-9]{3}-[0-9]{4}' "$work/$name.tex"; then
    echo "$2: a phone number is still in the source; not building." >&2; exit 1
  fi
  (cd "$work" && for _ in 1 2; do pdflatex -interaction=nonstopmode -halt-on-error "$name.tex" > /dev/null; done)
  local pages
  pages=$(pdfinfo "$work/$name.pdf" | awk '/^Pages:/ {print $2}')
  if [ "$pages" -gt "$3" ]; then
    echo "$2 is $pages pages, expected at most $3; not copying." >&2; exit 1
  fi
  cp "$work/$name.pdf" "$site/$2"
  echo "Wrote $2 ($pages page(s))"
}

build "$site/tools/resume_web.tex" Alan_Zheng_Resume.pdf 1
build "$master" Alan_Zheng_CV.pdf 10
