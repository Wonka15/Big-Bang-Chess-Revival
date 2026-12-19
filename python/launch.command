#!/bin/bash
set -e
cd "$(dirname "$0")"

if [ ! -x ".venv/bin/python" ]; then
  echo "Python tools are not set up yet."
  echo "Please double-click setup.command first."
  read -r -p "Press Return to close..."
  exit 1
fi

exec .venv/bin/python tools/control_panel.py
