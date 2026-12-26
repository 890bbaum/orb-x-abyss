# ORB × ABYSS · 0.1.0

**The Foundation** is a single-player action roguelite set in the Eclipse Court. You command the Orbkeeper. Break nine advancing formations, then defeat the two-phase Abyss King in wave ten.

## Play

Open `dist/ORB-x-ABYSS-0.1.html` in a recent desktop browser. The standalone release includes the art, fonts, sound and code. Use a standard browser window with JavaScript enabled. A file previewer may show a blank page. On mobile, serving the production build over HTTP is more reliable.

Choose **Start Run** to begin with Arcane. All equipped orbs fire together. Aim at a pack's flank to bounce between targets. Slide the cyan rail beneath returning shots. Every three catches turn your next volley into a three-way Echo. Each extra stream deals 52% of the normal projectile's damage, rounded up.

Enemies damage you by touching the mage or breaching the lower wall. Leave a red lane before its circle closes. Dashed red paths show where a volley will travel. Collecting XP is automatic. Defeating a wave restores up to 8 HP, or up to 32 before the boss. The run clock stops during choices, menus and the final collapse.

| Action | Controls |
| --- | --- |
| Move | A / D, left / right arrows |
| Aim | Mouse, Q / E to turn, W to reset |
| Manual fire | Left click or Space, hold to repeat |
| Toggle automatic fire | F or the HUD button |
| Inventory | I or click an open slot |
| Level-up choice | Click or 1 / 2 / 3 |
| Pause and resume | Esc or P |
| Performance overlay | Backquote or Settings |

On touch devices, drag over the arena to aim. Hold the arrows below the field to move. Automatic fire starts enabled. Sound begins after an interaction.

## Try different builds

Use **Orb Compendium → Practice with all orbs**. Select one of the first three slots, inspect an orb and press Equip. Select another slot to repeat. Picking an orb already in a different slot swaps them. Practice does not affect records. In a normal run, choosing an orb at level-up fills the first free slot or adds it to the available set for manual swapping. The other seven slots are locked for this release.

| Orb | Base damage | Speed | Rebounds | Trait |
| --- | ---: | ---: | ---: | --- |
| Arcane | 10 | 540 | 8 | Long rebound budget |
| Fire | 10 | 510 | 5 | Four half-second burn ticks, refreshed on impact |
| Ice | 9 | 550 | 6 | Halves advance for 2.5 seconds, except the King |
| Lightning | 9 | 745 | 5 | Chains to one neighbor within 164 units |
| Stone | 16 | 410 | 4 | Large hit radius, high damage and push |

Statistics track finished normal runs in browser local storage. Abandoning a run discards its state. This build uses its own save key and does not migrate or overwrite records from other versions. Use a consistent hosted origin for long-term saves.

## Develop and verify

Use Node.js 22.12 or later and npm. From this directory run the following commands.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. After editing, run the checks and build.

```sh
npm test
npm run build
npm run preview
```

The build produces a hosted entry point at `dist/index.html` with its `assets` directory and a separate standalone HTML file. The source checkout generates both with the build command. The downloadable release archive also contains prebuilt output.

For browser QA, install a Chromium binary with `npx playwright-core install chromium` or set the CHROMIUM environment variable to an existing executable. Run these commands after building.

```sh
npm run playtest
npm run bench
```

Set SCREENSHOTS=1 to keep QA captures locally under .playtest. Set PHYSICS_ONLY=1 for the simulation benchmark without a browser. On Windows PowerShell, an example setting is `$env:CHROMIUM = 'C:\Program Files\Google\Chrome\Application\chrome.exe'`.

## Project notes

- [Systems and extension points](docs/ARCHITECTURE.md)
- [Playtest, performance and known issues](docs/PLAYTEST.md)
- [Version history](CHANGELOG.md)
- [Recommended 0.2 plan](docs/ROADMAP.md)
- [Artwork and audio](assets/README.md)

The Foundation is a standalone 0.1 branch. The existing main branch is a separate, later project line. Keep releases and save formats independent unless deliberately porting a change.
