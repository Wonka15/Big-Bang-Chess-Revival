#!/bin/bash
set -e
cd "$(dirname "$0")"

echo ""
echo "Big Bang Chess Revival — Python Setup"
echo "====================================="
echo ""

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 was not found."
  echo "Install Python 3 from https://www.python.org/downloads/macos/"
  echo "Then double-click setup.command again."
  read -r -p "Press Return to close..."
  exit 1
fi

python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt

echo ""
echo "Setup complete! Python tools are ready."
echo "Next: double-click demo.command to run a sample chess check."
echo ""
read -r -p "Press Return to close..."
