// Ties together transport, decoder, audio, and input. Owns the lifecycle
// of a single streaming session.
(function () {
  function Session(host, videoEl, opts) {
    this.host = host;
    this.videoEl = videoEl;
    this.opts = opts || {};
    this.transport = null;
    this.decoder = null;
    this.audio = null;
    this._inputSeq = 0;
    this._unsubGamepad = null;
    this._onStats = opts.onStats || function () {};
    this._onState = opts.onState || function () {};
    this._statsTimer = null;
  }

  Session.prototype.start = function () {
    var self = this;
    self.decoder = new Decoder(self.videoEl);
    self.audio = new AudioPipe();
    return Promise.all([self.decoder.start(), self.audio.start()])
      .then(function () {
        self.transport = new Transport({
          host: self.host,
          onVideo: function (chunk) { self.decoder.push(chunk); },
          onAudio: function (frame, ts) { self.audio.push(frame, ts); },
          onState: function (state, detail) { self._onState(state, detail); },
          onStats: function (s) { self._onStats(s); }
        });
        return self.transport.connect();
      })
      .then(function () {
        Gamepad.start();
        self._unsubGamepad = Gamepad.subscribe(function (state) {
          if (!state.length) return;
          var pad = state[0];
          self.transport.sendInput({
            seq: ++self._inputSeq,
            buttons: pad.buttons,
            axes: pad.axes,
            timestampUs: Math.floor(performance.now() * 1000)
          });
        });
        self._statsTimer = setInterval(function () {
          self._onStats({
            video: self.decoder.stats,
            audio: self.audio.stats,
            transport: self.transport.state
          });
        }, 1000);
      });
  };

  Session.prototype.stop = function () {
    if (this._statsTimer) { clearInterval(this._statsTimer); this._statsTimer = null; }
    if (this._unsubGamepad) { this._unsubGamepad(); this._unsubGamepad = null; }
    Gamepad.stop();
    if (this.transport) { this.transport.disconnect(); this.transport = null; }
    if (this.decoder) { this.decoder.stop(); this.decoder = null; }
    if (this.audio) { this.audio.stop(); this.audio = null; }
  };

  window.Session = Session;
})();
