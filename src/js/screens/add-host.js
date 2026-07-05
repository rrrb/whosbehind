Router.register('add-host', {
  hints: [
    { key: 'BACK', label: 'Cancel' },
    { key: 'OK',   label: 'Confirm' }
  ],
  render: function (root, api) {
    var self = this;
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '' +
      '<h1>Add a host</h1>' +
      '<h2>Enter the IP address of the PC running Steam.</h2>' +
      '<div class="form">' +
        '<div class="field">' +
          '<label for="f-name">Name</label>' +
          '<input id="f-name" data-focus data-focus-default type="text" placeholder="Living-room PC" />' +
        '</div>' +
        '<div class="field">' +
          '<label for="f-addr">IP address</label>' +
          '<input id="f-addr" data-focus type="text" inputmode="decimal" placeholder="192.168.1.42" />' +
        '</div>' +
        '<div class="actions">' +
          '<button class="btn primary" data-focus id="btn-probe">Test &amp; save</button>' +
          '<button class="btn" data-focus id="btn-cancel">Cancel</button>' +
        '</div>' +
      '</div>';
    root.appendChild(el);

    var nameEl = el.querySelector('#f-name');
    var addrEl = el.querySelector('#f-addr');

    el.addEventListener('click', function (e) {
      if (e.target.id === 'btn-cancel') { api.back(); return; }
      if (e.target.id === 'btn-probe') {
        var name = (nameEl.value || '').trim() || 'Steam PC';
        var addr = (addrEl.value || '').trim();
        if (!/^[0-9.]+$/.test(addr) || addr.split('.').length !== 4) {
          Router.toast('Enter a valid IPv4 address', 'error');
          return;
        }
        Router.toast('Testing ' + addr + '…');
        Discovery.probe(addr).then(function (r) {
          var id = 'host-' + Math.abs(hash(addr + name));
          var host = { id: id, name: name, address: addr, mac: null, pairedAt: null, publicKey: null };
          Storage.upsertHost(host);
          if (r.reachable) Router.toast('Reachable — pair now', 'ok');
          else Router.toast('Host saved. Steam may be offline; pair when ready.', 'error');
          api.go('pairing', { hostId: id }, { replace: true });
        });
      }
    });
  },
  teardown: function () {}
});

function hash(s) {
  var h = 0;
  for (var i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; }
  return h;
}
