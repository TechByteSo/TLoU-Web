# Источники материалов

Обновлено 13 декабря 2026 года после подтверждения автора и замены изображений с неизвестным источником.

## Тексты и реализация

Тексты главной страницы и описания персонажей написал TechByteSo. Основная HTML/CSS/JavaScript-реализация и визуальные идеи также принадлежат автору проекта. Участие ИИ описано в [README](../README.md#личный-вклад).

## Собственные скриншоты

Автор подтвердил, что **все 15 кадров галереи сняты им самостоятельно в игре**. Оригиналы: `images/Gallery/fallback/1.png`–`15.png`. Оптимизированные копии находятся в `images/optimized/gallery/`. Автор снимков — TechByteSo; игровой мир, персонажи и бренд — материалы Sony Interactive Entertainment / Naughty Dog.

## Официальные изображения PlayStation

Постер, фон, иллюстрации главной и изображения персонажей заменены материалами с официальных страниц:

- [Discover The Last of Us — PlayStation](https://www.playstation.com/en-us/the-last-of-us/).
- [The Last of Us Part I — PlayStation](https://www.playstation.com/en-us/games/the-last-of-us-part-i/).
- [The Last of Us Part I for PC — PlayStation](https://www.playstation.com/en-us/games/the-last-of-us-part-i/pc/).

| Материал | Ключи оптимизированных копий | Источник |
| --- | --- | --- |
| Джоэл: основной портрет и дополнительный кадр | `characters/Joel1`, `characters/Joel3` | Discover The Last of Us: Meet the cast |
| Джоэл: остальные кадры | `characters/Joel2`, `characters/Joel4`, `characters/Joel5` | The Last of Us Part I: скриншоты и видеокадры |
| Элли: основной портрет | `characters/Ellie1` | Discover The Last of Us: Meet the cast |
| Элли: остальные кадры | `characters/Ellie2`–`Ellie4` | The Last of Us Part I: скриншоты и видеокадры |
| Томми: оба изображения | `characters/Tommy1`, `characters/Tommy2` | Discover The Last of Us: Meet the cast |
| Иллюстрация сюжета: поездка верхом на закате | `index/story` | The Last of Us Part I |
| Иллюстрация геймплея: Джоэл отбивается от нападающего | `index/gameplay` | The Last of Us Part I for PC |
| Полный постер без логотипа и его мобильный вариант | `background/intro`, `background/intro-mobile` | Discover The Last of Us |
| Тёмный лесной фон | `background/texture` | Discover The Last of Us |

В [манифесте источников](../images/sources/manifest.json) для каждого файла записаны точная ссылка на изображение, исходная страница, дата загрузки, размеры и SHA-256. Загруженные исходники сохранены в `images/sources/official/`. У основных портретов убраны прозрачные поля и тонкая рамка исходного изображения; прямоугольник `extract` указан в манифесте. Остальные фотографии сохраняют исходные пропорции. Мобильное кадрирование постера записано как `mobileExtract`; оно оставляет голову Элли целиком. Содержимое кадров не перерисовывается.

Это неофициальный учебный фан-проект. Официальные изображения не являются работой автора сайта; указание источника не является отдельной лицензией на игровые материалы. Прежние файлы с неподтверждённым происхождением исключены из сборки и текущей версии репозитория; локальные копии и история Git сохранены.

## Иконки и шрифты

| Материал | Источник | Сохранённые условия |
| --- | --- | --- |
| Значок GitHub | [Primer Octicons: mark-github-16](https://github.com/primer/octicons/blob/main/icons/mark-github-16.svg) | MIT, `images/Icons/LICENSE-octicons.txt` |
| Значок Telegram | [Simple Icons: Telegram](https://github.com/simple-icons/simple-icons/blob/develop/icons/telegram.svg) | CC0, `images/Icons/LICENSE-simple-icons.txt` |
| Favicon TLOU | SVG-монограмма, созданная для сайта совместно с Codex | Отдельный загруженный игровой арт не используется |
| Roboto | Локальный шрифт проекта | `fonts/Roboto/LICENSE.txt` |
| Oswald | Локальный шрифт проекта | `fonts/Oswald/OFL.txt` |
| The Last Of Us | FontGet.com | `fonts/the-last-of-us/LICENSE.md`, `README.md` |

Условия иконок и шрифтов включаются в `dist` вместе с используемыми файлами. Товарные знаки остаются обозначениями соответствующих сервисов и игры.
