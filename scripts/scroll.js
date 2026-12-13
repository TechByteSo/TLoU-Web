/** Content is visible even if JavaScript is unavailable. */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.containerL, .containerR').forEach(element => element.classList.add('visible'));
});
