// Video pipeline. Feeds H.264 (Annex-B) or HEVC NAL units from the transport
// into a Media Source that the <video> element consumes.
//
// WebOS 5+ supports Media Source Extensions with hardware H.264 High and
// (on 2019+ panels) HEVC Main10. The MediaSource mime must exactly match
// what the codec pipeline expects — we probe once and pick the best.
(function () {
  var MIMES = [
    'video/mp4; codecs="avc1.640028"',      // H.264 High 4.0
    'video/mp4; codecs="avc1.42E01F"',      // H.264 Baseline 3.1 (fallback)
    'video/mp4; codecs="hev1.1.6.L120.90"'  // HEVC Main 4.0
  ];

  function pickMime() {
    if (typeof MediaSource === 'undefined') return null;
    for (var i = 0; i < MIMES.length; i++) {
      if (MediaSource.isTypeSupported(MIMES[i])) return MIMES[i];
    }
    return null;
  }

  function Decoder(videoEl) {
    this.videoEl = videoEl;
    this.mime = pickMime();
    this.ms = null;
    this.sb = null;
    this.queue = [];
    this.stats = { framesReceived: 0, framesDropped: 0, bytesReceived: 0, lastFrameMs: 0 };
    this._lastFrameAt = 0;
  }

  Decoder.prototype.start = function () {
    var self = this;
    if (!self.mime) return Promise.reject(new Error('No supported video mime'));
    return new Promise(function (resolve, reject) {
      self.ms = new MediaSource();
      self.videoEl.src = URL.createObjectURL(self.ms);
      self.ms.addEventListener('sourceopen', function onOpen() {
        try {
          self.sb = self.ms.addSourceBuffer(self.mime);
          self.sb.mode = 'sequence';
          self.sb.addEventListener('updateend', function () { self._pump(); });
          resolve();
        } catch (e) { reject(e); }
      }, { once: true });
    });
  };

  Decoder.prototype.push = function (chunk) {
    // chunk = Uint8Array of an fMP4 fragment (moof+mdat). The transport is
    // responsible for repackaging raw NALUs into fragments.
    this.stats.framesReceived++;
    this.stats.bytesReceived += chunk.byteLength;
    var now = performance.now();
    if (this._lastFrameAt) this.stats.lastFrameMs = now - this._lastFrameAt;
    this._lastFrameAt = now;
    this.queue.push(chunk);
    this._pump();
  };

  Decoder.prototype._pump = function () {
    if (!this.sb || this.sb.updating || !this.queue.length) return;
    var chunk = this.queue.shift();
    try { this.sb.appendBuffer(chunk); }
    catch (e) {
      if (e && e.name === 'QuotaExceededError') {
        // Trim head of buffer to make room.
        var buffered = this.sb.buffered;
        if (buffered.length) {
          try { this.sb.remove(buffered.start(0), buffered.start(0) + 2); } catch (_) {}
        }
        this.queue.unshift(chunk);
      } else {
        console.error('sourceBuffer.appendBuffer failed', e);
        this.stats.framesDropped++;
      }
    }
  };

  Decoder.prototype.stop = function () {
    try { if (this.ms && this.ms.readyState === 'open') this.ms.endOfStream(); } catch (_) {}
    if (this.videoEl.src) URL.revokeObjectURL(this.videoEl.src);
    this.videoEl.removeAttribute('src');
    this.videoEl.load();
    this.sb = null;
    this.ms = null;
    this.queue = [];
  };

  Decoder.pickMime = pickMime;
  window.Decoder = Decoder;
})();
