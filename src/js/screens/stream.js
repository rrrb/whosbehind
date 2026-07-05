// Stream screen. Owns a Session and a fullscreen <video> element.
// When Transport is stubbed, connect() rejects and we return to the
// library screen with an explanatory toast.
Router.register('stream', {
  hints: [
    { key: 'BACK', label: 'Exit stream' }
  ],
  render: function (root, api) {
    var self = this;
    var host = Storage.state.hosts.find(function (h) { return h.id === api.params.hostId; });
    if (!host) { api.back(); return; }

    var wrap = document.createElement('div');
    wrap.className = 'stream-root';
    wrap.innerHTML = '' +
      '<video id="v" autoplay playsinline muted></video>' +
      '<div class="stream-overlay">' +
        '<div class="stream-hud">' +
          '<div class="stat" id="hud-state">connecting…</div>' +
          '<div class="stats">' +
            '<div class="stat" id="hud-fps">-- fps</div>' +
            '<div class="stat" id="hud-bitrate">-- Mbps</div>' +
            '<div class="stat" id="hud-lat">-- ms</div>' +
          '</div>' +
        '</div>' +
        '<div></div>' +
      '</div>';
    root.appendChild(wrap);

    Bridge.keepAwake(true);

    var v = wrap.querySelector('#v');
    self.session = new Session(host, v, {
      onState: function (state, detail) {
        var hud = wrap.querySelector('#hud-state');
        if (hud) hud.textContent = state + (detail ? ' — ' + detail : '');
      },
      onStats: function (s) {
        if (!s.video) return;
        var v = wrap.querySelector('#hud-fps');
        var b = wrap.querySelector('#hud-bitrate');
        var l = wrap.querySelector('#hud-lat');
        v.textContent = Math.round(s.video.framesReceived) + ' frames';
        b.textContent = (s.video.bytesReceived / 125000).toFixed(1) + ' Mb';
        l.textContent = Math.round(s.video.lastFrameMs) + ' ms/frame';
      }
    });

    self.session.start()
      .then(function () { Router.toast('Connected', 'ok'); })
      .catch(function (e) {
        console.error(e);
        Router.toast(e.message || String(e), 'error', 6000);
        setTimeout(function () { api.back(); }, 300);
      });
  },
  teardown: function () {
    if (this.session) { try { this.session.stop(); } catch (_) {} this.session = null; }
    Bridge.keepAwake(false);
  }
});
