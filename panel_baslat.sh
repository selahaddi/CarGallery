#!/bin/bash
cd "$(dirname "$0")"

if [ ! -t 0 ]; then
  if command -v ptyxis &>/dev/null; then
    exec ptyxis -- bash "$0"
  elif command -v gnome-terminal &>/dev/null; then
    exec gnome-terminal -- bash "$0"
  elif command -v x-terminal-emulator &>/dev/null; then
    exec x-terminal-emulator -e bash "$0"
  fi
fi

echo "=================================================="
echo "      AutoRaten - Çalışan Yönetim Paneli"
echo "=================================================="
echo "Panel Adresi: http://localhost:5174"
echo "Durdurmak için Ctrl+C basabilirsiniz."
echo ""

npm run panel
