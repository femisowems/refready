#!/bin/bash
# RefReady uninstaller — removes the Mac app and its local data.
# Your RefReady account, packets and references live online at
# refready.starterdev.com and are NOT deleted.
set -u
APP="/Applications/RefReady.app"
BUNDLE_ID="io.starterdev.refready"

osascript <<'APPLESCRIPT' || exit 0
set answer to button returned of (display dialog ¬
  "Uninstall RefReady?" & return & return & ¬
  "This removes RefReady.app and its local preferences, caches and saved login on this Mac." & return & return & ¬
  "Your account, packets and references stay online at refready.starterdev.com — nothing there is deleted." ¬
  buttons {"Cancel", "Uninstall"} default button "Cancel" with title "RefReady Uninstaller")
if answer is not "Uninstall" then error number -128
APPLESCRIPT

echo "Quitting RefReady…"
osascript -e 'tell application "RefReady" to quit' 2>/dev/null || true
pkill -x RefReady 2>/dev/null || true
sleep 1

removed=0
trash() {
  if [ -e "$1" ]; then
    echo "Removing $1"
    rm -rf "$1" && removed=$((removed + 1))
  fi
}

trash "$APP"
trash "$HOME/Applications/RefReady.app"
trash "$HOME/Library/Preferences/${BUNDLE_ID}.plist"
trash "$HOME/Library/Caches/${BUNDLE_ID}"
trash "$HOME/Library/WebKit/${BUNDLE_ID}"
trash "$HOME/Library/HTTPStorages/${BUNDLE_ID}"
trash "$HOME/Library/HTTPStorages/${BUNDLE_ID}.binarycookies"
trash "$HOME/Library/Application Support/RefReady"
trash "$HOME/Library/Saved Application State/${BUNDLE_ID}.savedState"
defaults delete "$BUNDLE_ID" 2>/dev/null || true

echo ""
if [ "$removed" -eq 0 ]; then
  echo "RefReady was not found on this Mac — nothing to remove."
else
  echo "RefReady removed ($removed item(s))."
fi
echo "Your online account and packets are untouched: https://refready.starterdev.com"
osascript -e 'display dialog "RefReady has been removed from this Mac.\n\nYour account and packets remain online at refready.starterdev.com." buttons {"OK"} default button "OK" with title "RefReady Uninstaller"' 2>/dev/null || true
read -r -p "Press Return to close…" _
