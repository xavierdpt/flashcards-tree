#!/usr/bin/env bash
# Create or update the Python environment of the generators (svg-tools/python/.venv).
set -euo pipefail
cd "$(dirname "$0")"
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install --quiet --upgrade pip
.venv/bin/pip install --quiet -r requirements.txt
echo "ok: $(.venv/bin/python --version) in $(pwd)/.venv"
