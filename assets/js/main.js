(function () {
  'use strict';

  // ---------- header ----------
  var head = document.getElementById('head');
  var onScroll = function () { head.classList.toggle('scrolled', window.scrollY > 24); };
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // ---------- reveal on scroll ----------
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  // ---------- hero reel ----------
  var reel = document.getElementById('reel');
  if (reel) {
    reel.muted = true;
    var tryPlay = function () { var p = reel.play(); if (p && p.catch) p.catch(function () {}); };
    tryPlay();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) reel.pause(); else if (!lb.classList.contains('open')) tryPlay();
    });
    if ('IntersectionObserver' in window) {
      var hio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (!lb.classList.contains('open')) tryPlay(); } else reel.pause();
        });
      }, { threshold: 0.05 });
      hio.observe(document.getElementById('hero'));
    }
  }

  // ---------- lightbox ----------
  var lb = document.getElementById('lb');
  var lbVideo = document.getElementById('lb-video');
  var lbTitle = document.getElementById('lb-title');
  var lbPrev = document.getElementById('lb-prev');
  var lbNext = document.getElementById('lb-next');
  var lbClose = document.getElementById('lb-close');
  var allTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-play]'));
  var players = [];
  var order = {};
  allTriggers.forEach(function (el) {
    var src = el.getAttribute('data-play');
    if (!(src in order)) { order[src] = players.length; players.push(el); }
  });
  var current = -1;

  function render(i) {
    var el = players[i];
    if (!el) return;
    current = i;
    var src = el.getAttribute('data-play');
    var title = el.getAttribute('data-title') || '';
    var sub = el.getAttribute('data-sub') || '';
    lb.classList.toggle('is-vertical', el.getAttribute('data-vertical') === '1');
    var img = el.querySelector('img') || (el.closest('article') && el.closest('article').querySelector('.shot img'));
    if (img) lbVideo.setAttribute('poster', img.getAttribute('src')); else lbVideo.removeAttribute('poster');
    lbTitle.innerHTML = '<b>' + title + '</b>' + (sub ? ' &nbsp;—&nbsp; ' + sub : '');
    if (lbVideo.getAttribute('src') !== src) {
      lbVideo.setAttribute('src', src);
      lbVideo.load();
    }
    lbVideo.currentTime = 0;
    var p = lbVideo.play(); if (p && p.catch) p.catch(function () {});
  }

  function openLb(i) {
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (reel) reel.pause();
    render(i);
    lbClose.focus();
  }
  function closeLb() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    lbVideo.pause();
    lbVideo.removeAttribute('src');
    lbVideo.load();
    current = -1;
    if (reel) { var p = reel.play(); if (p && p.catch) p.catch(function () {}); }
  }

  allTriggers.forEach(function (el) {
    var i = order[el.getAttribute('data-play')];
    el.addEventListener('click', function (ev) { ev.preventDefault(); openLb(i); });
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openLb(i); }
    });
  });

  lbClose.addEventListener('click', closeLb);
  lb.addEventListener('click', function (ev) { if (ev.target === lb) closeLb(); });
  lbPrev.addEventListener('click', function () { if (current > 0) render(current - 1); });
  lbNext.addEventListener('click', function () { if (current < players.length - 1) render(current + 1); });

  document.addEventListener('keydown', function (ev) {
    if (!lb.classList.contains('open')) return;
    if (ev.key === 'Escape') closeLb();
    else if (ev.key === 'ArrowLeft' && current > 0) render(current - 1);
    else if (ev.key === 'ArrowRight' && current < players.length - 1) render(current + 1);
  });

  // ---------- image zoom ----------
  var zoom = document.getElementById('zoom');
  var zoomImg = document.getElementById('zoom-img');
  function openZoom(src, alt) {
    zoomImg.src = src; zoomImg.alt = alt || '';
    zoom.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (reel) reel.pause();
  }
  function closeZoom() {
    zoom.classList.remove('open');
    zoomImg.removeAttribute('src');
    if (!lb.classList.contains('open')) {
      document.body.style.overflow = '';
      if (reel && window.scrollY < window.innerHeight) { var p = reel.play(); if (p && p.catch) p.catch(function () {}); }
    }
  }
  zoom.addEventListener('click', closeZoom);
  document.querySelectorAll('.masonry img, .photo-grid img, .cert-wall img, .aigc-stills img, [data-zoom]').forEach(function (img) {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', function () {
      openZoom(img.getAttribute('data-zoom') || img.currentSrc || img.src, img.alt);
    });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && zoom.classList.contains('open')) closeZoom();
  });


  // ---------- marquee galleries: auto-scroll + drag, start when visible ----------
  document.querySelectorAll('.reel-marquee').forEach(function (mq) {
    var track = mq.querySelector('.reel-track');
    if (!track) return;
    var set = track.querySelector('.reel-set');
    if (!set) return;
    var clone = set.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
    mq.querySelectorAll('img').forEach(function (im) { im.draggable = false; });

    var speed = parseFloat(mq.getAttribute('data-speed')) || 80; // seconds per half-track
    var half = 0;
    var measure = function () { half = set.getBoundingClientRect().width; };
    measure();
    window.addEventListener('resize', measure);
    if ('ResizeObserver' in window) { new ResizeObserver(measure).observe(set); }

    var inView = false, hovering = false, dragging = false, startX = 0, startScroll = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { inView = e.isIntersecting; }); }, { threshold: 0.05 }).observe(mq);
    } else { inView = true; }
    mq.addEventListener('pointerenter', function () { hovering = true; });
    mq.addEventListener('pointerleave', function () { hovering = false; });
    mq.addEventListener('pointerdown', function (e) {
      dragging = true; mq.classList.add('dragging'); startX = e.clientX; startScroll = mq.scrollLeft;
      try { mq.setPointerCapture(e.pointerId); } catch (err) {}
    });
    mq.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      mq.scrollLeft = startScroll - (e.clientX - startX);
    });
    var endDrag = function (e) {
      if (!dragging) return;
      dragging = false; mq.classList.remove('dragging');
      try { mq.releasePointerCapture(e.pointerId); } catch (err) {}
    };
    mq.addEventListener('pointerup', endDrag);
    mq.addEventListener('pointercancel', endDrag);

    var last = performance.now();
    function wrap() {
      if (half <= 0) return;
      if (mq.scrollLeft >= half) mq.scrollLeft -= half;
      else if (mq.scrollLeft < 0) mq.scrollLeft += half;
    }
    function tick(now) {
      var dt = Math.min(60, now - last) / 1000; last = now;
      if (inView && !hovering && !dragging) mq.scrollLeft += (half / speed) * dt;
      wrap();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
})();
