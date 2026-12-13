/** Keep links native: Ctrl+click, middle click and browser history continue to work. */
document.addEventListener('DOMContentLoaded', () => document.body.classList.add('page-loaded'));
window.addEventListener('pageshow', () => document.body.classList.remove('page-exiting'));
