// Persisted state: paired hosts, last-used host, settings.
(function () {
  var KEY = 'whosbehind.state.v1';

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      var parsed = JSON.parse(raw);
      return Object.assign(defaults(), parsed);
    } catch (e) {
      return defaults();
    }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { /* quota — ignore */ }
  }

  function defaults() {
    return {
      hosts: [],           // { id, name, address, mac, pairedAt, publicKey }
      lastHostId: null,
      settings: {
        bitrateKbps: 15000,
        resolution: '1080p',
        framerate: 60,
        codec: 'h264',
        audioChannels: 'stereo',
        remoteMapping: 'default'
      }
    };
  }

  var state = load();

  function upsertHost(host) {
    var i = state.hosts.findIndex(function (h) { return h.id === host.id; });
    if (i >= 0) state.hosts[i] = Object.assign({}, state.hosts[i], host);
    else state.hosts.push(host);
    save(state);
    return host;
  }

  function removeHost(id) {
    state.hosts = state.hosts.filter(function (h) { return h.id !== id; });
    if (state.lastHostId === id) state.lastHostId = null;
    save(state);
  }

  function setLastHost(id) {
    state.lastHostId = id;
    save(state);
  }

  function updateSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch);
    save(state);
  }

  window.Storage = {
    get state() { return state; },
    upsertHost: upsertHost,
    removeHost: removeHost,
    setLastHost: setLastHost,
    updateSettings: updateSettings
  };
})();
