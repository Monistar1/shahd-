/* ==========================================================
   LUXURY ROMANTIC ENGINE v3.0
   Page Transitions · Reveal · Audio · Utilities
   ========================================================== */

(function() {
  'use strict';

  const CONFIG = {
    transitionDuration: 600,
    revealThreshold: 0.06,
    revealRootMargin: '0px 0px -30px 0px'
  };

  const state = {
    reducedMotion: false,
    isMobile: false,
    isTransitioning: false
  };

  /* ==========================================================
     INIT
     ========================================================== */
  function init() {
    detectCapabilities();
    initReveal();
    initPageTransitions();
    initAudioHelper();
    initActiveNav();
  }

  function detectCapabilities() {
    state.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    state.isMobile = window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window;
  }

  /* ==========================================================
     REVEAL ON SCROLL
     ========================================================== */
  function initReveal() {
    const reveals = document.querySelectorAll('.reveal, .reveal--left, .reveal--right, .reveal--scale, .reveal--rotate');
    if (!reveals.length) return;

    if (state.reducedMotion) {
      reveals.forEach(el => el.classList.add('visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: CONFIG.revealThreshold, rootMargin: CONFIG.revealRootMargin });

    reveals.forEach(el => observer.observe(el));
  }

  /* ==========================================================
     CINEMATIC PAGE TRANSITIONS
     ========================================================== */
  function initPageTransitions() {
    // Create overlay if not exists
    let overlay = document.querySelector('.page-transition-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'page-transition-overlay';
      document.body.appendChild(overlay);
    }

    // Intercept nav link clicks
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:')) return;

      link.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return; // Allow new tab
        e.preventDefault();
        navigateTo(href);
      });
    });
  }

  function navigateTo(url) {
    if (state.isTransitioning) return;
    state.isTransitioning = true;

    const overlay = document.querySelector('.page-transition-overlay');
    if (!overlay || state.reducedMotion) {
      window.location.href = url;
      return;
    }

    overlay.classList.add('active');

    setTimeout(() => {
      window.location.href = url;
    }, CONFIG.transitionDuration);
  }

  /* ==========================================================
     ACTIVE NAV INDICATOR
     ========================================================== */
  function initActiveNav() {
    const currentPage = document.body.dataset.page || '';
    document.querySelectorAll('.nav-link').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href.includes(currentPage)) {
        link.classList.add('active');
      }
    });
  }

  /* ==========================================================
     AUDIO HELPER
     ========================================================== */
  function initAudioHelper() {
    window.CoreAudio = {
      play: async (src, vol = 0.3) => {
        try {
          const a = new Audio(src);
          a.volume = vol;
          await a.play();
          return a;
        } catch (e) {
          console.log('Audio blocked:', e);
          return null;
        }
      },
      fadeOut: (audio, duration = 1000) => {
        if (!audio) return;
        const startVol = audio.volume;
        const steps = 20;
        const interval = duration / steps;
        let step = 0;
        const iv = setInterval(() => {
          step++;
          audio.volume = startVol * (1 - step / steps);
          if (step >= steps) {
            clearInterval(iv);
            audio.pause();
            audio.currentTime = 0;
          }
        }, interval);
      }
    };
  }

  /* ==========================================================
     EXPORTS
     ========================================================== */
  window.Core = {
    state,
    init,
    navigateTo,
    pad: n => n.toString().padStart(2, '0'),
    animateNumber: (el, start, end, duration = 600) => {
      const startTime = performance.now();
      function update(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(start + (end - start) * eased).toLocaleString('ar-SA');
        if (progress < 1) requestAnimationFrame(update);
      }
      requestAnimationFrame(update);
    },
    getTimeSince: date => {
      const now = new Date();
      const diff = now - new Date(date);
      return {
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000)
      };
    },
    typewriter: (el, texts, options = {}) => {
      const { speed = 100, deleteSpeed = 50, pause = 2000 } = options;
      let i = 0, j = 0, isDeleting = false;

      function tick() {
        const text = texts[i];
        if (isDeleting) {
          el.textContent = text.substring(0, j - 1);
          j--;
        } else {
          el.textContent = text.substring(0, j + 1);
          j++;
        }

        let delay = isDeleting ? deleteSpeed : speed;
        if (!isDeleting && j === text.length) {
          delay = pause;
          isDeleting = true;
        } else if (isDeleting && j === 0) {
          isDeleting = false;
          i = (i + 1) % texts.length;
          delay = 500;
        }
        setTimeout(tick, delay);
      }
      tick();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
