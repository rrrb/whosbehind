Router.register('splash', {
  hints: [],
  render: function (root, api) {
    var el = document.createElement('div');
    el.className = 'screen splash';
    el.innerHTML =
      '<div class="mark"></div>' +
      '<h1>Steam Stream</h1>' +
      '<div class="subtitle">for WebOS</div>';
    root.appendChild(el);
    var next = Storage.state.hosts.length ? 'hosts' : 'add-host';
    this._t = setTimeout(function () { api.go(next, {}, { reset: true, replace: true }); }, 1200);
  },
  teardown: function () { if (this._t) clearTimeout(this._t); },
  onKey: function (key) { if (key === 'enter') { clearTimeout(this._t); return false; } }
});
