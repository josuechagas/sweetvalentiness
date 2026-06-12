(function () {
  'use strict';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var progressFill = document.getElementById('progressFill');
  var nextButton = document.getElementById('nextButton');
  var prevButton = document.getElementById('prevButton');
  var rail = document.getElementById('rail');
  var soundButton = document.getElementById('soundButton');
  var currentIndex = 0;
  var isProgrammaticScroll = false;
  var touchStartX = 0;
  var touchStartY = 0;
  var touchStartScrollY = 0;
  var touchScrollableEl = null;
  var touchStartInnerScrollTop = 0;

  function setViewportHeight() {
    var vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', vh + 'px');
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }


  function findScrollableElement(start) {
    var el = start;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.scrollHeight && el.clientHeight && el.scrollHeight > el.clientHeight + 6) {
        var style = window.getComputedStyle ? window.getComputedStyle(el) : null;
        var overflowY = style ? style.overflowY : '';
        if (overflowY === 'auto' || overflowY === 'scroll' || el.classList.contains('story-card') || el.classList.contains('shine-card') || el.classList.contains('final-card')) {
          return el;
        }
      }
      el = el.parentNode;
    }
    return null;
  }

  function scrollToIndex(index) {
    index = clamp(index, 0, slides.length - 1);
    currentIndex = index;
    isProgrammaticScroll = true;
    slides[index].scrollIntoView({ behavior: 'smooth', block: 'start' });
    updateState(index);
    window.setTimeout(function () { isProgrammaticScroll = false; }, 750);
  }

  function updateState(index) {
    currentIndex = clamp(index, 0, slides.length - 1);
    var percent = ((currentIndex + 1) / slides.length) * 100;
    if (progressFill) progressFill.style.width = percent + '%';

    for (var i = 0; i < slides.length; i++) {
      if (i === currentIndex) slides[i].classList.add('is-active');
      else slides[i].classList.remove('is-active');
    }

    var theme = slides[currentIndex].getAttribute('data-theme') || 'aurora';
    document.body.className = document.body.className.replace(/\btheme-[^\s]+/g, '').trim();
    document.body.classList.add('theme-' + theme);

    var dots = rail ? Array.prototype.slice.call(rail.querySelectorAll('button')) : [];
    for (var j = 0; j < dots.length; j++) {
      dots[j].classList.toggle('active', j === currentIndex);
      dots[j].setAttribute('aria-current', j === currentIndex ? 'true' : 'false');
    }

    if (prevButton) prevButton.disabled = currentIndex === 0;
    if (nextButton) nextButton.textContent = currentIndex === slides.length - 1 ? 'Replay' : 'Next';
  }

  function findCurrentSlideByScroll() {
    var middle = window.scrollY + (window.innerHeight / 2);
    var closest = 0;
    var minDist = Infinity;
    for (var i = 0; i < slides.length; i++) {
      var rectTop = slides[i].offsetTop;
      var rectMid = rectTop + (slides[i].offsetHeight / 2);
      var dist = Math.abs(rectMid - middle);
      if (dist < minDist) {
        minDist = dist;
        closest = i;
      }
    }
    return closest;
  }

  function buildRail() {
    if (!rail) return;
    rail.innerHTML = '';
    for (var i = 0; i < slides.length; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Go to card ' + (i + 1));
      (function (idx) {
        btn.addEventListener('click', function () { scrollToIndex(idx); });
      })(i);
      rail.appendChild(btn);
    }
  }

  function initObserver() {
    if (!('IntersectionObserver' in window)) {
      updateState(findCurrentSlideByScroll());
      window.addEventListener('scroll', throttle(function () {
        if (!isProgrammaticScroll) updateState(findCurrentSlideByScroll());
      }, 100), { passive: true });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      var best = null;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          if (!best || entries[i].intersectionRatio > best.intersectionRatio) best = entries[i];
        }
      }
      if (best) {
        var idx = slides.indexOf(best.target);
        if (idx > -1) updateState(idx);
      }
    }, { threshold: [0.35, 0.55, 0.75] });

    for (var j = 0; j < slides.length; j++) observer.observe(slides[j]);
  }

  function throttle(fn, wait) {
    var pending = false;
    return function () {
      if (pending) return;
      pending = true;
      window.setTimeout(function () {
        pending = false;
        fn();
      }, wait);
    };
  }

  function safeVibrate(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }

  function addEvents() {
    if (nextButton) {
      nextButton.addEventListener('click', function () {
        safeVibrate(8);
        if (currentIndex >= slides.length - 1) scrollToIndex(0);
        else scrollToIndex(currentIndex + 1);
      });
    }
    if (prevButton) {
      prevButton.addEventListener('click', function () {
        safeVibrate(6);
        scrollToIndex(currentIndex - 1);
      });
    }

    var nextTriggers = Array.prototype.slice.call(document.querySelectorAll('.next-trigger'));
    for (var i = 0; i < nextTriggers.length; i++) {
      nextTriggers[i].addEventListener('click', function () { scrollToIndex(currentIndex + 1); });
    }
    var restartTriggers = Array.prototype.slice.call(document.querySelectorAll('.restart-trigger'));
    for (var r = 0; r < restartTriggers.length; r++) {
      restartTriggers[r].addEventListener('click', function () { scrollToIndex(0); });
    }

    if (soundButton) {
      soundButton.addEventListener('click', function () {
        document.body.classList.toggle('pulse');
        safeVibrate(10);
      });
    }

    window.addEventListener('resize', throttle(setViewportHeight, 80), { passive: true });
    window.addEventListener('orientationchange', function () {
      window.setTimeout(function () {
        setViewportHeight();
        scrollToIndex(currentIndex);
      }, 280);
    }, { passive: true });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') {
        event.preventDefault();
        scrollToIndex(currentIndex + 1);
      }
      if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        event.preventDefault();
        scrollToIndex(currentIndex - 1);
      }
      if (event.key === 'Home') scrollToIndex(0);
      if (event.key === 'End') scrollToIndex(slides.length - 1);
    });

    document.addEventListener('touchstart', function (event) {
      if (!event.touches || !event.touches.length) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
      touchStartScrollY = window.scrollY || window.pageYOffset || 0;
      touchScrollableEl = findScrollableElement(event.target);
      touchStartInnerScrollTop = touchScrollableEl ? touchScrollableEl.scrollTop : 0;
    }, { passive: true });

    document.addEventListener('touchend', function (event) {
      if (!event.changedTouches || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - touchStartX;
      var dy = event.changedTouches[0].clientY - touchStartY;
      var absX = Math.abs(dx);
      var absY = Math.abs(dy);
      var threshold = 64;
      if (Math.max(absX, absY) < threshold) return;
      if (absX > absY) {
        if (dx < 0) scrollToIndex(currentIndex + 1);
        else scrollToIndex(currentIndex - 1);
        return;
      }

      // Vertical swipes are handled by native page scroll + CSS scroll-snap.
      // If a long card is scrolling internally, never hijack it.
      if (touchScrollableEl) {
        var innerMoved = Math.abs(touchScrollableEl.scrollTop - touchStartInnerScrollTop);
        var canScrollDown = touchScrollableEl.scrollTop + touchScrollableEl.clientHeight < touchScrollableEl.scrollHeight - 4;
        var canScrollUp = touchScrollableEl.scrollTop > 4;
        if (innerMoved > 6) return;
        if (dy < 0 && canScrollDown) return;
        if (dy > 0 && canScrollUp) return;
      }

      // Only step programmatically if Safari did not move the page at all.
      var movedByScroll = Math.abs((window.scrollY || window.pageYOffset || 0) - touchStartScrollY);
      if (movedByScroll < 8) {
        if (dy < 0) scrollToIndex(currentIndex + 1);
        else scrollToIndex(currentIndex - 1);
      }
    }, { passive: true });
  }

  function initCountUp() {
    var counters = Array.prototype.slice.call(document.querySelectorAll('.counter[data-count]'));
    if (!counters.length) return;
    var started = {};
    function animateCounter(el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      var start = Date.now();
      var duration = 900;
      function tick() {
        var t = Math.min(1, (Date.now() - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased);
        if (t < 1) window.requestAnimationFrame(tick);
        else el.textContent = String(target);
      }
      tick();
    }

    if (!('IntersectionObserver' in window)) {
      for (var i = 0; i < counters.length; i++) animateCounter(counters[i]);
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          var id = counters.indexOf(entries[j].target);
          if (!started[id]) {
            started[id] = true;
            animateCounter(entries[j].target);
          }
        }
      }
    }, { threshold: 0.55 });
    for (var k = 0; k < counters.length; k++) obs.observe(counters[k]);
  }

  function addFinalConfetti() {
    var finalSlide = slides[slides.length - 1];
    if (!finalSlide || !('IntersectionObserver' in window)) return;
    var made = false;
    var obs = new IntersectionObserver(function (entries) {
      if (made) return;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting && entries[i].intersectionRatio > 0.65) {
          made = true;
          createConfetti(finalSlide);
          safeVibrate(12);
        }
      }
    }, { threshold: [0.65] });
    obs.observe(finalSlide);
  }

  function createConfetti(container) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    var emojis = ['♥', '✦', '●', '♡'];
    for (var i = 0; i < 42; i++) {
      var s = document.createElement('span');
      s.className = 'confetti-piece';
      s.textContent = emojis[i % emojis.length];
      s.style.left = (Math.random() * 100) + '%';
      s.style.top = '-20px';
      s.style.animationDuration = (2400 + Math.random() * 2200) + 'ms';
      s.style.animationDelay = (Math.random() * 520) + 'ms';
      s.style.fontSize = (12 + Math.random() * 18) + 'px';
      container.appendChild(s);
      (function (el) { window.setTimeout(function () { if (el && el.parentNode) el.parentNode.removeChild(el); }, 5600); })(s);
    }
  }

  var style = document.createElement('style');
  style.textContent = '.confetti-piece{position:absolute;z-index:8;color:#fff;pointer-events:none;text-shadow:0 0 18px rgba(255,255,255,.7);animation:confettiFall linear forwards}@keyframes confettiFall{to{transform:translate3d(0,110vh,0) rotate(540deg);opacity:0}}';
  document.head.appendChild(style);

  setViewportHeight();
  buildRail();
  addEvents();
  initObserver();
  initCountUp();
  addFinalConfetti();
  updateState(0);
})();
