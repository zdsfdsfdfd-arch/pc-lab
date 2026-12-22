# PC Lab

Тренажёр сборки компьютера на Three.js с русским интерфейсом. Выберите детали, рассмотрите их на столе и соберите ПК вручную. Тренажёр позволяет поставить несовместимые компоненты, а после пробного запуска объясняет, где возникнет проблема.

[Открыть мастерскую в браузере](https://zdsfdsfdfd-arch.github.io/pc-lab/) · [Скачать готовую версию](https://github.com/zdsfdsfdfd-arch/pc-lab/releases/latest) · [Инструкция](GUIDE.txt) · [Авторы моделей](CREDITS.txt)

![Стол с комплектующими до сборки](docs/workshop.png)

## Как начать

- Для запуска без установки откройте [сайт PC Lab](https://zdsfdsfdfd-arch.github.io/pc-lab/). Браузеру нужна поддержка WebGL 2. Сайт загружает файлы GLB по запросу.
- В Windows распакуйте весь архив и откройте **PC-Lab.exe**. Для запуска требуется WebView2 и поддержка WebGL 2. Оставьте папку Runtime и HTML-файл рядом с программой.
- Для запуска в браузере скачайте **PC-Lab.html** и откройте локально. Встроенный каталог работает без подключения к интернету. Ссылки и фотографии DNS требуют сети. Приложение для Windows поддерживает обновление каталога.
- Нажмите на компонент справа или на столе. Кнопка **На стол** меняет выбранную деталь. **Примерка** показывает, как комплект будет выглядеть внутри корпуса. **Монтаж** открывает упражнение для одной детали.
- Нажмите **Начать сборку** для полного прохождения. Перетаскивайте детали, затягивайте винты, наносите пасту и подключайте провода. После ручной сборки станет доступен **Пробный запуск**. Если пропустить подключение, итоговый отчёт укажет, что нужно исправить. Замена комплектующей сбрасывает готовность. Сохранения браузера и приложения хранятся отдельно.

## Подбор по совместимости

Переключатель **Только совместимые** включён при первом запуске. Если выбрать корпус, программа отфильтрует охлаждение, платы и другие детали. Если начать с СЖО, она покажет корпуса с подходящим креплением. Фильтр учитывает уже выбранные компоненты и применяется до группировки моделей. Подход напоминает [подбор товаров в DNS](https://club.dns-shop.ru/digest/148828-konfigurator-sborki-komputera-vernulsya-na-otdelnuu-stranitsu-na/). Правила PC Lab работают локально и могут отличаться от результатов DNS.

![Переднее крепление 360-мм радиатора](docs/compatibility.png)

Откройте проверку над списком деталей, чтобы увидеть ограничения и подобрать замену. Для просмотра всего каталога выключите переключатель. В таком режиме можно проверить ошибки электрической совместимости при пробном запуске. Установке явно не помещающихся деталей тренажёр препятствует и в этом режиме.

Проверяются сокет и крепления охлаждения, тип и количество модулей памяти, размеры платы и корпуса, высота кулера, формат БП и рекомендуемая мощность для видеокарты, длина карты и место под СЖО. У части моделей известны только некоторые характеристики. При отсутствии точных размеров используются оценки, отдельно указываются параметры для ручной проверки.

В тренажёре доступны верхнее и переднее крепления радиатора. Для 105 из 2 035 корпусов заданы правила по этим панелям. Без сведений о креплении установка СЖО не разрешается. Габариты корпуса, форм-фактор и число вентиляторов сами по себе не гарантируют, что радиатор поместится. Боковое и нижнее крепления пока не моделируются. Если для установки подходит только одна из двух панелей, она выбирается автоматически. Учитывается доступное пространство для видеокарты, а при известном ограничении толщины — радиатор с вентиляторами расчётной толщиной 25 мм.

Дополнительные спецификации корпусов для проверки креплений и размеров — [A4-H2O](https://lian-li.com/product/a4h2o/), [A3-mATX](https://lian-li.com/product/a3-matx/), [CH160 PLUS](https://deepcool.com/products/Cases/CH160-PLUS-Portable-M-ATX-Compact-Case/2025/21475.shtml), [CH160 Mesh](https://global.deepcool.com/products/Cases/CH160-Mesh-Portable-High-Airflow-mini-ITX-Case/2024/19462.shtml), [CH170 Digital](https://deepcool.com/products/Cases/CH170-DIGITAL-M-ITX-Case-with-Screen/2024/18891.shtml), [CH170 Plus](https://www.deepcool.com/products/Cases/CH170-PLUS-Vertical-M-ATX-Compact-Case/2025/21494.shtml), [TR100](https://thermaltake.com/products/tr100-mini-tower-chassis), [Z20](https://www.jonsbo.com/en/products/Z20Black.html), [D31](https://www.jonsbo.com/en/products/D31meshfupingbanBlack.html), [D41](https://www.jonsbo.com/Upfiles/down/D41_User%E2%80%99s_Manual.pdf#page=3), [AP201](https://www.asus.com/motherboards-components/cases/prime/asus-prime-ap201-tempered-glass-microatx-case/techspec/), [O11 Air Mini](https://lian-li.com/product/o11-air-mini/), [O11 Vision Compact](https://lian-li.com/product/o11-vision-compact/), [CH260](https://www.deepcool.com/download/pdf/CH260_Series.pdf#page=3), [H5 Flow 2024](https://support.nzxt.com/hc/en-us/articles/47060012674203-What-radiator-sizes-does-the-H5-Flow-2024-support), [LANCOOL 207](https://lian-li.com/product/lancool-207/), [LANCOOL 215](https://lian-li.com/product/lancool-215/), [LANCOOL 216](https://lian-li.com/product/lancool-216/), [LANCOOL III](https://lian-li.com/product/lancool-iii/).

## Размеры и осмотр

На столе детали разложены в общем масштабе. Радиатор СЖО лежит вентиляторами вверх, помпа и шланги находятся рядом. Щёлкните по детали и потяните мышью, чтобы рассмотреть её с разных сторон. В каталоге над названием показаны размеры. Значок **≈** обозначает оценку по форм-фактору и серии. У плат и M.2 приведены длины сторон, у памяти указан размер одной планки.

![Видеокарта в режиме осмотра](docs/graphics.png)

Вентиляторы видеокарт, решётки блоков питания, разъёмы, контакты и рёбра радиаторов построены в 3D. Для 546 видеокарт использована разметка снимков DNS, для 549 накопителей M.2 получен форм-фактор. Форма охладителя и расположение микросхем могут отличаться от конкретной ревизии. Файлы `src/hardware.json` и `src/hardware.js` содержат признаки товаров и правила расчёта габаритов, `src/mechanics.js` строит детали для осмотра и монтажа.

## Выбор модели

![Отбор корпусов по фотографиям](docs/catalog.png)

Во встроенном каталоге 9 839 товаров. Кнопки над списком отбирают исполнения до группировки по модели. В том же списке можно поменять порядок выдачи, выбрать бренд и уточнить характеристики.

| Детализация | Корпуса | СЖО | Другие детали |
| --- | ---: | ---: | ---: |
| Готовые 3D | 81 | 39 | 73 |
| По фото | 1 954 | 739 | 513 |
| Упрощённые | 0 | 0 | 6 440 |

**Готовые 3D** включают товары с отдельным профилем конструкции или привязанным GLB. Для категории **По фото** программа использует сохранённые признаки видимых панелей, вентиляторов или помпы и данные о конкретном товаре. **Упрощённые** опираются на общие формы и характеристики. Это учебные модели. Скрытая геометрия, число и расположение кнопок, точные размеры и крепёж могут отличаться от изделия.

Для 2 034 корпусов и всех 778 СЖО обработаны изображения DNS. Для Thermaltake Stage 450 использована документация производителя. Результаты анализа хранятся в `src/measurements.json`. В каталоге и при монтаже используется один профиль. Часть корпусов в учебной сцене масштабируется, чтобы с ними было удобно работать. Перед реальной установкой сверьте размеры и зазоры с руководством к изделию.

## Установка охлаждения

![Водоблок и радиатор СЖО](docs/water-cooling.png)

В режиме примерки выберите переднее или верхнее расположение радиатора. При ручном монтаже закрепите каждую секцию четырьмя винтами. Подсказки показывают места крепления и порядок операций. Показания дисплеев условные. В упражнении одна процессорная площадка. Набор проводов передней панели зависит от разъёмов выбранного корпуса. Несовместимые детали можно установить, чтобы разобрать ошибки при пробном запуске.

Данные о ценах на сайте относятся к дате, указанной в карточке. Обновление из DNS доступно в приложении для Windows. Доступность товаров и цены зависят от региона.

## Сборка из исходников

Нужны современная версия Node.js и npm. Выполните из корня репозитория

```sh
npm ci
npm run build
npm test
```

Откройте `dist/PC-Lab.html`. Для размещения на статическом хостинге используйте содержимое `dist/site` целиком, включая папку `meshes`. Команда `npm run test:ui` запускает проверку в установленном Chrome через Playwright. Для Microsoft Edge задайте `PC_LAB_CHROME=msedge`. Переменная `PC_LAB_URL` позволяет прогнать тот же сценарий на опубликованном сайте.

Чтобы дополнительно собрать оболочку Windows x64, запустите `.\host\build.ps1` в PowerShell после сборки HTML. Скрипт получает WebView2 SDK из NuGet и вызывает компилятор .NET Framework. Файлы программы появятся в папке `dist`.

## Источники

Данные товаров и цены взяты из [DNS](https://www.dns-shop.ru/) и [PCstonks](https://pcstonks.com/catalog/). Точные параметры A4-H2O опубликованы на [сайте LIAN LI](https://lian-li.com/product/a4h2o/). Ссылки на авторов и условия использования десяти сторонних моделей приведены в [CREDITS.txt](CREDITS.txt). Названия и товарные знаки принадлежат их правообладателям.

Использованы фотографии и описания из разделов [корпусов DNS](https://www.dns-shop.ru/catalog/17a89c5616404e77/korpusa/) и [жидкостного охлаждения DNS](https://www.dns-shop.ru/catalog/17a9cc9816404e77/sistemy-zidkostnogo-ohlazdenia/). Среди руководств и спецификаций производителей

- [DeepCool CC560 ARGB V2](https://www.deepcool.com/products/Cases/fulltowercases/CC560-ARGB-V2-Mid-Tower-Airflow-Case/2023/17786.shtml), [CH360](https://global.deepcool.com/products/Cases/CH360-New-Generation-of-Airflow-M-ATX-Case/2023/17713.shtml) и [LE360 V2](https://www.deepcool.com/products/Cooling/cpuliquidcoolers/LE360-V2-Liquid-CPU-Cooler-1851-1700-AM5/2025/20138.shtml)
- [Thermaltake Stage 450](https://thermaltake.com/en-tw/products/stage-450-tg-argb-mid-tower-chassis), [Phanteks Enthoo Pro II](https://phanteks.com/product/enthoo-pro-2-tg/), [Server Edition](https://phanteks.com/product/enthoo-pro-2-server-edition-tg/) и [NZXT H9 Flow](https://support.nzxt.com/hc/en-us/articles/37159688790171-H9-Flow-2025-Specs)
- [ARCTIC Liquid Freezer III](https://www.arctic.de/en/Liquid-Freezer-III-360), [PCCooler LR](https://www.pccooler.com/news/34), [TRYX Stage](https://www.tryx.com/en/products/cooling/stage/stage/white-360) и [Xilence XC998](https://www.xilence.net/de/water-coolers/261)

Дополнительные характеристики и фотографии взяты из разделов DNS для [видеокарт](https://www.dns-shop.ru/catalog/17a89aab16404e77/videokarty/), [материнских плат](https://www.dns-shop.ru/catalog/17a89a0416404e77/materinskie-platy/), [накопителей M.2](https://www.dns-shop.ru/catalog/dd58148920724e77/ssd-m2-nakopiteli/), [блоков питания](https://www.dns-shop.ru/catalog/17a89c2216404e77/bloki-pitania/) и [процессорных кулеров](https://www.dns-shop.ru/catalog/17a9cc2d16404e77/kulery-dla-processorov/).

Для части профилей использованы размеры из спецификаций производителей, в том числе [Palit RTX 5060 Dual](https://www.palit.com/palit/vgapro.php?id=5565&lang=en&pn=NE75060S19P1-GB2063D&tab=sp), [Gigabyte RTX 5050 Windforce](https://www.gigabyte.com/Graphics-Card/GV-N5050WF2OC-8GD/sp), [MSI B650 Gaming Plus WiFi](https://us.msi.com/Motherboard/B650-GAMING-PLUS-WIFI/Specification), [MSI MAG A650BN](https://www.msi.com/Power-Supply/MAG-A650BN/Specification), [Intel Core i5-12400F](https://www.intel.com/content/www/us/en/products/sku/134587/intel-core-i512400f-processor-18m-cache-up-to-4-40-ghz/specifications.html?wapkw=Intel+Core+i5-12400F), [XPG Lancer Blade RGB](https://www.xpg.com/us/xpg/dram-modules-lancer-blade-rgb-ddr5?tab=spec), [Kingston NV3](https://www.kingston.com/datasheets/snv3s_en.pdf#page=1), [DeepCool AG400 BK ARGB](https://global.deepcool.com/products/Cooling/cpuaircoolers/AG400-BK-ARGB-120mm-CPU-Cooler-1851-1700-AM5/2022/16085.shtml) и [AK400 WH](https://www.deepcool.com/products/Cooling/cpuaircoolers/AK400-WH-Performance-CPU-Cooler-White-1700-AM5/2021/15223.shtml).

## История проекта

История версии 1.0 разбита на 12 тематических этапов. Даты с 10 по 21 декабря 2026 года заданы вручную при подготовке репозитория. Они обозначают порядок этапов. Фактическое время разработки и дата публикации отличаются.
