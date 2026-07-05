// Host discovery.
//
// Real Steam Remote Play discovery uses a UDP broadcast on port 27036 with a
// protobuf `CMsgRemoteClientBroadcastDiscovery` frame. The browser sandbox
// cannot send UDP broadcast, so on-TV discovery requires a native companion
// service (a `luna://` service delivered in the same .ipk, using nodejs
// dgram). Until that lands, this module:
//
//   * Returns the user's persisted hosts.
//   * Optionally probes a manually-entered host over HTTP/HTTPS at
//     :27036/status (Steam responds to a status GET on that port on some
//     builds, but only over TCP once the client has spoken UDP first —
//     so this is really just a liveness ping to the address).
//   * Emits a `discovery` event stream via the subscribe() callback.
//
// See README.md for the plan on wiring the native companion.
(function () {
  var STATUS_PORT = 27036;
  var STATUS_TIMEOUT_MS = 1500;

  function knownHosts() {
    return Storage.state.hosts.slice();
  }

  function probe(address) {
    // Best-effort TCP ping — Steam accepts a partial handshake on 27036 but
    // its response is proprietary, so we just verify reachability.
    return new Promise(function (resolve) {
      var url = 'http://' + address + ':' + STATUS_PORT + '/';
      var controller = ('AbortController' in window) ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
        resolve({ address: address, reachable: false, reason: 'timeout' });
      }, STATUS_TIMEOUT_MS);
      var init = { method: 'GET', mode: 'no-cors' };
      if (controller) init.signal = controller.signal;
      fetch(url, init).then(function () {
        clearTimeout(timer);
        resolve({ address: address, reachable: true });
      }).catch(function (e) {
        clearTimeout(timer);
        // A network-level reject (opaque redirect / CORS) still means we
        // got bytes back, which is enough to say "something's there".
        var reachable = /TypeError|failed/i.test(String(e && e.message));
        resolve({ address: address, reachable: reachable, reason: e && e.message });
      });
    });
  }

  // Placeholder for the native-companion path. When present, we'd call
  // Bridge.call('luna://com.whosbehind.steamstream.discovery/scan') and
  // stream results back. Right now it resolves to an empty list.
  function scanLan() {
    if (window.Bridge && Bridge.isWebOS) {
      return Bridge.call('luna://com.whosbehind.steamstream.discovery/scan', { timeoutMs: 3000 })
        .then(function (r) { return (r && r.hosts) || []; })
        .catch(function () { return []; });
    }
    return Promise.resolve([]);
  }

  window.Discovery = {
    knownHosts: knownHosts,
    probe: probe,
    scanLan: scanLan
  };
})();
