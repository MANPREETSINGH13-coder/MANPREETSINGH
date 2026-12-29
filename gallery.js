(() => {
  const files = window.portfolioPhotos;
  if (!Array.isArray(files) || !files.length) return;

  // Caption, alt text, thumbnail aspect ratio and optional focal point.
  const shots = {
    'paytm-day': ['A day at Paytm', 'Filmstrip collage of Manpreet, the Paytm office and the city at night', .5625],
    'devfest-group': ['DevFest Lucknow', 'Manpreet and two attendees at the DevFest Lucknow 2026 backdrop', 1.65, '33% 50%'],
    'paytm-portrait': ['At Paytm', 'Manpreet beside a Christmas tree and snowman at Paytm', .62],
    'devfest-stage': ['DevFest stage', 'DevFest Lucknow stage and audience under hanging lights', 1.6, '50% 90%'],
    'devfest-portrait': ['DevFest 2026', 'Manpreet in front of the purple DevFest Lucknow sign', .68, '50% 62%'],
    'paytm-trophies': ['Trophy wall', 'Two visitors posing by the Paytm trophy display', 1.78, '38% 50%'],
    'devfest-selfie': ['Stage selfie', 'Selfie of Manpreet with the DevFest stage behind him', 1.33],
    'paytm-scrapbook': ['Paytm scrapbook', 'Scrapbook of the office, presentations and visitor pass at Paytm', .5625],
    'paytm-laptops': ['Coding session', 'Participants following a coding session on their laptops at Paytm', 1.78],
    'devfest-badge': ['Builder pass', 'Manpreet Singh’s DevFest builder badge held up in front of the stage', .75],
    'paytm-cafeteria': ['Cafeteria', 'People gathered at tables in the Paytm office cafeteria', 1.78],
    'devfest-highlights': ['DevFest highlights', 'Six photos of the DevFest Lucknow venue, audience, badge and stage', .758],
    'paytm-corridor': ['Inside Paytm', 'Plants lining the glass office corridor at Paytm', .565],
    'paytm-session': ['Meeting room', 'Attendees facing the blue screen in a Paytm meeting room', 1.78],
    'paytm-highlights': ['Paytm highlights', 'Paytm visit collage with the session, Christmas tree and trophy wall', .758],
    'paytm-visitor': ['Visitor badge', 'Paytm visitor badge in front of the meeting room', .6],
    'paytm-collage': ['Office visit', 'Paytm visit collage with a visitor pass and photos of the session', .758],
    'paytm-pass': ['At the desk', 'Back of the Paytm visitor pass held above a laptop', .6],
    'devfest-candid': ['In motion', 'Motion-blurred portrait of Manpreet in the DevFest hall', .5625]
  };
  const gallery = document.querySelector('#moments');
  const links = document.querySelectorAll('a[href="#moments"]');
  const albums = gallery.querySelector('.albums');
  const strip = gallery.querySelector('.filmstrip');
  const dialog = gallery.querySelector('.viewer');
  const full = dialog.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const slides = () => Array.from(strip.children).filter(slide => !slide.hidden);
  const number = n => String(n).padStart(2, '0');
  let current = 0;
  let album = '';

  function show(index) {
    const items = slides();
    current = (index + items.length) % items.length;
    const slide = items[current];
    const image = slide.querySelector('img');
    full.alt = image.alt;
    full.src = slide.href;
    dialog.querySelector('.album-name').textContent = slide.dataset.album || 'Gallery';
    dialog.querySelector('.position').textContent = number(current + 1) + ' / ' + number(items.length);
  }

  function filter(name) {
    album = name;
    for (const button of albums.children) {
      button.setAttribute('aria-pressed', String(button.value === name));
    }
    let index = 0;
    for (const slide of strip.children) {
      slide.hidden = !!name && slide.dataset.album !== name;
      if (!slide.hidden) slide.dataset.frame = number(++index);
    }
    gallery.querySelectorAll('[data-step]').forEach(button => button.hidden = index < 2);
    strip.scrollLeft = 0;
  }

  function refreshAlbums() {
    const items = Array.from(strip.children);
    gallery.hidden = !items.length;
    links.forEach(link => link.hidden = gallery.hidden);
    const names = [...new Set(items.map(slide => slide.dataset.album).filter(Boolean))];
    albums.replaceChildren();
    for (const name of ['', ...names]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.value = name;
      button.textContent = name || 'All';
      const count = document.createElement('span');
      count.textContent = ' ' + items.filter(slide => !name || slide.dataset.album === name).length;
      button.append(count);
      button.addEventListener('click', () => filter(name));
      albums.append(button);
    }
    filter(names.includes(album) ? album : '');
    if (dialog.open) {
      if (items.length) show(current);
      else dialog.close();
    }
  }

  for (const [index, file] of files.entries()) {
    const key = file.split('/').pop().replace(/^\d+-/, '').replace(/\.jpg$/, '');
    const shot = Object.hasOwn(shots, key) ? shots[key] : null;
    const [title, alt, ratio, focus] = shot || ['Photo ' + number(index + 1), 'Portfolio photograph ' + (index + 1), 1];
    const slide = document.createElement('a');
    slide.href = file;
    slide.dataset.album = shot ? (key.startsWith('paytm-') ? 'Paytm' : 'DevFest Lucknow') : '';
    slide.style.setProperty('--ratio', ratio);
    slide.setAttribute('aria-label', 'View photo – ' + alt);
    const image = new Image();
    image.alt = alt;
    image.decoding = 'async';
    image.loading = 'lazy';
    if (focus) image.style.objectPosition = focus;
    image.addEventListener('error', () => {
      if (image.src !== slide.href) image.src = file;
      else {
        slide.remove();
        refreshAlbums();
      }
    });
    image.src = shot ? file.replace('photos/', 'photos/thumbs/') : file;
    const caption = document.createElement('span');
    caption.textContent = title;
    slide.append(image, caption);
    strip.append(slide);
    slide.addEventListener('click', event => {
      if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(slides().indexOf(slide));
      dialog.showModal();
    });
  }

  // Each step follows the next snap point, even when photo widths differ.
  function scrollPhotos(step) {
    const end = strip.scrollWidth - strip.clientWidth;
    const points = [0, ...slides().map(slide => slide.offsetLeft).filter(x => x > 0 && x < end), end];
    const left = step > 0
      ? points.find(x => x > strip.scrollLeft + 1) ?? 0
      : points.reverse().find(x => x < strip.scrollLeft - 1) ?? end;
    strip.scrollTo({ left, behavior: reduced.matches ? 'instant' : 'smooth' });
  }

  gallery.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => {
      const step = Number(button.dataset.step);
      if (dialog.open) show(current + step);
      else scrollPhotos(step);
    });
  });
  full.addEventListener('error', () => {
    const preview = slides()[current]?.querySelector('img');
    if (preview && full.src !== preview.src) full.src = preview.src;
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    const slide = slides()[current];
    slide?.focus({ preventScroll: true });
    slide?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') show(current + 1);
    if (event.key === 'ArrowLeft') show(current - 1);
  });
  let start;
  full.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  full.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) show(current + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive: true });

  refreshAlbums();
})();
