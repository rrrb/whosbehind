// Polls the Gamepad API and emits normalized events for use in-stream.
// Maps to Xbox-style controller layout that Steam Input expects.
(function () {
  var BTN_NAMES = [
    'a','b','x','y',
    'lb','rb','lt','rt',
    'back','start',
    'ls','rs',
    'dpad_up','dpad_down','dpad_left','dpad_right',
    'guide'
  ];

  var subscribers = [];
  var running = false;
  var lastState = {};

  function snapshot() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var out = [];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (!p) continue;
      var s = {
        index: p.index,
        id: p.id,
        buttons: {},
        axes: {
          lx: p.axes[0] || 0, ly: p.axes[1] || 0,
          rx: p.axes[2] || 0, ry: p.axes[3] || 0
        }
      };
      for (var b = 0; b < p.buttons.length; b++) {
        var name = BTN_NAMES[b] || ('btn' + b);
        s.buttons[name] = { pressed: !!p.buttons[b].pressed, value: p.buttons[b].value };
      }
      out.push(s);
    }
    return out;
  }

  function tick() {
    if (!running) return;
    var state = snapshot();
    for (var i = 0; i < subscribers.length; i++) {
      try { subscribers[i](state, lastState[i] || []); }
      catch (e) { console.error('gamepad subscriber threw', e); }
    }
    lastState = state;
    requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
  }

  function subscribe(fn) {
    subscribers.push(fn);
    return function () {
      var i = subscribers.indexOf(fn);
      if (i >= 0) subscribers.splice(i, 1);
    };
  }

  window.addEventListener('gamepadconnected', function (e) {
    console.info('gamepad connected:', e.gamepad.id);
  });
  window.addEventListener('gamepaddisconnected', function (e) {
    console.info('gamepad disconnected:', e.gamepad.id);
  });

  window.Gamepad = {
    start: start,
    stop: stop,
    subscribe: subscribe,
    snapshot: snapshot,
    BTN_NAMES: BTN_NAMES
  };
})();
