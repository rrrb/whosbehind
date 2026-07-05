// Thin wrapper around the luna:// service bridge that WebOS exposes to apps.
// On non-WebOS environments (running in a desktop browser during dev) the
// bridge is stubbed so the rest of the app can boot.
(function () {
  var isWebOS = typeof window.webOS !== 'undefined' || /Web0S|webOS/i.test(navigator.userAgent);

  function call(uri, params) {
    return new Promise(function (resolve, reject) {
      if (!isWebOS || typeof window.webOS === 'undefined' || !window.webOS.service) {
        reject(new Error('luna bridge not available (running outside WebOS)'));
        return;
      }
      window.webOS.service.request(uri, {
        parameters: params || {},
        onSuccess: resolve,
        onFailure: reject
      });
    });
  }

  function getDeviceInfo() {
    return call('luna://com.webos.service.tv.systemproperty', {
      keys: ['modelName', 'firmwareVersion', 'UHD', 'sdkVersion']
    }).catch(function () { return {}; });
  }

  function getNetworkStatus() {
    return call('luna://com.webos.service.connectionmanager/getStatus', {})
      .catch(function () { return { isInternetConnectionAvailable: navigator.onLine }; });
  }

  function keepAwake(enabled) {
    // Prevents WebOS from dimming/sleeping during a stream.
    return call('luna://com.webos.service.tvpower/power/turnOnScreen', {})
      .catch(function () { /* best-effort */ });
  }

  function exit() {
    if (isWebOS && typeof window.webOS !== 'undefined' && window.webOS.platformBack) {
      window.webOS.platformBack();
    } else {
      window.close();
    }
  }

  window.Bridge = {
    isWebOS: isWebOS,
    call: call,
    getDeviceInfo: getDeviceInfo,
    getNetworkStatus: getNetworkStatus,
    keepAwake: keepAwake,
    exit: exit
  };
})();
