// WebOS Magic Remote / TV remote key mapping.
// The WebOS platform delivers most remote keys as standard KeyboardEvents,
// with a few color-button codes specific to LG TVs.
(function () {
  var CODES = {
    // Standard nav
    37: 'left', 38: 'up', 39: 'right', 40: 'down',
    13: 'enter',
    // Back
    461: 'back',    // WebOS back button
    8:   'back',    // desktop dev
    27:  'back',
    // Color buttons (LG remote)
    403: 'red', 404: 'green', 405: 'yellow', 406: 'blue',
    // Playback
    415: 'play',  19: 'pause',  413: 'stop',
    412: 'rewind', 417: 'fastforward',
    // Channel/volume (rarely used in-app but captured to prevent bubbling)
    427: 'chup', 428: 'chdown',
    // Numeric
    48: '0', 49: '1', 50: '2', 51: '3', 52: '4',
    53: '5', 54: '6', 55: '7', 56: '8', 57: '9'
  };

  var listeners = [];

  function normalize(e) {
    var name = CODES[e.keyCode] || CODES[e.which];
    if (!name && e.key && /^[0-9]$/.test(e.key)) name = e.key;
    return name || null;
  }

  function onKey(e) {
    var name = normalize(e);
    if (!name) return;
    var handled = false;
    for (var i = listeners.length - 1; i >= 0; i--) {
      try {
        if (listeners[i](name, e) === true) { handled = true; break; }
      } catch (err) { console.error('remote listener threw', err); }
    }
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }

  function push(listener) {
    listeners.push(listener);
    return function pop() {
      var i = listeners.indexOf(listener);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  document.addEventListener('keydown', onKey, true);

  window.Remote = {
    push: push,
    normalize: normalize
  };
})();
