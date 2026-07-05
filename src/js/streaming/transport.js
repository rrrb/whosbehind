// Steam Remote Play transport.
//
// STATUS: STUB. Valve's transport uses the SteamNetworkingSockets library
// over UDP (default port range 27031–27036) with:
//   * A custom reliable-fragment protocol on top of UDP.
//   * X25519 key exchange + AES-GCM per-packet encryption.
//   * Protobuf control channels: authentication, video, audio, input.
//
// None of that is doable inside a WebOS web app sandbox — no raw UDP,
// and the crypto material lives inside the paired Steam client. Two paths
// forward, both requiring code outside this scaffold:
//
//   A. Native companion service inside the .ipk (node addon calling into
//      libsteamnetworkingsockets), bridged via luna:// calls or a local
//      WebSocket. This is the "real" path.
//   B. A remote relay (a Linux box running an open-source Steam Remote Play
//      re-implementation) that terminates the Steam protocol and re-serves
//      the stream to the TV over WebRTC. Simpler client, but you'd be
//      running the relay.
//
// This module defines the interface both paths must satisfy so the rest of
// the app (session.js, decoder.js, audio.js, input) doesn't need to know
// which one is providing frames.
(function () {
  function Transport(opts) {
    this.host = opts.host;
    this.onVideo = opts.onVideo || function () {};
    this.onAudio = opts.onAudio || function () {};
    this.onStats = opts.onStats || function () {};
    this.onState = opts.onState || function () {};
    this.state = 'idle';
    this._loop = null;
  }

  Transport.prototype._setState = function (s, detail) {
    this.state = s;
    this.onState(s, detail);
  };

  Transport.prototype.connect = function () {
    var self = this;
    self._setState('connecting');
    // TODO(companion): open ws://127.0.0.1:<port> to the local native
    // service and forward audio/video/input frames.
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        // In stub mode we advertise the failure clearly rather than
        // silently pretending to be connected.
        self._setState('error', 'transport-not-implemented');
        reject(new Error('Steam Remote Play transport not implemented in this build. ' +
                         'A native companion service is required — see README.'));
      }, 300);
    });
  };

  Transport.prototype.sendInput = function (frame) {
    // frame = { seq, buttons, axes, timestampUs }
    if (this.state !== 'streaming') return;
    // TODO(companion): forward to the native service.
  };

  Transport.prototype.disconnect = function () {
    if (this._loop) { cancelAnimationFrame(this._loop); this._loop = null; }
    this._setState('idle');
  };

  window.Transport = Transport;
})();
