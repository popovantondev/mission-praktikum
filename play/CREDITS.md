# Credits

Лицензии с условиями (CC BY-SA «му») — см. `LICENSES.md`.

Звук: большая часть звуков и вся музыка синтезируются в браузере через Web Audio API (`audio.js`). Внешние записи — только коровье «му» (Wikimedia Commons, CC BY-SA) и пение птиц (Wikimedia Commons, CC0); источники, авторы и лицензии — в `assets/audio/CREDITS.md`.

- Коровье «му»: «Single Cow Moo» — MichaeltheFox8621, CC BY-SA 4.0; «Mudchute cow 1» — Secretlondon, CC BY-SA 3.0.
- Финиш: «Magic Spell SFX» (трек 4) — jaggedstone, CC0 1.0 (https://opengameart.org/content/magic-spell-sfx). Звуки чекпоинта — собственный синтез.
- Пение птиц: «Fringilla coelebs singing in Norfolk, England» — Adam Clark, CC0 1.0 (https://commons.wikimedia.org/wiki/File:Fringilla_coelebs_singing_in_Norfolk,_England.ogg); «Common blackbird singing denoised» — tinga, CC0 1.0 (https://commons.wikimedia.org/wiki/File:Common_blackbird_singing_denoised.flac).

Графика: движок Babylon.js (лицензия — `vendor/license.md`), панорама и фон — собственные материалы проекта.
- Planks012 (настил x≈60, мостик 140–152): «Planks012_1K-JPG» — ambientCG, CC0 1.0 (https://ambientcg.com/view?id=Planks012).

## play13 (01.12.2026): овца V4 и корова R8
- `assets/sheep_v4/*`, `assets/cow_r8/*` — слои и кадры, нарисованные в ChatGPT по заданию Антона (его собственные материалы проекта, свободное использование в игре). Овца: прежние слои V4 с приглушённым цветом и вычищенной дугой (`tests/build_sheep_play13.py`, исходники — `art_src/sheep_v4_play13/`). Корова: кадры Cow_V4_R8 (цикл «стоит, жуёт, моргает», `tests/build_cow_r8.py`).
- Звук ударов по доскам — синтез Web Audio в `audio.js` (моды по образцу `wood_hit_5`, CC0 agaisgsbs, самого файла в игре нет).

## play14 (01.12.2026)
- «Му» коров (п.7) — прежние записи cow3/cow4 (CC BY-SA, см. выше и `assets/audio/CREDITS.md`); новых внешних файлов нет. Редкие кандидаты звука раскрутки (`_draft_sounds/spin/`) — собственный синтез numpy, лицензия не нужна.

## play16 (01.12.2026)
- Блеяние овцы у финиша: `assets/audio/sheep_bleat.m4a` / `.ogg` — второе «бээ» (5,2–7,5 с) из «Sheep bleating.ogg» (https://commons.wikimedia.org/wiki/File:Sheep_bleating.ogg), автор earthcalling (PDSounds), Public domain. Нарезка и обработка — `_draft_sounds/sheep/README.md` (вариант B, выбор Антона).
- Раскрутка по Shift: `assets/audio/spin_bc.m4a` — вариант «tail2» (`_draft_sounds/spin/spin_BC_mix_tail2.m4a`), собственный синтез numpy, лицензия не нужна.
