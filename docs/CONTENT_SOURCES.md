# Источники материалов

Обновлено 13 декабря 2026 года после уточнения авторства изображений персонажей.

## Тексты и реализация

Тексты главной страницы и описания персонажей написал TechByteSo. Основная HTML/CSS/JavaScript-реализация и визуальные идеи также принадлежат автору проекта. Участие ИИ описано в [README](../README.md#личный-вклад).

## Собственные скриншоты

Автор подтвердил, что **все 15 кадров галереи и все 11 изображений персонажей сняты им самостоятельно в игре**. Оригиналы галереи: `images/Gallery/fallback/1.png`–`15.png`. Оригиналы персонажей: `images/characters/fallback/Joel1.png`–`Joel5.png`, `Ellie1.png`–`Ellie4.png`, `Tommy1.png`–`Tommy2.png`. Оптимизированные копии находятся в `images/optimized/gallery/` и `images/optimized/characters/`.

Автор снимков — TechByteSo; игровой мир, персонажи и бренд — материалы Sony Interactive Entertainment / Naughty Dog. Изображения персонажей были ошибочно заменены при подготовке проекта; восстановлены все 11 авторских исходников. Генератор использует именно эти PNG, без замены изображений и перерисовки содержимого. Их контрольные суммы записаны в разделе `characters` манифеста источников.

## Официальные изображения PlayStation

Официальные материалы используются для постера, фона и двух иллюстраций главной:

- [Discover The Last of Us — PlayStation](https://www.playstation.com/en-us/the-last-of-us/).
- [The Last of Us Part I — PlayStation](https://www.playstation.com/en-us/games/the-last-of-us-part-i/).
- [The Last of Us Part I for PC — PlayStation](https://www.playstation.com/en-us/games/the-last-of-us-part-i/pc/).

| Материал | Ключи оптимизированных копий | Источник |
| --- | --- | --- |
| Иллюстрация сюжета: поездка верхом на закате | `index/story` | The Last of Us Part I |
| Иллюстрация геймплея: Джоэл отбивается от нападающего | `index/gameplay` | The Last of Us Part I for PC |
| Полный постер без логотипа и его мобильный вариант | `background/intro`, `background/intro-mobile` | Discover The Last of Us |
| Тёмный лесной фон | `background/texture` | Discover The Last of Us |

В [манифесте источников](../images/sources/manifest.json) для четырёх официальных файлов записаны точная ссылка на изображение, исходная страница, дата загрузки, размеры и SHA-256. Загруженные исходники сохранены в `images/sources/official/`. Кадрирование постера записано как `extract` и `mobileExtract`: центр композиции — голова Элли. Содержимое кадров не перерисовывается.

Это неофициальный учебный фан-проект. Официальные изображения не являются работой автора сайта; указание источника не является отдельной лицензией на игровые материалы. Прежние изображения главной с неподтверждённым происхождением исключены из сборки; их локальные копии и история Git сохранены. Собственные изображения персонажей восстановлены в репозитории и используются на сайте.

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
