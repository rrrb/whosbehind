// Library screen. Real Steam Remote Play delivers the user's library over
// the auth channel (protobuf `CMsgRemoteClientAppList`). Without the
// transport we can't fetch it, so this screen renders a placeholder plus
// a "Start desktop stream" tile — the intended MVP interaction is: stream
// the Steam Big Picture desktop and let the user drive it from there.
Router.register('library', {
  hints: [
    { key: 'OK',   label: 'Start stream' },
    { key: 'BLUE', label: 'Settings', color: 'blue' }
  ],
  render: function (root, api) {
    var host = Storage.state.hosts.find(function (h) { return h.id === api.params.hostId; });
    if (!host) { api.back(); return; }
    var el = document.createElement('div');
    el.className = 'screen';
    var placeholders = [
      { title: 'Steam Big Picture', sub: 'Stream the host desktop', badge: 'DESKTOP' }
    ];
    var tiles = placeholders.map(function (p, i) {
      return '' +
        '<div class="tile" data-focus' + (i === 0 ? ' data-focus-default' : '') + ' data-action="stream">' +
          '<div>' +
            '<div class="tile-title">' + escapeHtml(p.title) + '</div>' +
            '<div class="tile-sub">' + escapeHtml(p.sub) + '</div>' +
          '</div>' +
          '<span class="tile-badge">' + escapeHtml(p.badge) + '</span>' +
        '</div>';
    }).join('');

    el.innerHTML = '' +
      '<div class="header">' +
        '<div class="brand"><div class="brand-mark"></div><div class="brand-name">' + escapeHtml(host.name) + '</div></div>' +
      '</div>' +
      '<h1>Library</h1>' +
      '<h2>' + escapeHtml(host.address) + '</h2>' +
      '<div class="tile-grid">' + tiles + '</div>';
    root.appendChild(el);

    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-action="stream"]');
      if (t) api.go('stream', { hostId: host.id });
    });
  },
  teardown: function () {},
  onKey: function (key) {
    if (key === 'blue') { Router.go('settings'); return true; }
    return false;
  }
});
