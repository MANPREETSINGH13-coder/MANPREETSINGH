(() => {
  const intro = document.getElementById('intro');
  const replayButtons = document.querySelectorAll('[data-replay]');
  const skip = document.getElementById('skip-intro');
  const counter = document.getElementById('intro-count');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const style = getComputedStyle(intro);
  const ready = style.getPropertyValue('--loader-ready').trim() === '1';
  const duration = parseFloat(style.getPropertyValue('--intro-duration')) * 1000;
  let frame, deadline, returnFocus;

  // Intro portraits are selected in the markup, independently of gallery order.
  intro.querySelectorAll('.reveal-reel img').forEach(img => {
    function usePortrait() {
      img.classList.add('profile-fallback');
      img.src = 'profile.png';
    }
    if (img.complete && !img.naturalWidth) usePortrait();
    else img.addEventListener('error', usePortrait, { once: true });
  });

  function stop() {
    if (intro.hidden) return;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    const focus = intro.contains(document.activeElement);
    intro.hidden = true;
    if (focus && returnFocus) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
    root.classList.add('arrived');
  }

  function start(trigger) {
    if (!ready || reduced.matches || !intro.hidden) return;
    returnFocus = trigger;
    deadline = setTimeout(stop, duration + 850);
    counter.textContent = '00';
    intro.hidden = false;
    if (trigger) skip.focus({ preventScroll: true });
    const began = performance.now();
    function tick(now) {
      const progress = Math.max(0, Math.min(1, (now - began) / duration));
      counter.textContent = String(Math.floor(progress * 100)).padStart(2, '0');
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (reduced.matches) stop();
    replayButtons.forEach(button => { button.hidden = !ready || reduced.matches; });
  }
  replayButtons.forEach(button => button.addEventListener('click', () => start(button)));
  skip.addEventListener('click', stop);
  document.addEventListener('keydown', event => {
    if (intro.hidden || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') event.preventDefault();
    stop();
  });
  document.addEventListener('focusin', e => { if (!intro.contains(e.target)) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  intro.addEventListener('animationstart', e => {
    if (e.target === intro && e.animationName === 'intro-exit') root.classList.add('arrived');
  });
  intro.addEventListener('animationend', e => {
    if (e.target === intro && e.animationName === 'intro-exit') stop();
  });
  reduced.addEventListener('change', syncMotion);
  syncMotion();
  // Start on every full page load, including browser refreshes and section URLs.
  start();
  if (intro.hidden) root.classList.add('arrived');
})();

(() => {
  const menu = document.querySelector('.menu');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });

  const copy = document.querySelector('.copy');
  const address = document.querySelector('.mail a');
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    let reset;
    copy.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(address.textContent);
        copy.textContent = 'Copied ✓';
        copy.nextElementSibling.textContent = 'Email address copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(address);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = 'Select & copy';
        copy.nextElementSibling.textContent = 'Please copy the selected email address';
      }
      reset = setTimeout(() => {
        copy.textContent = 'Copy email';
        copy.nextElementSibling.textContent = '';
      }, 2300);
    });
  }

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in-view');
        reveal.unobserve(entry.target);
      }
    }, {threshold: .06});
    document.querySelectorAll('.about h2, .head, .stack, .art, .info, .timeline, .school, .cert, .say, .contact-photo').forEach(item => reveal.observe(item));
  }
  const surfaces = document.querySelectorAll('.hero, .stack, .art');
  for (const panel of surfaces) {
    let queued = 0;
    panel.addEventListener('pointermove', event => {
      if (!pointer.matches || reduced.matches || queued) return;
      queued = requestAnimationFrame(() => {
        const rect = panel.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        panel.style.setProperty('--mx', x.toFixed(3));
        panel.style.setProperty('--my', y.toFixed(3));
        queued = 0;
      });
    });
    panel.addEventListener('pointerleave', () => {
      cancelAnimationFrame(queued);
      queued = 0;
      panel.style.removeProperty('--mx');
      panel.style.removeProperty('--my');
    });
  }
})();

(() => {
  const cursor = document.querySelector('.custom-cursor');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (!cursor || !finePointer.matches) return;

  const interactive = 'a, button, summary, [role="button"]';
  let x = 0;
  let y = 0;
  let frame = 0;

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    x = event.clientX;
    y = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      cursor.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      cursor.classList.add('is-visible');
      frame = 0;
    });
  }, { passive: true });

  document.addEventListener('pointerover', event => {
    const target = event.target.closest(interactive);
    cursor.classList.toggle('is-hovering', Boolean(target));
    cursor.classList.toggle('is-viewing', Boolean(target?.closest('.art, .filmstrip a, .contact-photo')));
  });
  document.addEventListener('pointerout', event => {
    if (event.relatedTarget) return;
    cursor.classList.remove('is-visible', 'is-hovering', 'is-viewing');
  });
  document.addEventListener('pointerdown', () => cursor.classList.add('is-pressed'));
  window.addEventListener('pointerup', () => cursor.classList.remove('is-pressed'));
  window.addEventListener('blur', () => cursor.classList.remove('is-visible', 'is-hovering', 'is-viewing', 'is-pressed'));
})();
