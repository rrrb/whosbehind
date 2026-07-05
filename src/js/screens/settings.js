Router.register('settings', {
  hints: [{ key: 'BACK', label: 'Back' }, { key: 'OK', label: 'Change' }],
  render: function (root, api) {
    var s = Storage.state.settings;
    var choices = {
      resolution: ['720p', '1080p', '1440p'],
      framerate:  [30, 60, 120],
      codec:      ['h264', 'hevc'],
      bitrateKbps:[5000, 10000, 15000, 25000, 40000],
      audioChannels: ['stereo', '5.1']
    };

    var el = document.createElement('div');
    el.className = 'screen';
    var rows = Object.keys(choices).map(function (key) {
      var value = s[key];
      return '' +
        '<div class="list-item" data-focus data-setting="' + key + '">' +
          '<div>' + label(key) + '</div>' +
          '<div class="tile-badge">' + escapeHtml(String(value)) + '</div>' +
        '</div>';
    }).join('');

    el.innerHTML = '<h1>Settings</h1><div class="list">' + rows + '</div>';
    root.appendChild(el);

    el.addEventListener('click', function (e) {
      var row = e.target.closest('[data-setting]');
      if (!row) return;
      var key = row.getAttribute('data-setting');
      var opts = choices[key];
      var cur = opts.indexOf(s[key]);
      var next = opts[(cur + 1) % opts.length];
      var patch = {}; patch[key] = next;
      Storage.updateSettings(patch);
      Router.go('settings', {}, { replace: true });
    });
  },
  teardown: function () {}
});

function label(k) {
  return ({
    resolution: 'Resolution',
    framerate:  'Frame rate',
    codec:      'Video codec',
    bitrateKbps:'Bitrate (Kbps)',
    audioChannels: 'Audio channels'
  })[k] || k;
}
