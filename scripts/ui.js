/** Shared image, dialog and touch behavior. No dependencies in the browser. */
(() => {
  const placeholder = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#222"/><text x="50%" y="50%" fill="#ccc" text-anchor="middle" font-size="24">Изображение недоступно</text></svg>');

  function imageFallback(image) {
    let recoveryStarted = false;
    async function recover() {
      if (recoveryStarted || image.src === placeholder) return;
      recoveryStarted = true;
      // Decode JPEG once: stale errors from the old picture source cannot skip it.
      const candidate = new Image();
      candidate.src = image.getAttribute('src') || placeholder;
      let replacement = placeholder;
      try {
        await candidate.decode();
        replacement = candidate.src;
      } catch { /* The local placeholder covers a failed JPEG as well. */ }
      image.closest('picture')?.querySelectorAll('source').forEach(source => source.remove());
      image.removeAttribute('srcset');
      image.src = replacement;
    }
    image.addEventListener('error', recover);
    // Cached failures can occur before DOMContentLoaded installs the listener.
    if (image.getAttribute('src') && image.complete && !image.naturalWidth) recover();
  }

  const pictureStates = new WeakMap();

  function stopPicture(picture) {
    const state = pictureStates.get(picture);
    if (!state) return;
    state.revision++;
    state.animations.forEach(animation => animation.cancel());
    state.animations = [];
    state.pending?.remove();
    state.pending = null;
    picture.replaceChildren(...(state.current ? [state.current] : []));
    picture.removeAttribute('aria-busy');
  }

  async function setPicture(picture, base, alt, width, height, direction = 0) {
    let state = pictureStates.get(picture);
    if (!state) {
      state = { revision: 0, current: null, pending: null, animations: [] };
      pictureStates.set(picture, state);
    }
    stopPicture(picture);
    const revision = state.revision;
    // A newly opened character must not briefly show the previous character.
    if (!direction) {
      state.current = null;
      picture.replaceChildren();
    }
    const previous = state.current;
    const frame = document.createElement('picture');
    frame.className = 'viewer-frame';
    if (previous) frame.classList.add('viewer-frame--pending');
    const source = document.createElement('source');
    source.type = 'image/webp';
    source.srcset = `${base}.webp`;
    const image = document.createElement('img');
    image.alt = alt;
    image.width = width;
    image.height = height;
    image.decoding = 'async';
    imageFallback(image);
    frame.append(source, image);
    state.pending = frame;
    picture.setAttribute('aria-busy', 'true');
    const loaded = new Promise(resolve => image.addEventListener('load', resolve, { once: true }));
    picture.append(frame);
    image.src = `${base}.jpg`;
    if (!image.complete || !image.naturalWidth) await loaded;
    await image.decode().catch(() => {});
    // A slow request must never replace a newer selection or reopen a closed dialog.
    if (state.revision !== revision) return;

    state.pending = null;
    state.current = frame;
    picture.removeAttribute('aria-busy');
    frame.classList.remove('viewer-frame--pending');
    if (previous && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      previous.classList.add('viewer-frame--outgoing');
      previous.setAttribute('aria-hidden', 'true');
      const options = { duration: 320, easing: 'cubic-bezier(.22,.61,.36,1)' };
      state.animations = [
        frame.animate([
          { opacity: 0, transform: `translateX(${direction * 10}px) scale(1.015)` },
          { opacity: 1, transform: 'none' }
        ], options),
        previous.animate([
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: `translateX(${-direction * 6}px)` }
        ], options)
      ];
      await Promise.all(state.animations.map(animation => animation.finished.catch(() => {})));
      if (state.revision !== revision) return;
      state.animations = [];
    }
    previous?.remove();
  }

  function modal(dialog) {
    let opener;
    let previousOverflow;
    const stopPictures = () => dialog.querySelectorAll('.viewer-picture').forEach(stopPicture);
    const close = () => { stopPictures(); dialog.close(); };
    dialog.querySelector('[data-close]').addEventListener('click', close);
    dialog.addEventListener('click', event => {
      if (event.target === dialog) close();
    });
    dialog.addEventListener('cancel', stopPictures);
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const buttons = [...dialog.querySelectorAll('button:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]')]
        .filter(control => control.getClientRects().length > 0);
      const first = buttons[0];
      const last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      stopPictures();
      dialog.classList.remove('show');
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    return {
      open(button) {
        if (dialog.open) return;
        opener = button;
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.showModal();
        dialog.classList.add('show');
        dialog.querySelector('[data-close]').focus({ preventScroll: true });
      }
    };
  }

  function swipe(element, navigate) {
    let start = null;
    element.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    element.addEventListener('touchcancel', () => { start = null; }, { passive: true });
    element.addEventListener('touchend', event => {
      if (!start) return;
      const end = Array.from(event.changedTouches).find(touch => touch.identifier === start.identifier);
      if (end) {
        const dx = end.clientX - start.clientX;
        const dy = end.clientY - start.clientY;
        if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) navigate(dx < 0 ? 1 : -1);
      }
      start = null;
    }, { passive: true });
  }

  const preloaded = new Set();
  function preload(base) {
    if (preloaded.has(base)) return;
    preloaded.add(base);
    const image = new Image();
    image.src = `${base}.webp`;
  }

  window.SiteUI = { modal, swipe, setPicture, preload };
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('img').forEach(imageFallback));
})();
