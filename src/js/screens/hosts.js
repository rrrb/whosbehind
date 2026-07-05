Router.register('hosts', {
  hints: [
    { key: 'OK',    label: 'Connect' },
    { key: 'GREEN', label: 'Add host', color: 'green' },
    { key: 'RED',   label: 'Remove',   color: 'red'   },
    { key: 'BLUE',  label: 'Settings', color: 'blue'  }
  ],
  render: function (root, api) {
    var self = this;
    self.api = api;
    var el = document.createElement('div');
    el.className = 'screen';
    var hosts = Discovery.knownHosts();

    var header = '' +
      '<div class="header">' +
        '<div class="brand"><div class="brand-mark"></div><div class="brand-name">Steam Stream</div></div>' +
      '</div>' +
      '<h1>Your gaming PCs</h1>';

    if (hosts.length === 0) {
      el.innerHTML = header +
        '<div class="empty">' +
          '<div class="big">No hosts yet</div>' +
          '<p>Press the <b>green</b> button to add a host by IP address.</p>' +
          '<button class="btn primary" data-focus data-focus-default id="btn-add">Add host</button>' +
        '</div>';
    } else {
      var tiles = hosts.map(function (h, i) {
        var badge = h.pairedAt ? '<span class="tile-badge paired">Paired</span>' : '<span class="tile-badge">Not paired</span>';
        return '' +
          '<div class="tile" data-focus data-host-id="' + h.id + '"' + (i === 0 ? ' data-focus-default' : '') + '>' +
            '<div>' +
              '<div class="tile-title">' + escapeHtml(h.name || 'Steam PC') + '</div>' +
              '<div class="tile-sub">' + escapeHtml(h.address) + '</div>' +
            '</div>' +
            badge +
          '</div>';
      }).join('');
      el.innerHTML = header + '<div class="tile-grid">' + tiles + '</div>';
    }
    root.appendChild(el);

    el.addEventListener('click', function (e) {
      var tile = e.target.closest('[data-host-id]');
      if (tile) {
        var id = tile.getAttribute('data-host-id');
        var host = Storage.state.hosts.find(function (h) { return h.id === id; });
        if (!host) return;
        if (!host.pairedAt) api.go('pairing', { hostId: id });
        else { Storage.setLastHost(id); api.go('library', { hostId: id }); }
        return;
      }
      if (e.target.id === 'btn-add') api.go('add-host');
    });
  },
  teardown: function () {},
  onKey: function (key) {
    if (key === 'green') { this.api.go('add-host'); return true; }
    if (key === 'blue')  { this.api.go('settings'); return true; }
    if (key === 'red') {
      var focused = Focus.current;
      var id = focused && focused.getAttribute('data-host-id');
      if (id) {
        Storage.removeHost(id);
        Router.toast('Removed', 'ok');
        this.api.go('hosts', {}, { replace: true });
        return true;
      }
    }
    return false;
  }
});

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
