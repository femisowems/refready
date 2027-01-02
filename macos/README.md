# RefReady for macOS

Lightweight Swift/WKWebView wrapper around https://refready.starterdev.com.
Persistent login cookies, external links open in the default browser,
Clearpath teal icon generated at build time (no binary assets in git).

## Build

```bash
bash macos/build.sh                 # -> macos/RefReady.app (universal, ad-hoc signed)
bash macos/packaging/make-dmg.sh    # -> macos/dist/ DMG + app zip + uninstaller zip
```

CI (`.github/workflows/macos.yml`) builds on macos-latest and publishes the
`macos-v1.0.0` GitHub release from `main` / manual dispatch.

Unsigned/not notarized (no Apple Developer account): first launch is
right-click → Open. Uninstaller removes the app + local preferences/caches;
the online account and packets are untouched.
