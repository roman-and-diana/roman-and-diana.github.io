/*
  Reveal on scroll for design-B pages (home, hub, guides); classic script, defer. Hides (class rv) only what starts
  below the first screen and fades it up as it comes near. Off with reduced motion, Save-Data or no
  IntersectionObserver; without JS all is visible. CSS: site.css «motion».
*/
(function () {
  'use strict';
  var c = navigator.connection;
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches || (c && c.saveData)) return;
  var io = new IntersectionObserver(function (es) {
    var n = 0;
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      // Things that arrive together follow each other by 40 ms, at most 120 ms
      e.target.style.setProperty('--rd', Math.min(n++, 3) * 40 + 'ms');
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  var vh = window.innerHeight;
  document.documentElement.classList.add('js');
  [].forEach.call(document.querySelectorAll('.shead, .faq > h2, .gbody h2, .related h2, .vcard, .rsl, .rows > li, .step,' +
    ' .times > div, .menu > div, .guar > div, details, .pbox, .fixes > div, .plan, .sig, .finale .wrap > *'), function (el) {
    var r = el.getBoundingClientRect();
    if (!r.height || r.top < vh) return;
    el.classList.add('rv');
    io.observe(el);
  });
})();
