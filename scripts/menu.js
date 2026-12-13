document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('.burger-btn');
  const nav = document.querySelector('.mainMenu');
  const overlay = document.querySelector('.burger-overlay');
  if (!button || !nav) return;
  const mobile = matchMedia('(max-width: 768px)');
  const background = document.querySelectorAll('main, footer, .skip-link, #scrollToTopBtn');
  let open = false;
  let previousOverflow = '';

  const currentPage = location.pathname.split('/').pop() || 'index.html';
  nav.querySelectorAll('a[href]').forEach(link => {
    const active = link.getAttribute('href') === currentPage;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  function setOpen(value, restoreFocus = false) {
    if (value && !open) previousOverflow = document.body.style.overflow;
    if (!value && open) document.body.style.overflow = previousOverflow;
    open = value && mobile.matches;
    button.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    nav.inert = mobile.matches && !open;
    overlay?.classList.toggle('is-open', open);
    background.forEach(element => { element.inert = open; });
    if (open) {
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        if (open) nav.querySelector('a').focus();
      });
    } else if (restoreFocus && mobile.matches) button.focus();
  }

  button.addEventListener('click', () => setOpen(!open, open));
  overlay?.addEventListener('click', () => setOpen(false, true));
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', event => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false, true);
    } else if (event.key === 'Tab') {
      const items = [button, ...nav.querySelectorAll('a[href]')];
      const index = items.indexOf(document.activeElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        items.at(-1).focus();
      } else if (!event.shiftKey && (index === items.length - 1 || index < 0)) {
        event.preventDefault();
        button.focus();
      }
    }
  });
  mobile.addEventListener('change', () => {
    const hadFocus = nav.contains(document.activeElement);
    setOpen(false, hadFocus);
  });
  setOpen(false);

  const header = document.querySelector('header.main');
  const updateHeight = () => document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
  new ResizeObserver(updateHeight).observe(header);
  updateHeight();
});
