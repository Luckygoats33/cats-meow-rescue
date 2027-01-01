/* Zoomies bootstrap. The page stays light until Start loads the 3D game. */
(function () {
  'use strict';

  const overlay = document.getElementById('zm-overlay');
  const fallback = document.getElementById('zm-fallback');
  const canvas = document.getElementById('zoomies-canvas');
  const hud = document.getElementById('zm-hud');
  const touch = document.getElementById('zm-touch');
  const frame = document.getElementById('zm-frame');
  const liveEl = document.getElementById('zm-live');
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  let game = null;
  let loading = null;

  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    window.setTimeout(function () { liveEl.textContent = text; }, 30);
  }

  function webglAvailable() {
    if (new URLSearchParams(window.location.search).get('nowebgl') === '1') return false;
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (err) {
      return false;
    }
  }

  function howToHTML() {
    const touchLine = coarse
      ? '3. Use the left stick to move and the Jump button to hop. Drag to turn. Chase the laser for a zoomies boost.'
      : '3. WASD or arrows move, drag or Q and E turn, Space jumps. Chase the laser for a zoomies boost.';
    return '<div class="zm-card" role="dialog" aria-modal="true" aria-labelledby="zm-howto-title">'
      + '<h2 id="zm-howto-title">How to play</h2>'
      + '<p class="zm-goal">Goal: collect all 3 toys, then go through the door to a forever home.</p>'
      + '<ul class="zm-rules">'
      + '<li>1. Collect the yarn, mouse, and fish treat. The door glows when it unlocks.</li>'
      + '<li>2. The vacuum and sleeping dog send you back to the start. The shiny kitchen floor is slippery and slows you down. Jump onto furniture for a shortcut.</li>'
      + '<li>' + touchLine + '</li>'
      + '</ul>'
      + '<button type="button" class="btn btn--pri" data-act="start">Start</button>'
      + '</div>';
  }

  function showFallback() {
    frame.classList.add('is-fallback');
    fallback.hidden = false;
    fallback.classList.add('is-on');
    canvas.hidden = true;
    hud.hidden = true;
    overlay.hidden = true;
    overlay.innerHTML = '';
    touch.hidden = true;
    touch.classList.remove('is-on');
    announce('This browser cannot show the 3D rooms.');
    window.Zoomies = {
      webgl: false,
      ready: true,
      state: function () { return { mode: 'fallback' }; }
    };
  }

  function trapFocus(e) {
    if (e.key !== 'Tab' || overlay.hidden) return;
    const nodes = overlay.querySelectorAll('button, a, [tabindex]:not([tabindex="-1"])');
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  }

  function loadGame() {
    if (game) return Promise.resolve(game);
    if (loading) return loading;
    loading = import('./zoomies-game.js').then(function (mod) {
      game = mod;
      return game;
    });
    return loading;
  }

  function bindBootstrap() {
    function beginLoad(btn) {
      if (game || loading) return;
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Loading…';
      }
      loadGame().then(function (mod) {
        mod.startFromHowTo();
      }).catch(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Start';
        }
        announce('The 3D game could not load.');
      });
    }
    overlay.addEventListener('click', function (e) {
      const act = e.target.closest('[data-act="start"]');
      if (!act || game) return;
      beginLoad(act);
    });
    canvas.addEventListener('click', function () {
      if (!game && overlay.hidden) beginLoad(null);
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !game && overlay.hidden) beginLoad(null);
    });
    overlay.addEventListener('keydown', trapFocus);
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || overlay.hidden || game) return;
      overlay.hidden = true;
      overlay.innerHTML = '';
      canvas.focus({ preventScroll: true });
      announce('How to play closed. Press Enter or tap the play area to start.');
      e.preventDefault();
    });
  }

  function init() {
    if (coarse) {
      frame.classList.add('is-touch');
      touch.hidden = false;
      touch.classList.add('is-on');
    }
    if (!webglAvailable()) {
      showFallback();
      return;
    }
    overlay.hidden = false;
    overlay.innerHTML = howToHTML();
    const start = overlay.querySelector('[data-act="start"]');
    if (start) start.focus({ preventScroll: true });
    announce('Zoomies. Road to a Forever Home.');
    bindBootstrap();
    window.Zoomies = {
      webgl: true,
      ready: false,
      load: loadGame,
      state: function () {
        return game && game.state ? game.state() : { mode: 'howto', ready: false };
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
