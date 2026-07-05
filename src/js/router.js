// Screen router. Each screen is a { render(container, params), teardown() }
// object registered by name. Router owns:
//   * the current screen's teardown lifecycle
//   * remote-key routing (arrows -> Focus.move, enter -> Focus.activate,
//     back -> screen's onBack or router pop)
//   * a small nav stack for back-button behavior
(function () {
  var screens = {};
  var stack = [];
  var current = null;
  var popRemote = null;
  var container = null;

  function register(name, screen) {
    screens[name] = screen;
  }

  function mount(rootEl) {
    container = rootEl;
    popRemote = Remote.push(onRemote);
  }

  function go(name, params, opts) {
    var screen = screens[name];
    if (!screen) throw new Error('unknown screen: ' + name);
    if (current) {
      try { current.teardown && current.teardown(); } catch (e) { console.error(e); }
    }
    if (opts && opts.reset) stack = [];
    if (!(opts && opts.replace)) stack.push({ name: name, params: params });
    else if (stack.length) stack[stack.length - 1] = { name: name, params: params };
    container.innerHTML = '';
    current = screen;
    var api = { go: go, back: back, toast: toast, params: params || {} };
    screen.render(container, api);
    Focus.reset(container);
    Focus.focusFirst();
    setHints(screen.hints || defaultHints());
  }

  function back() {
    if (current && typeof current.onBack === 'function') {
      var handled = current.onBack();
      if (handled === true) return;
    }
    stack.pop(); // current
    var prev = stack.pop();
    if (prev) go(prev.name, prev.params);
    else Bridge.exit();
  }

  function onRemote(key, event) {
    switch (key) {
      case 'left':  Focus.move('left');  return true;
      case 'right': Focus.move('right'); return true;
      case 'up':    Focus.move('up');    return true;
      case 'down':  Focus.move('down');  return true;
      case 'enter': Focus.activate();    return true;
      case 'back':  back();              return true;
    }
    if (current && typeof current.onKey === 'function') {
      return current.onKey(key, event) === true;
    }
    return false;
  }

  function toast(message, kind, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.className = 'toast show ' + (kind || '');
    el.textContent = message;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.className = 'toast'; }, ms || 2500);
  }

  function defaultHints() {
    return [
      { key: 'BACK', label: 'Back' },
      { key: 'OK',   label: 'Select' }
    ];
  }

  function setHints(hints) {
    var bar = document.getElementById('hint-bar');
    if (!bar) return;
    bar.innerHTML = '';
    hints.forEach(function (h) {
      var wrap = document.createElement('div');
      wrap.className = 'hint';
      var k = document.createElement('span');
      k.className = 'key' + (h.color ? ' ' + h.color : '');
      k.textContent = h.key;
      var label = document.createElement('span');
      label.textContent = h.label;
      wrap.appendChild(k);
      wrap.appendChild(label);
      bar.appendChild(wrap);
    });
  }

  window.Router = {
    register: register,
    mount: mount,
    go: go,
    back: back,
    toast: toast,
    setHints: setHints
  };
})();
