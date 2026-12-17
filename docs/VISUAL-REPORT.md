# Визуальная проверка

Дата: 2026-12-17T19:31:36.022Z. Chrome + Playwright, pixelmatch threshold 0.15.

| Маршрут | Desktop 1440×1000 | Tablet 768×1024 | Mobile 390×844 |
|---|---:|---:|---:|
| / | 3.247% | 3.358% | 3.511% |
| /reviews/ | 0% | 0% | 0% |
| /resources/ | 0% | 0% | 0% |
| /builders/ | 0% | 0% | 0% |
| /lv/dati/ | 0% | 0% | 0% |
| /lv/ | 3.928% | 3.698% | 2.589% |

Статичный hero английской главной выше карусели: desktop: 0% (высота 597 px); tablet: 0% (высота 466 px); mobile: 0% (высота 489 px).

В таблице указана доля пикселей viewport, которые алгоритм считает различающимися при выбранном пороге. 0% не означает побайтовое равенство изображений или проверку всех состояний страницы.

Четыре внутренних страницы совпали в измеряемом viewport на всех размерах. Оставшееся расхождение главных связано главным образом с движущейся каруселью, её динамическим масштабированием карточек и исправленными upstream ресурсами. CSS-анимации и transform дорожки фиксируются в обеих страницах; per-card JS scale всё ещё зависит от времени.

Для главной сохранены также full-page снимки. Внешние видеоплееры и реальная запись на встречи намеренно заменены локальными вариантами и не заявляются одинаковыми с оригиналом.

Подробные bounding boxes, computed H1, Sources и Network: [visual-report.json](visual-report.json).

## Сравнение

| Эталон | Локальная копия | Разница |
|---|---|---|
| [/ desktop](../screenshots/reference-home-desktop.png) | [Копия](../screenshots/original-home-desktop.png) | [Diff](../screenshots/diff-home-desktop.png) |
| [/reviews/ desktop](../screenshots/reference-reviews-desktop.png) | [Копия](../screenshots/original-reviews-desktop.png) | [Diff](../screenshots/diff-reviews-desktop.png) |
| [/resources/ desktop](../screenshots/reference-resources-desktop.png) | [Копия](../screenshots/original-resources-desktop.png) | [Diff](../screenshots/diff-resources-desktop.png) |
| [/builders/ desktop](../screenshots/reference-builders-desktop.png) | [Копия](../screenshots/original-builders-desktop.png) | [Diff](../screenshots/diff-builders-desktop.png) |
| [/lv/dati/ desktop](../screenshots/reference-lv-dati-desktop.png) | [Копия](../screenshots/original-lv-dati-desktop.png) | [Diff](../screenshots/diff-lv-dati-desktop.png) |
| [/lv/ desktop](../screenshots/reference-lv-desktop.png) | [Копия](../screenshots/original-lv-desktop.png) | [Diff](../screenshots/diff-lv-desktop.png) |
| [/ tablet](../screenshots/reference-home-tablet.png) | [Копия](../screenshots/original-home-tablet.png) | [Diff](../screenshots/diff-home-tablet.png) |
| [/reviews/ tablet](../screenshots/reference-reviews-tablet.png) | [Копия](../screenshots/original-reviews-tablet.png) | [Diff](../screenshots/diff-reviews-tablet.png) |
| [/resources/ tablet](../screenshots/reference-resources-tablet.png) | [Копия](../screenshots/original-resources-tablet.png) | [Diff](../screenshots/diff-resources-tablet.png) |
| [/builders/ tablet](../screenshots/reference-builders-tablet.png) | [Копия](../screenshots/original-builders-tablet.png) | [Diff](../screenshots/diff-builders-tablet.png) |
| [/lv/dati/ tablet](../screenshots/reference-lv-dati-tablet.png) | [Копия](../screenshots/original-lv-dati-tablet.png) | [Diff](../screenshots/diff-lv-dati-tablet.png) |
| [/lv/ tablet](../screenshots/reference-lv-tablet.png) | [Копия](../screenshots/original-lv-tablet.png) | [Diff](../screenshots/diff-lv-tablet.png) |
| [/ mobile](../screenshots/reference-home-mobile.png) | [Копия](../screenshots/original-home-mobile.png) | [Diff](../screenshots/diff-home-mobile.png) |
| [/reviews/ mobile](../screenshots/reference-reviews-mobile.png) | [Копия](../screenshots/original-reviews-mobile.png) | [Diff](../screenshots/diff-reviews-mobile.png) |
| [/resources/ mobile](../screenshots/reference-resources-mobile.png) | [Копия](../screenshots/original-resources-mobile.png) | [Diff](../screenshots/diff-resources-mobile.png) |
| [/builders/ mobile](../screenshots/reference-builders-mobile.png) | [Копия](../screenshots/original-builders-mobile.png) | [Diff](../screenshots/diff-builders-mobile.png) |
| [/lv/dati/ mobile](../screenshots/reference-lv-dati-mobile.png) | [Копия](../screenshots/original-lv-dati-mobile.png) | [Diff](../screenshots/diff-lv-dati-mobile.png) |
| [/lv/ mobile](../screenshots/reference-lv-mobile.png) | [Копия](../screenshots/original-lv-mobile.png) | [Diff](../screenshots/diff-lv-mobile.png) |

## Улучшенная версия

- [Growth Lab — desktop](../screenshots/improved-lab-desktop-dark.png)
- [Growth Lab — mobile](../screenshots/improved-lab-mobile-dark.png)
- [Светлая тема](../screenshots/improved-lab-desktop-light.png)
- [Подбор услуг](../screenshots/improved-match-desktop.png)
- [Кейсы](../screenshots/improved-cases-desktop.png)
- [Латышский интерфейс](../screenshots/improved-lab-lv-desktop.png)
