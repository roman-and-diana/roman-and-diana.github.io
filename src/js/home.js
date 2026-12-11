/*
  Homepage behaviour (design B): video cards, category tabs, «Показати всі», reviews slider, logo line, contact-click
  analytics.
  Classic script (no modules, no fetch), so it also works when index.html is opened from disk.
  Without JS every poster is visible and each card links to its mp4.

  Video card states (figure[data-state]):
    idle     poster + «▶ 0:21»; the whole card is a tap target
    preview  big card only: silent loop while it is on screen (or on hover), «без звуку» + 44 px sound button.
             Never with prefers-reduced-motion or Save-Data.
    playing  sound on after a tap; seek bar, pause, time and sound sit under the 9:16 frame
    paused   same controls, frame stays on the paused picture (the buffer is kept, no reload)
  One video plays at a time; a playing video pauses when it leaves the screen.
*/
(function () {
  'use strict';

  var track = function (action, label) {
    if (typeof window.gtag === 'function') window.gtag('event', action, { event_category: 'engagement', event_label: label });
  };

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-cta]');
    if (a) track('contact_click', a.getAttribute('data-cta'));
  });
  // iOS Safari applies :active only when a touch listener exists; the logo line pauses on :active (a finger holds it)
  document.addEventListener('touchstart', function () {}, { passive: true });
  // Logos in the running line are clipped sideways, and lazy loading would fetch each one only as it slides in:
  // load all eight once the line comes near the screen.
  var marq = document.querySelector('.marq');
  if (marq && 'IntersectionObserver' in window) {
    var lio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      [].forEach.call(marq.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
      lio.disconnect();
    }, { rootMargin: '600px 0px' });
    lio.observe(marq);
  }

  var svg = function (body, box, stroke) {
    return '<svg viewBox="0 0 ' + box + ' ' + box + '"' + (stroke ? ' fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' : '') + ' aria-hidden="true">' + body + '</svg>';
  };
  var ICON = {
    play: svg('<path d="M3.5 1.6v10.8L12 7z" fill="currentColor"/>', 14),
    pause: svg('<path d="M3.5 2h2.4v10H3.5zM8.1 2h2.4v10H8.1z" fill="currentColor"/>', 14),
    on: svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>', 24, true),
    off: svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>', 24, true)
  };
  var time = function (s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  };
  var el = function (tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  };

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hover = window.matchMedia('(hover: hover) and (pointer: fine)');
  var saveData = !!(navigator.connection && navigator.connection.saveData);

  var cards = [].map.call(document.querySelectorAll('.vcard'), function (fig) {
    var link = fig.querySelector('.vplay');
    var label = link.getAttribute('aria-label').replace(/^[^:]+:\s*/, '');
    var c = { fig: fig, frame: fig.querySelector('.vid'), link: link, label: label, dur: link.getAttribute('data-dur'),
              src: link.getAttribute('href'), preview: fig.hasAttribute('data-preview'),
              // A short muted clip (~330 KB) for the silent loop, so a phone doesn't stream the full mp4 just by scrolling past
              previewSrc: fig.getAttribute('data-preview') || '', video: null };
    fig.setAttribute('data-state', 'idle');
    return c;
  });

  function setState(c, state) {
    c.fig.setAttribute('data-state', state);
    c.link.setAttribute('aria-label', (state === 'playing' ? 'Пауза: ' : state === 'paused' ? 'Продовжити: ' : 'Дивитись зі звуком: ') + c.label);
    if (c.btnPlay) {
      c.btnPlay.innerHTML = state === 'playing' ? ICON.pause : ICON.play;
      c.btnPlay.setAttribute('aria-label', state === 'playing' ? 'Пауза' : 'Продовжити');
    }
    syncSound(c);
  }

  function syncSound(c) {
    if (!c.btnSnd) return;
    var on = !c.video.muted;
    c.btnSnd.innerHTML = on ? ICON.on : ICON.off;
    c.btnSnd.setAttribute('aria-pressed', String(on));
    c.btnSnd.setAttribute('aria-label', on ? 'Вимкнути звук' : 'Увімкнути звук');
  }

  // The <video> and its controls are built on first use only: until then the card is a poster and a link.
  function ensureVideo(c) {
    if (c.video) return c.video;
    var img = c.frame.querySelector('img');
    var v = document.createElement('video');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.preload = 'none';
    v.poster = img.currentSrc || img.src;
    v.src = c.previewSrc || c.src;
    c.frame.insertBefore(v, c.link);
    c.video = v;

    if (c.preview) {
      c.frame.appendChild(el('span', 'vdur vdur--snd', ICON.off + 'без звуку')).setAttribute('aria-hidden', 'true');
      var quick = c.frame.appendChild(el('button', 'vsnd', ICON.off));
      quick.type = 'button';
      quick.setAttribute('aria-label', 'Увімкнути звук: ' + c.label);
      quick.addEventListener('click', function () { playSound(c); });
    }

    var bar = el('div', 'vctl');
    var seek = el('input', 'vseek');
    seek.type = 'range'; seek.min = '0'; seek.max = '1000'; seek.step = '1'; seek.value = '0';
    seek.setAttribute('aria-label', 'Перемотати відео');
    c.btnPlay = el('button', 'vbtn');
    c.btnSnd = el('button', 'vbtn vbtn--snd');
    c.btnPlay.type = c.btnSnd.type = 'button';
    var clock = el('span', 'vtime', '<span>0:00</span><span class="vtot"> / ' + c.dur + '</span>');
    bar.appendChild(seek); bar.appendChild(c.btnPlay); bar.appendChild(clock); bar.appendChild(c.btnSnd);
    // Inside the caption box (reserved height), so the controls never push the grid down
    c.fig.querySelector('figcaption').appendChild(bar);

    var show = function () {
      var p = v.duration ? v.currentTime / v.duration : 0;
      if (!c.dragging) seek.value = String(Math.round(p * 1000));
      seek.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      clock.firstChild.textContent = time(v.currentTime);
    };
    v.addEventListener('timeupdate', show);
    v.addEventListener('ended', function () { v.currentTime = 0; show(); setState(c, 'idle'); });
    seek.addEventListener('input', function () {
      c.dragging = true;
      if (v.duration) v.currentTime = (seek.value / 1000) * v.duration;
      seek.style.setProperty('--p', seek.value / 10 + '%');
    });
    seek.addEventListener('change', function () { c.dragging = false; });
    c.btnPlay.addEventListener('click', function () { toggle(c); });
    c.btnSnd.addEventListener('click', function () { v.muted = !v.muted; syncSound(c); });
    return v;
  }

  function stopOthers(keep) {
    cards.forEach(function (c) { if (c !== keep && c.video && c.fig.getAttribute('data-state') !== 'idle') toIdle(c); });
  }

  function toIdle(c) {
    if (c.video) c.video.pause();
    setState(c, 'idle');
  }

  function playSound(c) {
    stopOthers(c);
    var v = ensureVideo(c);
    // Coming from the light preview clip: switch to the full video with sound, from the start
    if (c.previewSrc && v.getAttribute('src') !== c.src) v.src = c.src;
    v.muted = false;
    v.loop = false;
    v.preload = 'auto';
    setState(c, 'playing');
    var p = v.play();
    if (p && p.catch) p.catch(function () { setState(c, 'paused'); });
    track('video_play', c.src.split('/').slice(-2, -1)[0]);
  }

  function toggle(c) {
    var state = c.fig.getAttribute('data-state');
    if (state === 'playing') { c.video.pause(); setState(c, 'paused'); }
    else if (state === 'paused') { stopOthers(c); setState(c, 'playing'); c.video.play().catch(function () { setState(c, 'paused'); }); }
    else playSound(c);
  }

  function startPreview(c) {
    if (!c.preview || calm.matches || saveData || c.fig.hidden || c.fig.getAttribute('data-state') !== 'idle') return;
    var busy = cards.some(function (o) { return o.fig.getAttribute('data-state') === 'playing'; });
    if (busy) return;
    var v = ensureVideo(c);
    if (c.previewSrc && v.getAttribute('src') !== c.previewSrc) v.src = c.previewSrc;
    v.muted = true;
    v.loop = true;
    v.preload = 'auto';
    setState(c, 'preview');
    var p = v.play();
    if (p && p.catch) p.catch(function () { if (c.fig.getAttribute('data-state') === 'preview') setState(c, 'idle'); });
  }

  function stopPreview(c) {
    if (c.fig.getAttribute('data-state') === 'preview') toIdle(c);
  }

  cards.forEach(function (c) {
    c.link.addEventListener('click', function (e) { e.preventDefault(); toggle(c); });
    if (c.preview) c.fig.addEventListener('mouseenter', function () { if (hover.matches) startPreview(c); });
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var c = cards.filter(function (x) { return x.frame === en.target; })[0];
        var state = c.fig.getAttribute('data-state');
        if (c.preview) {
          if (en.intersectionRatio >= 0.5) startPreview(c);
          else stopPreview(c);
        }
        if (state === 'playing' && !en.isIntersecting) { c.video.pause(); setState(c, 'paused'); }
      });
    }, { threshold: [0, 0.5] });
    cards.forEach(function (c) { io.observe(c.frame); });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) cards.forEach(stopPreview);
  });

  // Reviews slider, one review per view, no autoplay. Swipe and trackpad scrolling are native (scroll-snap); the
  // buttons, dots and arrow keys scroll the track to a slide; the counter and dots follow the scroll position.
  var rsl = document.querySelector('.rsl');
  if (rsl) {
    var rtrack = rsl.querySelector('.rtrack');
    var slides = rtrack.children;
    var dots = rsl.querySelectorAll('.rdots button');
    var count = rsl.querySelector('.rcount span');
    var cur = 0, target = null, ticking = false;
    var pos = function (i) { return slides[i].offsetLeft - slides[0].offsetLeft; };
    var at = function () {
      var step = slides.length > 1 ? pos(1) : 1;
      return Math.max(0, Math.min(slides.length - 1, Math.round(rtrack.scrollLeft / step)));
    };
    var go = function (i) {
      target = (i + slides.length) % slides.length;
      rtrack.scrollTo({ left: pos(target), behavior: calm.matches ? 'auto' : 'smooth' });
    };
    rtrack.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var i = at();
        if (target === i && Math.abs(rtrack.scrollLeft - pos(i)) < 2) target = null;
        if (i === cur) return;
        cur = i;
        count.textContent = String(i + 1);
        [].forEach.call(dots, function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      });
    }, { passive: true });
    // A finger or the wheel takes over from a button-started scroll
    ['pointerdown', 'wheel'].forEach(function (t) { rtrack.addEventListener(t, function () { target = null; }, { passive: true }); });
    rsl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-go')) go(Number(b.getAttribute('data-go')));
      else go((target === null ? cur : target) + Number(b.getAttribute('data-step')));
    });
    rsl.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      go((target === null ? cur : target) + (e.key === 'ArrowRight' ? 1 : -1));
    });
    rsl.setAttribute('data-on', '');
  }

  // Category tabs and «Показати всі»: the first `limit` cards show under «Всі» until the visitor asks for more.
  var spread = document.getElementById('videos');
  var tabs = document.querySelector('.tabs');
  var more = document.querySelector('[data-more]');
  if (!spread || !tabs || !more) return;
  var limit = Number(spread.getAttribute('data-limit')) || cards.length;
  var cat = 'all';
  var expanded = false;

  function apply() {
    cards.forEach(function (c, i) {
      var show = cat === 'all' ? expanded || i < limit : c.fig.getAttribute('data-cat') === cat;
      if (!show && c.fig.getAttribute('data-state') !== 'idle') toIdle(c);
      c.fig.hidden = !show;
    });
    more.hidden = cat !== 'all' || expanded;
  }

  tabs.hidden = false;
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    cat = b.getAttribute('data-cat');
    [].forEach.call(tabs.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    apply();
  });
  more.addEventListener('click', function () {
    expanded = true;
    apply();
    if (cards[limit]) cards[limit].link.focus();
  });
  apply();
})();
