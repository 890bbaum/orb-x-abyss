# Art and sound sources

The court, landscape and six Foundation sprites use the supplied original artwork. The later reference images show the same compositions. The original sprite PNG already contained an alpha mask. Each sprite was extracted directly into a lossless transparent WebP without color keying. This preserves opaque whites, bright details and outlines.

| Source                              | Prepared asset     | Size        |
| ----------------------------------- | ------------------ | ----------- |
| Eclipse Over the Abyssal Castle.png | world/eclipse.webp | 1672 × 941  |
| Midnight arcane fortress arena.png  | world/court.webp   | 1086 × 1448 |

The two backgrounds were encoded at WebP quality 94 at their native dimensions. The menu uses cover cropping. The battlefield always retains its 3:4 ratio. The logical playfield is 600 × 800, with collisions aligned to the inner edge of the stone border.

## Six fantasy roguelite pixel sprites.png

The sheet measured 1536 × 1024. The following regions use a top-left origin and include a narrow transparent margin.

| File in sprites/ | Role            | Left | Top | Width | Height |
| ---------------- | --------------- | ---: | --: | ----: | -----: |
| keeper.webp      | The Orbkeeper   |   26 |  52 |   451 |    389 |
| imp.webp         | Abyss Imp       |  574 |  52 |   347 |    395 |
| eye.webp         | Crimson Watcher |  994 |  81 |   520 |    300 |
| ranger.webp      | Bone Ranger     |   50 | 530 |   394 |    433 |
| guardian.webp    | Iron Guardian   |  540 | 524 |   410 |    439 |
| king.webp        | The Abyss King  | 1000 | 460 |   501 |    515 |

Sprite heights are assigned in logical pixels at runtime and proportional widths come from the source image. Rendering caches scaled sprites and white silhouettes. The title mark, orb symbols, UI icons, lighting and impact effects are drawn specifically for this build.

## Fate & Fortune artwork

The new `sprites/gambler.webp` and `sprites/berserker.webp` are original generated illustrations with transparent backgrounds, prepared for both portraits and combat. The Gambler wears purple and gold with a feathered hat and playing cards. The Berserker carries a flaming axe and wears red armor. Each image is 480 × 480. Neither uses an enemy as a playable character. The six Foundation sprites, two environments and audio have been retained. The twenty orb sigils are defined in `src/view/art.ts`. The card engraving is an inline vector drawing in `src/view/fate.ts`.

## Audio and typography

Nightfall is a generated original instrumental for the Eclipse Court. A 54-second source was crossfaded by two seconds, then encoded as a 52-second stereo MP3. The runtime synthesizes short effects through Web Audio. No commercial game recordings are included.

The local Cinzel and Barlow subsets come from Fontsource. The OFL notices are in docs/OFL-Cinzel.txt and docs/OFL-Barlow.txt. Confirm distribution rights to the supplied art and audio before commercial release.
