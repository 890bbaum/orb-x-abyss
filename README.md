# ORB × ABYSS · 0.2.0

**Fate & Fortune** is a single-player action roguelite built on The Foundation. Defend the Eclipse Court for nine waves, then break the Abyss King's crown. Each level gives automatic growth and a choice of hidden rewards. A well-aimed bank shot can hit several enemies on the way back.

## Start playing

Open **dist/ORB-x-ABYSS-0.2.html** in a recent desktop browser with JavaScript enabled. The downloadable archive includes this self-contained build with all art, sound and fonts. A file previewer may block JavaScript. For mobile play, serve the contents of `dist` over HTTP and open the server address in your browser.

Choose **Start Run** or use **Character Selection** to select a hero and optionally enter a decimal seed. Leave the field empty for a new random seed each run. A complete run takes roughly 15–17 minutes of combat in our automated tests, plus any time spent on decisions.

| Hero          | Starting orb | How to play                                                                                                            |
| ------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| The Orbkeeper | Arcane       | Catch returns on the cyan rail. Your two Echo side shots each deal 52% damage.                                         |
| The Gambler   | Light        | Use 18 starting Luck and an additional reveal to find stronger rewards. Light enhances critical hits.                  |
| The Berserker | Blood        | Trade defense for fast volleys. Below 40% HP your base shot damage increases by 38%. Blood heals on a shared cooldown. |

| Action                  | Controls                                                      |
| ----------------------- | ------------------------------------------------------------- |
| Move                    | A / D or left / right arrows                                  |
| Aim                     | Mouse or Q / E, W centers the aim                             |
| Fire manually           | Hold left click or Space                                      |
| Switch automatic fire   | F or the HUD button                                           |
| Open inventory          | I or select an unlocked slot                                  |
| Reveal a reward         | Click the back or press 1 through 5, plus 6 for an extra card |
| Choose a reward         | Select the button on a revealed card                          |
| Pause and resume        | Esc or P                                                      |
| Switch spread and focus | HUD or Pause → Attributes & pattern                           |
| Toggle diagnostics      | Backquote or Settings                                         |

On touchscreens hold the movement arrows and drag across the field to aim. Automatic fire starts enabled. Audio starts after interaction. Adjust music and effects independently, reduce screen motion or particles, hide damage numbers and speed up reward animations in Settings.

### Survive the descent

- Line up with three returning primary shots to split the next volley. Use Spread against groups and Focus against the King. Dodge telegraphed arrows and leave marked lanes before they detonate.
- XP travels to you. Every level rolls permanent growth for this run, then pauses play for five pre-generated cards. Reveal up to three and keep one. You can decide early. Open **Odds & rules** to inspect your chances and tools.
- An orb's frame, quality and level belong to that instance. The card frame describes the reward. A higher-tier new-orb card adds gold even when its orb is Common.
- Spend gold on rerolls after using the two free charges. Vision shows a category. Banish replaces one revealed reward and removes its key from future rolls. Extra Card, Extra Reveal and Double Pick affect the current selection.
- Three slots open immediately. Unlock up to ten through levels or rewards. A duplicate can raise a matching orb by one level or occupy its own slot. At capacity, compare candidates, confirm a replacement or take gold. An orb at level five reads MAX.
- Open **Orb Compendium → Practice with all orbs** to test combinations without changing records. Choose an open slot, select an orb and equip it. Confirm any replacement.

### Saves

Use the same browser profile and hosted origin for continuity. Version 0.2 reads prior Foundation totals and preferences and writes a separate schema-2 save. Browsers can isolate local files by path, so a newly downloaded HTML file may not see an older file's storage. Discoveries persist during regular play. Completed runs update records on victory or defeat. Closing the page ends an unfinished run. There is no cloud sync or mid-run restore.

## Build and verify

Use Node.js 22.12 or newer and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To test, compile and serve production files run

```sh
npm test
npm run build
npm run preview
```

The build type-checks the source, bundles a hosted entry point at `dist/index.html` with `dist/assets` and produces the standalone HTML. Deploy the entire hosted directory together. The repository excludes generated output. The release ZIP includes it.

Browser checks require Chromium. Install it via `npx playwright-core install chromium` or set the `CHROMIUM` environment variable to an existing executable. After building, run

```sh
npm run playtest
npm run bench
node scripts/simulate.mjs
```

For the additional wave-nine measurement, set `DENSE=1` when launching the browser checks. Set `SCREENSHOTS=1` to capture review frames under `.playtest`. See the [QA report](docs/PLAYTEST.md) for reproduction details, hardware, measured performance and known limitations.

## Project guide

- [Changelog](CHANGELOG.md)
- [Design and module boundaries](docs/ARCHITECTURE.md)
- [Progression math and balance tables](docs/PROGRESSION.md)
- [Artwork, audio and font credits](assets/README.md)
- [Recommended 0.3 work](docs/ROADMAP.md)
