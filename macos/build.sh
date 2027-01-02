#!/bin/bash
# Builds RefReady.app (ad-hoc signed, not notarized — no Apple Developer account).
set -euo pipefail
cd "$(dirname "$0")"
VERSION="${REFREADY_VERSION:-1.0.0}"
APP="RefReady.app"
rm -rf "$APP" build-assets
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" build-assets

swift generate-assets.swift build-assets
iconutil -c icns build-assets/RefReady.iconset -o "$APP/Contents/Resources/AppIcon.icns"
test -s "$APP/Contents/Resources/AppIcon.icns"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>RefReady</string>
  <key>CFBundleDisplayName</key><string>RefReady</string>
  <key>CFBundleIdentifier</key><string>io.starterdev.refready</string>
  <key>CFBundleVersion</key><string>${VERSION}</string>
  <key>CFBundleShortVersionString</key><string>${VERSION}</string>
  <key>CFBundleExecutable</key><string>RefReady</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundleIconName</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>Built by StarterDev</string>
</dict></plist>
PLIST

# Universal binary when both slices are available; fall back to host arch.
swiftc -O -target arm64-apple-macos12.0 RefReadyApp.swift -o build-assets/RefReady-arm64
swiftc -O -target x86_64-apple-macos12.0 RefReadyApp.swift -o build-assets/RefReady-x86_64
lipo -create build-assets/RefReady-arm64 build-assets/RefReady-x86_64 \
  -output "$APP/Contents/MacOS/RefReady"
chmod +x "$APP/Contents/MacOS/RefReady"

codesign --force --deep --sign - "$APP"
codesign --verify --deep --strict "$APP"
echo "Built $APP $VERSION ($(lipo -archs "$APP/Contents/MacOS/RefReady"))"
ls -la "$APP/Contents/Resources"
