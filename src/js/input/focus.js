// Spatial focus manager for a 10-foot UI. Each screen registers a set of
// focusable elements and a starting focus; arrow keys move between them
// by geometry, enter clicks, back is handled by the router.
(function () {
  var current = null;
  var elements = [];
  var scope = null;

  function reset(scopeEl) {
    scope = scopeEl || document.getElementById('screen-root');
    elements = Array.prototype.slice.call(scope.querySelectorAll('[data-focus]'));
    current = null;
  }

  function focus(el) {
    if (!el) return;
    if (current && current !== el) current.classList.remove('focused');
    current = el;
    el.classList.add('focused');
    if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function focusFirst() {
    if (!elements.length) return;
    // Prefer element flagged data-focus-default, else first in DOM order.
    var pref = elements.find(function (e) { return e.hasAttribute('data-focus-default'); });
    focus(pref || elements[0]);
  }

  function focusById(id) {
    var el = elements.find(function (e) { return e.id === id; });
    if (el) focus(el);
  }

  function rect(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r };
  }

  function move(direction) {
    if (!current) { focusFirst(); return; }
    var from = rect(current);
    var candidates = elements.filter(function (el) { return el !== current; });
    var best = null;
    var bestScore = Infinity;
    candidates.forEach(function (el) {
      var to = rect(el);
      var dx = to.x - from.x, dy = to.y - from.y;
      var primary, secondary;
      if (direction === 'left')  { primary = -dx; secondary = Math.abs(dy); }
      if (direction === 'right') { primary =  dx; secondary = Math.abs(dy); }
      if (direction === 'up')    { primary = -dy; secondary = Math.abs(dx); }
      if (direction === 'down')  { primary =  dy; secondary = Math.abs(dx); }
      if (primary <= 0) return;
      var score = primary + secondary * 2;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best) focus(best);
  }

  function activate() {
    if (!current) return;
    current.click();
  }

  window.Focus = {
    reset: reset,
    focusFirst: focusFirst,
    focusById: focusById,
    move: move,
    activate: activate,
    get current() { return current; }
  };
})();
