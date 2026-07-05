// Pairing flow. Steam's real pairing is: TV picks a random 4-digit PIN,
// shows it, and the user enters it into the Steam client on the PC. The
// client answers with a signed session key. Because we don't have the
// transport yet, we generate + show the PIN and let the user complete the
// pairing manually; the TV records the host as "paired" once the PIN is
// dismissed. Once the native companion lands this screen becomes the UI
// for the real handshake.
Router.register('pairing', {
  hints: [
    { key: 'BACK', label: 'Cancel' },
    { key: 'OK',   label: 'I entered the PIN' }
  ],
  render: function (root, api) {
    var self = this;
    var host = Storage.state.hosts.find(function (h) { return h.id === api.params.hostId; });
    if (!host) { api.back(); return; }
    var pin = ('' + Math.floor(1000 + Math.random() * 9000));
    self._pin = pin;
    self._host = host;

    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '' +
      '<h1>Pair with ' + escapeHtml(host.name) + '</h1>' +
      '<h2>On your PC open <b>Steam &rsaquo; Settings &rsaquo; Remote Play</b> and pair a new device. Enter this PIN:</h2>' +
      '<div class="pin-box">' +
        pin.split('').map(function (d) { return '<div class="pin-digit filled">' + d + '</div>'; }).join('') +
      '</div>' +
      '<div class="form">' +
        '<div class="actions">' +
          '<button class="btn primary" data-focus data-focus-default id="btn-done">I entered the PIN</button>' +
          '<button class="btn" data-focus id="btn-cancel">Cancel</button>' +
        '</div>' +
      '</div>' +
      '<p style="margin-top:32px; font-size:20px;">This build ships without the Steam transport, so pairing here is <b>informational</b>. See the README for the native-service plan.</p>';
    root.appendChild(el);

    el.addEventListener('click', function (e) {
      if (e.target.id === 'btn-cancel') { api.back(); return; }
      if (e.target.id === 'btn-done') {
        Storage.upsertHost(Object.assign({}, host, { pairedAt: new Date().toISOString() }));
        Router.toast('Marked as paired', 'ok');
        Storage.setLastHost(host.id);
        api.go('library', { hostId: host.id }, { replace: true });
      }
    });
  },
  teardown: function () {}
});
