# ORB × ABYSS 0.1 · Playtest and performance

26 December 2026 · The Foundation · Linux x86-64, Node 24.24.0, Chromium 143.0.7499.0, Playwright Core 1.58.2. The test machine reported an AMD EPYC 9V74 virtual CPU. Results describe this environment.

## Outcome

The production game reached victory and defeat in browser automation. The successful seeded run used all ten waves, 13 level choices, three equipped orbs, both phases of the King and all three boss telegraphs. The input driver used movement keys and pointer events and selected ordinary rewards. It made no health, damage, enemy or wave edits.

| Winning run | Observed value |
| --- | ---: |
| In-game duration | 08:30 |
| Level | 14 |
| Waves cleared | 10 |
| Remaining HP | 48 |
| Enemies slain | 488 |
| Damage dealt | 31,709 |
| Damage received | 52 |
| Projectile hits | 1,720 |
| Critical hits | 176 |
| Highest combo | 243 |
| Catches | 582 |
| Arcane / Lightning / Stone damage | 9,463 / 11,145 / 11,101 |

An idle run with firing disabled reached defeat in wave 1 at 00:51. A different automated attempt that fought back lost against the King at 08:41. These are individual observations. They do not predict a human player's win rate.

## Coverage

| Check | Evidence |
| --- | --- |
| TypeScript and production package | Strict typecheck, Vite build and single-file packaging succeeded. Embedded assets, local fonts and offline startup checked. |
| Deterministic systems | 23 Vitest cases passed across physics and run progression. They exercise high-speed impacts, corners, nearest target, overlapping contacts, piercing, lifetimes, invalid data, pooling, frame grouping, damage, orb effects, leveling, inventory, ranger warnings, Echo, saves and complete outcomes. |
| Movement and controls | Chromium opened the character sheet and started a run. With automatic fire off it verified no initial shots, then moved right, aimed left, fired manually and toggled automatic fire. |
| Inventory | Practice exposed all five orbs, seven slots stayed locked and replacement and simultaneous volleys worked. |
| Menus and persistence | Verified pause halted game time, resume, restart, return, settings surviving reload, recorded loss and win and statistics display. |
| Repeated runs | Twenty consecutive restart cycles reset time, shots, level, HP and scene. No long-duration heap profile was performed. |
| Browser simulation | The long-run test advances requestAnimationFrame in controlled 100 ms increments while running the production fixed-step loop. The timer reflects simulated combat time. Inputs use an opt-in detached snapshot. |
| Touch and resize | Checked synthetic touch aim and rightward movement on the HTTP preview. Arena and HUD bounds fit 320×568, 844×390, 1024×768, 1280×720 and 1920×1080. Also inspected 390×844, 1366×768 and 1440×900. |
| Sound | The hosted page decoded a 52-second MP3 and playback time advanced after interaction. The loop measured about −23.6 dB mean and −6.7 dB peak. Effects and mix still need human listening on speakers and headphones. |

## Frame pacing and load

In a real-time 1366×768 headless Chromium session, practice with three equipped orbs produced 421 animation frame intervals over 7.016 seconds, or 60.00 FPS. Median and 95th-percentile intervals were 16.7 ms. The sampled peak was 27 active orbs. This is a short browser frame-pacing sample, independent of the accelerated victory test.

The Node benchmark keeps 60 stationary circle targets, replenishes orbs, warms up for 300 samples and measures 1,800 samples per load. Each sample includes two 120 Hz physics steps, equivalent to the simulation work for one 60 Hz frame. It excludes drawing, audio, XP, enemy AI and DOM work.

| Active projectiles | Median | 95th percentile |
| ---: | ---: | ---: |
| 64 | 0.031 ms | 0.061 ms |
| 256 | 0.122 ms | 0.242 ms |
| 512 | 0.266 ms | 0.510 ms |

Performance varies with hardware, display density and browser scheduling. Use the backquote key during combat for live diagnostics. Reproduce the checks with the README commands.

## Fixes during the pass

- Increased wave duration and boss durability after initial simulations ended before eight minutes. Adjusted ranged wind-ups and the strength of Echo.
- Buffered short fire taps, separated damage labels, lowered boss hit flash, tightened the phone menu and dimmed the backdrop behind the HUD.
- Reworked the music loop to preserve the crossfade and raised the source level before encoding. Verified decoded playback and duration.
- Updated the automated pointer driver to sample the live arena after menu transitions. Screen position during a transition had produced different aims across runs.

## Known issues and limits

- No human playtest panel, physical iPhone, Safari, Firefox, controller, ultrawide monitor or extended memory soak has been tested. Full-load rendering at 512 projectiles has not been measured.
- The dotted line projects a central shot against the current positions. Moving enemies, side shots and later bounces can diverge from that preview. Enemy circles can overlap in dense formations.
- The portrait HUD condenses the loadout into an Orbs button. Open it to see all slots. A narrow, tall screen crops the landscape and can place the mage behind menu controls.
- Saves are local to the browser and origin. File URL storage behavior varies. Only settings and finished-run aggregates persist. No mid-run recovery or cloud sync.
- The 0.1 roster has one hero, one arena, three usable slots and basic face-up choices. Advanced card reveals, fusion, evolution, permanent power and additional worlds are future work.
