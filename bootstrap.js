// Keep startup failures visible even if the game's module cannot load or parse.
(function () {
  var panel = document.getElementById('boot-panel');
  var title = document.getElementById('boot-title');
  var detail = document.getElementById('boot-detail');
  var diagnostics = document.getElementById('boot-diagnostics');
  var settled = false;
  function failure(error) {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    panel.hidden = false;
    title.textContent = 'The game could not finish loading';
    detail.textContent = 'Tap Reload game to try again. If this returns, send the error details below so we can fix the cause.';
    diagnostics.hidden = false;
    diagnostics.textContent = 'Build 0.17.1\n' + (error && (error.stack || error.message) || String(error)) + '\n' + navigator.userAgent;
  }
  var timer = setTimeout(function () {
    if (settled) return;
    title.textContent = 'The game is taking longer to load';
    detail.textContent = 'Check your connection, or tap Reload game. This screen will close when loading finishes.';
  }, 15000);
  document.getElementById('boot-reload').onclick = function (event) {
    event.preventDefault();
    var url = new URL(location.href);
    url.searchParams.set('v', '0.17.1');
    url.searchParams.set('retry', String(Date.now()));
    location.replace(url.href);
  };
  import('./app.js?v=0.17.1').then(function () {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    document.documentElement.classList.remove('booting');
    panel.hidden = true;
  }).catch(failure);
})();
