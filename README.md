# Steam Stream for WebOS

A WebOS TV app scaffold for a Steam Remote Play client. **This repo ships a working shell, not a working stream** — see [Status](#status) before you try to use it.

## What actually works

- Sideloadable WebOS app: `appinfo.json`, icons, splash, packaging via `ares-package`.
- 10-foot UI: host list, add-host, pairing, library, in-stream HUD, settings.
- Spatial focus manager, LG Magic Remote key routing, color-button hints.
- Gamepad API input capture with an Xbox-shaped button map.
- Media Source Extensions video pipeline (H.264 High + HEVC probe) wired to `<video>`.
- WebCodecs Opus audio pipeline (falls back to no-op if `AudioDecoder` is absent).
- `localStorage`-persisted paired hosts and settings.
- Desktop dev server (`scripts/serve-dev.sh`) so you can drive the UI without a TV.

## Status

The transport layer that would actually pull frames from Steam is **stubbed**. `src/js/streaming/transport.js` documents why in detail; the short version:

- Steam Remote Play runs on top of Valve's [`SteamNetworkingSockets`](https://partner.steamgames.com/doc/api/steamnetworkingsockets) — custom UDP with per-packet AES-GCM and a protobuf control channel. There is no public spec and no WebRTC/WebSocket fallback.
- WebOS apps run in a WebKit/Chromium sandbox with no raw UDP. So even with a perfect reverse-engineered protocol, an in-browser implementation is impossible.

The realistic paths to a working stream, in decreasing order of fidelity:

1. **Native companion service in the same `.ipk`.** Ship a `luna://com.whosbehind.steamstream.transport` service written against the [WebOS Node.js Service API](https://webostv.developer.lge.com/develop/references/service-api) that owns UDP sockets and a native codec bridge (via a small N-API addon that links `libsteamnetworkingsockets`). The client stays a web app and talks to the service over `luna://` or a `localhost` WebSocket. This is the path the code is shaped around — every stub in `transport.js` has a `TODO(companion)` marker.
2. **Local relay on a Linux/Windows box.** Run an open-source Steam Remote Play re-implementation (e.g. a fork of `steam-link-v2`) that terminates the Steam protocol and re-serves the stream to the TV as WebRTC. Simpler client, more infrastructure.
3. **Moonlight-for-WebOS.** Drop Steam entirely and talk NVIDIA GameStream, which is browser-implementable. Same UI, different backend. Not covered here.

## Layout

```
webos-meta/
  appinfo.json       WebOS manifest
  icon.png           80x80 launcher icon
  largeIcon.png      130x130 icon
  splash.png         1920x1080 splash
src/
  index.html         entrypoint
  css/app.css
  js/
    webos-bridge.js  luna:// wrapper w/ desktop stub
    storage.js       persisted hosts + settings
    router.js        screen router + key routing
    app.js           boot
    input/
      remote.js      LG remote keycode map
      gamepad.js     Gamepad API polling
      focus.js       spatial focus manager
    discovery/
      hosts.js       LAN discovery (stub) + manual add
    streaming/
      transport.js   Steam Remote Play transport (STUB — see file)
      decoder.js     H.264/HEVC via MSE
      audio.js       Opus via WebCodecs
      session.js     lifecycle glue
    screens/
      splash.js, hosts.js, add-host.js, pairing.js,
      library.js, stream.js, settings.js
scripts/
  build.sh           assemble build/
  package.sh         build + ares-package
  serve-dev.sh       desktop dev server
  make_icons.py      regenerate PNG icons (stdlib only)
```

## Building & sideloading

Prereqs: the [WebOS TV CLI](https://webostv.developer.lge.com/develop/tools/cli-installation) (`ares-*` commands) and Developer Mode enabled on the TV.

```sh
scripts/build.sh                    # produces build/
scripts/package.sh                  # produces dist/*.ipk
scripts/package.sh --install <dev>  # sideload + launch on <dev>
```

Register the TV once with `ares-setup-device`; the LG dev-mode app on the TV gives you the passphrase.

## Desktop dev loop

```sh
scripts/serve-dev.sh 8080
open http://localhost:8080
```

Arrow keys move focus, Enter selects, Backspace acts as **Back**. Color buttons: F1/F2/F3/F4 aren't wired — hit the buttons in-DOM if you need to trigger `red`/`green`/`yellow`/`blue` handlers.

Trying to start a stream against a paired host will surface `Steam Remote Play transport not implemented in this build. A native companion service is required — see README.` from `transport.js`. That's expected — the shell is complete, the transport isn't.

## Next steps if you want to make it stream

1. Add a `webos-meta/services/transport/` service with a `package.json`, a Node entrypoint, and a `luna://` interface: `pair(pin, host)`, `connect(host)`, `disconnect()`, `sendInput(frame)`. Emit video/audio frames over `subscribe`.
2. Vendor a native addon that wraps `libsteamnetworkingsockets` or a from-scratch reimplementation. This is the hard part; budget weeks, not days.
3. In `src/js/streaming/transport.js` replace the `setTimeout` reject in `connect()` with a `luna://` subscribe. Everything downstream (`decoder`, `audio`, `session`, `screens/stream.js`) already consumes the frame shapes.

## Legal

Steam and Steam Remote Play are trademarks of Valve. This project is not affiliated with or endorsed by Valve. Any transport implementation must be authored independently; do not copy code from the closed-source Steam client.
