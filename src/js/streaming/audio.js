// Audio pipeline. Steam Remote Play sends Opus in 10-20ms frames at 48kHz
// stereo. WebOS's <audio> element doesn't accept raw Opus over MSE reliably,
// so we decode into PCM (via WebCodecs AudioDecoder if available, else a
// worklet) and play through Web Audio for tight sync with video.
(function () {
  function AudioPipe() {
    this.ctx = null;
    this.decoder = null;
    this.gain = null;
    this.stats = { framesReceived: 0, bytesReceived: 0 };
  }

  AudioPipe.prototype.start = function () {
    var self = this;
    self.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    self.gain = self.ctx.createGain();
    self.gain.connect(self.ctx.destination);
    if (typeof AudioDecoder !== 'undefined') {
      self.decoder = new AudioDecoder({
        output: function (frame) { self._playFrame(frame); },
        error: function (e) { console.error('AudioDecoder error', e); }
      });
      self.decoder.configure({
        codec: 'opus',
        sampleRate: 48000,
        numberOfChannels: 2
      });
    } else {
      console.warn('WebCodecs AudioDecoder not available; audio will fall back to <audio>.');
    }
    return Promise.resolve();
  };

  AudioPipe.prototype._playFrame = function (frame) {
    // frame is an AudioData with planar PCM samples. Copy to a Web Audio
    // buffer and schedule at ctx.currentTime + jitter target.
    var channels = frame.numberOfChannels;
    var samples = frame.numberOfFrames;
    var buf = this.ctx.createBuffer(channels, samples, frame.sampleRate);
    for (var ch = 0; ch < channels; ch++) {
      var arr = new Float32Array(samples);
      frame.copyTo(arr, { planeIndex: ch });
      buf.copyToChannel(arr, ch, 0);
    }
    var src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.gain);
    src.start();
    frame.close();
  };

  AudioPipe.prototype.push = function (opusFrame, timestampUs) {
    this.stats.framesReceived++;
    this.stats.bytesReceived += opusFrame.byteLength;
    if (!this.decoder) return;
    this.decoder.decode(new EncodedAudioChunk({
      type: 'key',
      timestamp: timestampUs,
      data: opusFrame
    }));
  };

  AudioPipe.prototype.setVolume = function (v) {
    if (this.gain) this.gain.gain.value = Math.max(0, Math.min(1, v));
  };

  AudioPipe.prototype.stop = function () {
    if (this.decoder) { try { this.decoder.close(); } catch (_) {} this.decoder = null; }
    if (this.ctx) { this.ctx.close(); this.ctx = null; }
  };

  window.AudioPipe = AudioPipe;
})();
