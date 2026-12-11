(function () {
  var css = [
    '[data-testid="meta-ai-button"]',
    '[data-testid="desktopDownloadBanner"]',
    '[data-testid="call-audio"]',
    '[data-testid="call-video"]',
    '[data-testid="video-call"]',
    '#main [aria-label~="call" i]',
    '#main [aria-label^="Voice call" i]',
    '#main [aria-label^="Video call" i]',
    '[aria-label="Meta AI"]'
  ].join(',') + '{display:none !important;visibility:hidden !important;pointer-events:none !important;}';
  var style = document.createElement('style');
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);

  var RES = [/(get|download) whatsapp for (mac|windows)/i];
  var TAGS = 'div,h1,h2,h3,h4,a,button,span,header,section,p';

  function matches(s) {
    for (var j = 0; j < RES.length; j++) if (RES[j].test(s)) return true;
    return false;
  }

  var hidden = [];

  // WhatsApp reuses the empty-state wrapper for the open chat, so a promo
  // wrapper we hid must be shown again as soon as it holds real app UI.
  function restoreIfInUse() {
    for (var i = hidden.length - 1; i >= 0; i--) {
      var h = hidden[i];
      if (!h.isConnected) { hidden.splice(i, 1); continue; }
      if (h.querySelector('#pane-side, #main')) {
        h.style.display = '';
        hidden.splice(i, 1);
      }
    }
  }

  function hideTextPromo() {
    var els = document.querySelectorAll(TAGS);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.style && el.style.display === 'none') continue;
      if (el.children.length > 12) continue;
      var t = el.textContent || '';
      if (t.length >= 200 || !matches(t)) continue;
      // widen to the promo's own wrapper, but never past it into real app UI
      var parent = el.parentElement;
      while (parent && parent !== document.body && parent.id !== 'app' &&
             !parent.querySelector('#pane-side, #main') &&
             matches(parent.textContent || '') &&
             (parent.textContent || '').length <= (el.textContent || '').length + 40) {
        el = parent;
        parent = el.parentElement;
      }
      if (el.id === 'app' || el.querySelector('#pane-side, #main')) continue;
      el.style.display = 'none';
      hidden.push(el);
    }
  }
  hideTextPromo();
  setTimeout(hideTextPromo, 5000);
  setTimeout(hideTextPromo, 15000);

  var lastPromo = 0;
  var MENU_ITEMS = ['Send call link', 'New group call'];

  function hideCallMenuItems() {
    var menus = document.querySelectorAll('[role="menu"]');
    for (var m = 0; m < menus.length; m++) {
      var items = menus[m].querySelectorAll('[role="menuitem"], li');
      for (var i = 0; i < items.length; i++) {
        var li = items[i];
        if (li.style && li.style.display === 'none') continue;
        var t = (li.textContent || '').replace(/\s+/g, ' ').trim();
        var a = (li.getAttribute && li.getAttribute('aria-label') || '').trim();
        for (var j = 0; j < MENU_ITEMS.length; j++) {
          if (t === MENU_ITEMS[j] || t.indexOf(MENU_ITEMS[j]) !== -1 || a === MENU_ITEMS[j]) {
            li.style.display = 'none';
            break;
          }
        }
      }
    }
  }

  function watchCallMenu() {
    hideCallMenuItems();
    var target = document.body;
    if (!target) return;
    var pending = false;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        restoreIfInUse();
        hideCallMenuItems();
        var now = Date.now();
        if (now - lastPromo > 2000) { lastPromo = now; hideTextPromo(); }
      }, 150);
    });
    mo.observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ['role'] });
  }
  if (document.body) watchCallMenu();
  else document.addEventListener('DOMContentLoaded', watchCallMenu);

  function norm(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function isReadMoreEl(el) {
    var n = norm(el && el.textContent);
    if (!n || n.length > 12) return false;
    return /^read\s?more$/i.test(n) || /^see\s?more$/i.test(n);
  }
  function msgContainer(node) {
    var el = node;
    for (var g = 0; el && g < 20; g++, el = el.parentElement) {
      if (el.getAttribute && el.getAttribute('data-testid') === 'msg-container') return el;
      var c = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className) || '';
      if (/message-in|message-out/.test(String(c))) return el;
    }
    return node.closest ? node.closest('[data-testid="msg-container"]') : null;
  }
  function expandReadMore(container) {
    if (!container) return;
    var els = container.querySelectorAll('div,span,p,section');
    for (var i = 0; i < els.length; i++) {
      var st; try { st = getComputedStyle(els[i]); } catch (e) { continue; }
      if (st.display === '-webkit-box') { els[i].style.display = 'block'; }
      if (st.webkitLineClamp && st.webkitLineClamp !== 'none') { els[i].style.webkitLineClamp = 'unset'; }
      if (st.overflow === 'hidden' || st.overflow === 'clip') { els[i].style.overflow = 'visible'; }
      if (st.maxHeight && st.maxHeight !== 'none') { els[i].style.maxHeight = 'none'; }
    }
    var labels = container.querySelectorAll('div,span');
    for (var j = 0; j < labels.length; j++) {
      var t = norm(labels[j].textContent);
      if (t.length <= 12 && (/^read\s?more$/i.test(t) || /^see\s?more$/i.test(t))) {
        labels[j].style.display = 'none';
      }
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    for (var k = 0, p = t; k < 5 && p; k++, p = p.parentElement) {
      if (isReadMoreEl(p)) { expandReadMore(msgContainer(p)); break; }
    }
  }, true);
})();