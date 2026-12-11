(function () {
  function beat() {
    window.__pw && window.__pw.emit('heartbeat', { at: Date.now() });
  }
  // Tell the app when the page is hidden: WebKit throttles hidden pages, so a
  // quiet heartbeat then is expected and must not trigger a watchdog reload.
  function vis() {
    window.__pw && window.__pw.emit('visibility', !document.hidden);
  }
  beat();
  vis();
  setInterval(beat, 15000);
  document.addEventListener('visibilitychange', function () { vis(); if (!document.hidden) beat(); });
})();
