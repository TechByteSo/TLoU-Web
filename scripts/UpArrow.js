/**
 * Управление кнопкой "Наверх"
 *
 * 1. Показывает/скрывает кнопку при скролле
 * 2. Обеспечивает плавную прокрутку вверх
 */

document.addEventListener("DOMContentLoaded", function() {
  const scrollToTopBtn = document.getElementById("scrollToTopBtn");

  if (!scrollToTopBtn) {
    return;
  }

  // Функция показа/скрытия кнопки
  function toggleScrollToTopButton() {
    const scrollPosition = window.pageYOffset || document.documentElement.scrollTop;

    if (scrollPosition > 350) {
      scrollToTopBtn.style.display = "flex";
    } else {
      scrollToTopBtn.style.display = "none";
    }
  }

  // Инициализация при загрузке
  toggleScrollToTopButton();

  // Обработчик скролла
  window.addEventListener("scroll", toggleScrollToTopButton);

  // Обработчик клика
  scrollToTopBtn.addEventListener("click", function() {
    window.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  });
});
