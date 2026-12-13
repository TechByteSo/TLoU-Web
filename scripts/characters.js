const charactersData = {
  Джоэл: {
    images: [
      "Joel1",
      "Joel2",
      "Joel3",
      "Joel4",
      "Joel5",
    ],
    fullName: "Джоэл Миллер",
    description:
      "Суровый и закалённый в жестоком мире после пандемии, Джоэл давно усвоил простое правило: доверять нельзя никому. За его грубой оболочкой скрывается человек, переживший слишком много потерь, из-за чего он предпочитает держать дистанцию. Однако за цинизмом и холодной расчётливостью прячется способность к глубокой привязанности — просто он уже не верит, что это того стоит.",
  },
  Элли: {
    images: [
      "Ellie1",
      "Ellie2",
      "Ellie3",
      "Ellie4",
    ],
    fullName: "Элли Уильямс",
    description:
      "Острая на язык, дерзкая и невероятно сообразительная, Элли выросла в мире, где слабые не выживают. Её юмор и сарказм — броня против жестокости реальности, но за этим скрывается любопытство и даже наивность, которые она тщательно маскирует. Она не боится спорить, бунтовать и идти против правил, но в глубине души остаётся ребёнком, который ищет своё место в этом мрачном мире.",
  },
  Томми: {
    images: ["Tommy1", "Tommy2"],
    fullName: "Томми Миллер",
    description:
      "Более мягкий и открытый, чем Джоэл, Томми не растерял веру в людей, несмотря на все ужасы, которые им пришлось пережить. Он старается видеть в других лучшее и верит, что сообщество и взаимовыручка — единственный способ не просто выжить, но и начать жить снова. Его харизма и умение находить общий язык с разными людьми делают его тем, за кем другие готовы идти.",
  },
};


document.addEventListener('DOMContentLoaded', () => {
  const dialog = document.getElementById('characterModal');
  if (!dialog) return;
  const viewer = SiteUI.modal(dialog);
  const picture = dialog.querySelector('.viewer-picture');
  const picker = dialog.querySelector('.character-picker');
  let character;
  let name;
  let index = 0;

  function baseAt(position) {
    const filename = character.images[position];
    return 'images/optimized/characters/' + filename + '-800';
  }
  function render(direction = 0) {
    SiteUI.setPicture(picture, baseAt(index), name + ' — изображение ' + (index + 1), 800, 800, direction);
    dialog.querySelector('#currentImage').textContent = index + 1;
    picker.value = String(index);
    [-1, 1].forEach(step => SiteUI.preload(baseAt((index + step + character.images.length) % character.images.length)));
  }
  function navigate(step) {
    index = (index + step + character.images.length) % character.images.length;
    render(step);
  }
  document.querySelectorAll('.character-open').forEach(button => button.addEventListener('click', () => {
    name = button.dataset.character;
    character = charactersData[name];
    index = 0;
    dialog.querySelector('#modalCharacterName').textContent = name;
    dialog.querySelector('#modalCharacterFullName').textContent = character.fullName;
    dialog.querySelector('#modalCharacterDescription').textContent = character.description;
    dialog.querySelector('#totalImages').textContent = character.images.length;
    picker.replaceChildren(...character.images.map((image, position) => new Option(String(position + 1), String(position))));
    render();
    viewer.open(button);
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
    if (event.target === picker) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  SiteUI.swipe(picture, navigate);
  document.querySelector('.characters-container').classList.add('visible');
});
