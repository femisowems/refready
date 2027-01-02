#!/bin/bash
# Designed drag-to-Applications DMG + uninstaller zip + app zip.
# Run after macos/build.sh. Outputs land in macos/dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="${REFREADY_VERSION:-1.0.0}"
APP="RefReady.app"
test -d "$APP" || { echo "Run build.sh first"; exit 1; }
mkdir -p dist
DMG="dist/RefReady-${VERSION}.dmg"
rm -f "$DMG" dist/RefReady-macOS.zip dist/RefReady-Uninstaller.zip

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
ditto "$APP" "$STAGE/$APP"
ln -s /Applications "$STAGE/Applications"
cp packaging/Uninstall-RefReady.command "$STAGE/Uninstall RefReady.command"
chmod +x "$STAGE/Uninstall RefReady.command"
mkdir -p "$STAGE/.background"
cp build-assets/dmg-background.png "$STAGE/.background/background.png"
cp build-assets/icon-512.png "$STAGE/.VolumeIcon.icns.png" 2>/dev/null || true

# Read-write image first so Finder layout + background stick, then compress.
RW="$STAGE/rw.dmg"
hdiutil create -srcfolder "$STAGE" -volname "RefReady" -fs HFS+ \
  -format UDRW -ov "$RW" >/dev/null
MOUNT="$(hdiutil attach "$RW" -readwrite -noverify -noautoopen | grep -Eo '/Volumes/.*' | tail -1)"
echo "Mounted at $MOUNT"
# hdiutil -srcfolder drops dotfiles: copy background in after mount.
mkdir -p "$MOUNT/.background"
cp build-assets/dmg-background.png "$MOUNT/.background/background.png"
cp "$APP/Contents/Resources/AppIcon.icns" "$MOUNT/.VolumeIcon.icns"
SetFile -a C "$MOUNT" 2>/dev/null || true

osascript <<APPLESCRIPT || echo "Finder layout skipped (headless) — DMG still valid"
tell application "Finder"
  tell disk "RefReady"
    open
    set current view of container window to icon view
    set toolbar visible of container window to false
    set statusbar visible of container window to false
    set bounds of container window to {200, 120, 860, 540}
    set viewOptions to the icon view options of container window
    set arrangement of viewOptions to not arranged
    set icon size of viewOptions to 110
    set background picture of viewOptions to file ".background:background.png"
    set position of item "RefReady.app" of container window to {165, 215}
    set position of item "Applications" of container window to {495, 215}
    set position of item "Uninstall RefReady.command" of container window to {330, 340}
    update without registering applications
    delay 1
    close
  end tell
end tell
APPLESCRIPT

sync
hdiutil detach "$MOUNT" >/dev/null
hdiutil convert "$RW" -format UDZO -imagekey zlib-level=9 -o "$DMG" >/dev/null
rm -f "$RW"

# Verify contents: app at root, Applications link, uninstaller, background.
VERIFY="$(hdiutil attach "$DMG" -readonly -noverify -noautoopen | grep -Eo '/Volumes/.*' | tail -1)"
echo "DMG contents:"
ls -la "$VERIFY"
test -d "$VERIFY/RefReady.app"
test -L "$VERIFY/Applications"
test -f "$VERIFY/Uninstall RefReady.command"
test -s "$VERIFY/RefReady.app/Contents/Resources/AppIcon.icns"
test -x "$VERIFY/RefReady.app/Contents/MacOS/RefReady"
hdiutil detach "$VERIFY" >/dev/null

ditto -c -k --keepParent "$APP" dist/RefReady-macOS.zip
UNZIP_STAGE="$(mktemp -d)"
cp packaging/Uninstall-RefReady.command "$UNZIP_STAGE/Uninstall RefReady.command"
chmod +x "$UNZIP_STAGE/Uninstall RefReady.command"
cat > "$UNZIP_STAGE/README.txt" <<'TXT'
RefReady Uninstaller
====================
Double-click "Uninstall RefReady.command" and confirm.

It removes RefReady.app from /Applications plus its local preferences,
caches and saved login on this Mac.

Your RefReady account, packets and references live online at
https://refready.starterdev.com and are NOT deleted.
TXT
ditto -c -k "$UNZIP_STAGE" dist/RefReady-Uninstaller.zip
rm -rf "$UNZIP_STAGE"

ls -lh dist/
shasum -a 256 dist/*
