document.addEventListener('DOMContentLoaded', () => {
  const dialog = document.getElementById('screenshotModal');
  if (!dialog) return;
  const viewer = SiteUI.modal(dialog);
  const cards = [...document.querySelectorAll('.gallery-open')];
  const picture = dialog.querySelector('.viewer-picture');
  const current = dialog.querySelector('#currentImage');
  const picker = dialog.querySelector('.gallery-picker');
  let index = 0;
  picker.replaceChildren(...cards.map((card, position) => new Option(String(position + 1), String(position))));

  function render(direction = 0) {
    const card = cards[index];
    SiteUI.setPicture(picture, card.dataset.image, card.querySelector('img').alt, 1600, 900, direction);
    current.textContent = index + 1;
    picker.value = String(index);
    // Cache only the neighbours, instead of eagerly downloading every full-size image.
    [-1, 1].forEach(step => SiteUI.preload(cards[(index + step + cards.length) % cards.length].dataset.image));
  }
  function navigate(step) {
    index = (index + step + cards.length) % cards.length;
    render(step);
  }
  cards.forEach((card, cardIndex) => card.addEventListener('click', () => {
    index = cardIndex;
    render();
    viewer.open(card);
  }));
  dialog.querySelector('.prev-btn').addEventListener('click', () => navigate(-1));
  dialog.querySelector('.next-btn').addEventListener('click', () => navigate(1));
  picker.addEventListener('change', () => {
    const selected = Number(picker.value);
    const direction = Math.sign(selected - index);
    index = selected;
    render(direction);
  });
  dialog.addEventListener('keydown', event => {
    // Let the native picker handle its own arrow keys.
    if (event.target === picker) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  SiteUI.swipe(picture, navigate);
  document.querySelector('.gallery-container').classList.add('visible');
});
