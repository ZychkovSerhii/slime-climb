# Арт гри

Уся графіка намальована кодом і лежить тут. Код гри знає лише ключі текстур (`slime`, `bat`…) і назви анімацій (`slime:idle`), тож будь-який спрайт можна перемалювати або замінити, не чіпаючи логіку.

| Що | Де |
|---|---|
| Кольори біому | `palette.js` |
| Спрайт: сітки кадрів, палітра, анімації | `sprites/<key>.js` (один файл — одна істота) |
| Список спрайтів | `sprites/index.js` |
| Фон біому | печера `backgrounds/slimeCave.js`, зима `backgrounds/winterNight.js` (параметри в `CFG`) |
| Зима: стіна `wallIce`, бурулька `icicle` (той самий розмір, що `wall`/`spike`), `elf` (на крильцях, кадри `fly1/fly2`), `candy`, `bear` (кадр `rear` — ричить), `penguin`, `santa`, `gift`, `snowflake` | `sprites/<key>.js` |
| Етап 10: `traitStar` (з етапу 11 — лише текстура-заглушка для `BearAura`; посилених ворогів позначає контур — копія спрайта, див. `systems/Outline.js`); сокира `axe` — кадри `hold`, `tier1…tier4` (вигляд за прокачками 0/3/6/9/12+); сердечко на стіні — той самий `heart`, що в HUD; ведмідь-міні-бос — той самий `bear` ×3 | `sprites/<key>.js` |
| Готові PNG замість намальованого | `png/<key>.png` |
| Зброя на слизакові: `axe`, `shotgun`, вени чакри `chakraVeins`, `staffAcid` (посох «Кислотного плювача», контент-18), його снаряд `acidBlob` і калюжа `acidPuddle` | `sprites/<key>.js`; розмах сокири малює `entities/WeaponView.js` |
| Аксесуари: окуляри `accNerd`…, ніс `accNose`, шарфи `accScarf*`, капелюхи `accFedora`, `accTopHat`, `accCap` (кадр `acc`; де сидять — `systems/Accessories.js`) | `sprites/glasses.js`, `sprites/wear.js` |
| Аксесуари на вуха (патч 2026-12-26): навушники `accPhonesBlack/White/Pink` (дуга спільна, міняються палітра й емблема), вуха `accElfEars` | `sprites/ears.js` |
| Клуб газу трофея «Сморід»: `gasPuff` (сірий, колір дає tint; рух — `game/loot/StenchGas.js`) | `sprites/gasPuff.js` |
| Рука Мерця-Велетня для удару по стіні: `zombieHand` (кадри `air`, `slam`; рух, пил і тріщини — `entities/ZombieHand.js`) | `sprites/zombieHand.js` |
| Бог із катсцени після пекла: `god` (кадри `calm`, `laugh`; сцена — `scenes/FinaleScene.js`) | `sprites/god.js` |
| Солом'яний капелюх `hat`, кірка льоду `frost` (поверх замороженого ворога, масштабується під його розмір) | `sprites/<key>.js` |
| Бос 2: `shkodko` (кадри `dance1/dance2/laugh/stun`), подарунок-бомба `giftBomb`, потяг `loco` і `wagon` (`sprites/train.js`; паровоз дивиться ліворуч) | `sprites/<key>.js` |
| Бамбук (етап 9): стіна `wallBamboo`, кілок `stake` (той самий розмір, що `wall`/`spike`), `ninja` (`idle/throw`), дим `smoke`, `shuriken`, `lantern` (`glow1/glow2/blink`) | `sprites/<key>.js` |
| Бос 3 «Слимак Коля»: `kolya` (`crawl1/crawl2/squeeze/breathe/eat`), малі слимаки `slug` (`biter1/2`, `spitter1/2`), крапля `slimeSpit`; трофеї `larva`, скін `slimeKolya` (як `slime`) | `sprites/<key>.js` |
| Скіни магазину: `skinAssassin`, `skinCommander`, `skinRaccoon`, `skinMurzik`, `skinBee`, `skinKozak`, `skinAstronaut` (той самий розмір і кадри `idle1/idle2/jump`, що в `slime`; ціни й назви — `BALANCE.meta.skins`) | `sprites/<key>.js` |
| Біом 5 «Трав'яні пагорби»: стіна `wallGrass`, колючий кущ `thornBush` (розмір як `wall`/`spike`), `hairySpider` (Волохань, згори, мордою праворуч), `archer` (`idle`/`draw`), `arrow`, `puffball` (`idle`/`swell`), `norytsia` (кріт: `dig`/`up1`/`up2`, контент-18), бос `zombie` (`walk1/walk2/raise`; малі мерці — той самий спрайт ×0,45), `hen`, гнила плоть `flesh`, тимчасове серце `heartRot` (розмір як `heart`), `sun`, `moon`; фон `bgGrass` (`backgrounds/grassHills.js`) | `sprites/<key>.js` |
| Пекло (біом 6): `kiptyukh` (Кіптюх, дим: `fly1`/`fly2`, контент-18) | `sprites/<key>.js` |
| HD-версії (апскейл ×2, `cell: 2`): спрайти й фони з тим самим `key`, перемикач «Графіка» в меню або `?hd=1` | `sprites_hd/`, `backgrounds_hd/`, логіка `artMode.js`; план — `docs/art-upscale/PLAN.md` |
| Іконки меню (патч 2026-12-21): `iconGear` (шестерня), `iconCup`, `iconBook`, `iconShop`, `iconMedal`, `iconCoin` — кадр `icon`, усі в одному файлі; монета — три варіанти (`COIN_SLIME`, `COIN_UP`, `COIN_STAR`), у грі той, що в `COIN` | `sprites/icons.js`, `sprites/coins.js` |
| Генерація текстур і анімацій у Phaser | `textures.js` (зазвичай не чіпати) |

## Перемалювати спрайт у коді

Відкрий `sprites/<key>.js`. Кадр — це масив рядків однакової довжини. Кожен символ означає колір із `palette` спрайта, а `.` — прозорість. Одна клітинка дорівнює `cell` пікселів (зазвичай 4).

- Сітка мусить влазити в полотно `w × h`. Якщо вона менша, її буде вирівняно по центру.
- **Не міняй `w` і `h`:** від них залежать хітбокси, а отже баланс.
- Анімація — це список назв кадрів і `fps`. Назви анімацій, які викликає код (`idle`, `jump`, `run`, `bite`, `fly`, `shoot`, `crawl`, `legs`), мусять лишитися.
- `outline(rows)` з `grid.js` автоматично додає темний контур.
- `npm test` ловить помилки: нерівні рядки, колір без палітри, сітку, що не влазить, анімацію з неіснуючим кадром.

## Замінити готовим малюнком (Aseprite, Piskel тощо)

1. Намалюй кадри одного спрайта в один рядок, зліва направо. Порядок кадрів — як у `frames` у файлі спрайта. Розмір кожного кадру — рівно `w × h` зі спрайта.
2. Збережи як `png/<key>.png`, наприклад `png/bat.png`: два кадри по 40×28, тобто файл 80×28.
3. Перезбери гру (`npm run build`). Збірка сама знайде файл, правити код не треба.

Якщо розмір файлу не збігається, гра попередить у консолі й візьме намальований кодом спрайт, тож гра не зламається.

Фон замінюється файлом `png/bg.png` (зима — `png/bgWinter.png`, бамбук — `png/bgBamboo.png`, туман уже в ньому: окремого шару немає, бо два прозорі шари на весь екран гальмували кадр) будь-якого розміру. Він тайлиться, тому краї мають стикуватися.

- Етап 6c: скін `slimeShkodko` («Я ШКОДЬКО», той самий розмір, що `slime`) і `sack` («Мішок Шкодька», кадри `sack`/`shake`) — `sprites/<key>.js`.
