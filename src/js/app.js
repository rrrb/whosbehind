// App entrypoint. Boots the router on the splash screen.
document.addEventListener('DOMContentLoaded', function () {
  var root = document.getElementById('screen-root');
  Router.mount(root);
  Router.go('splash', {}, { reset: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      // WebOS suspends the app when the user switches away. Best-effort
      // teardown of any in-flight stream to release the decoder.
      // The stream screen's teardown handles the real cleanup.
    }
  });
});
