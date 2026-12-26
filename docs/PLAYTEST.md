# ORB × ABYSS 0.2.0 · Playtest and performance report

**Fate & Fortune · 26 December 2026**

All 49 automated tests passed. The production build and automated Chromium runs passed. All three heroes cleared the court under both ordinary and deliberately poor reward conditions. Simulated play and human play differ, especially in aiming accuracy and time taken to make decisions.

## Audit of the starting build

The starting point was The Foundation on the existing repository's `foundation-v0.1.0` line. Its source, art inventory, dependency lock, documentation, tests, projectile solver, enemy logic, saves and screens were reviewed before extension. The baseline passed 23 tests and a production build. An automated browser run cleared all ten waves in 510.0 combat seconds at level 14, with 488 kills and 48 HP remaining.

The baseline already had continuous projectile collision, a fixed step and bounded pools. It also had five fixed orb types, one hero, three open slots, face-up upgrades and aggregate records. A shared roll stream, fixed orb identities and a single upgrade screen were poor fits for staged rewards. The new implementation isolates random streams, gives every acquired orb a stable identity and queues earned levels. The original battlefield and six sprites remain in use.

## Environment and method

Linux x86_64 on an AMD EPYC 9V74 host, Node 24.24.0, Vitest 4.0.18, Vite 7.3.1 and headless Chromium 143.0.7499.0 via Playwright. Hardware scheduling and graphics acceleration in this environment may differ from a consumer desktop.

The production browser harness opened the self-contained HTML and exercised menu buttons, keyboard and pointer events. It reads snapshots through the opt-in telemetry query. Full runs advanced animation callbacks in controlled 100 ms increments while maintaining the simulation's 120 Hz step. The final pass additionally switched to actual browser frame timing for a wave-nine sample with the prior input held. No health, damage, enemy or inventory values were injected into those browser runs.

| Final browser pass, seed 1 | Outcome | Combat time | Level | Slots open | HP lost over run | Peak shots sampled by pilot |
| -------------------------- | ------- | ----------: | ----: | ---------: | ---------------: | --------------------------: |
| Orbkeeper                  | Victory |     15m 41s |    34 |         10 |               57 |                         254 |
| Gambler                    | Victory |     15m 42s |    33 |         10 |               69 |                         210 |
| Berserker                  | Victory |     15m 52s |    34 |         10 |               47 |                         192 |

Each run saw all four enemy types, the King, both boss phases, fans, rifts and summons. Each recorded 1,048 kills and 273,510 actual damage. The formation schedule and enemy HP budgets account for the similar totals. All three also cleared a separate controlled-clock pass without the real-time detour. The clock excludes menus, reward decisions and the final collapse.

### Interaction and regression coverage

- Verified manual fire, mouse aim, movement, automatic fire toggle, pause with a frozen clock, confirmed restart, settings reload and a defeat with firing off. Twenty repeated restarts reset time, shots, level and HP.
- Checked the compendium, practice equipment and confirmed replacements, seven initially locked slots, a 390 × 844 portrait resize with the arena ratio preserved, and a mobile reward panel without horizontal overflow. Inspected captured menu, hero, hidden and revealed card, inventory and combat frames.
- Drove Extra Card, Extra Reveal, Reroll, Vision, Banish, odds navigation and Double Pick through the production interface. Played through repeated ordinary hands with all three heroes. No page errors or console errors were reported by the harness.
- Vitest covered ten physics cases, thirteen run and combat cases, and 26 progression cases. Coverage includes high-speed collisions, separation locks, finite motion, growth and odds, queued levels, stale IDs, tool limits, jackpots, quality, duplicate handling, confirmation, status attribution, caps, migration, corruption and practice isolation.
- A queue test initially assumed exactly four slots at level five. The seeded hand also contained a valid slot reward. The corrected test isolates milestone growth by salvaging orbs, and a second case checks both unlock paths together.
- The first balance pass favored mature builds too heavily. The final pass raises late HP, clusters groups and limits hit-stop frequency. Dense volleys now have shorter trails, and enemies and telegraphs stay visible above the orbs. The guide ignores a pierced target while tracing the next segment.

## Balance simulations

The Node pilot adjusts aim toward the lowest enemy, moves laterally, avoids marked lanes and selects among the first three reveals. It prioritizes filling slots and upgrading orbs. Even-numbered seeds favor lower-tier selections and exclude jackpot, Legendary and Mythic choices when an alternative is available. The forced scenarios change the test process's tables before simulation. They are separate from the shipped odds.

| Scenario                                             | Victories | Combat seconds | Final level | Boss seconds | Peak simultaneous orbs across trials |
| ---------------------------------------------------- | --------: | -------------: | ----------: | -----------: | -----------------------------------: |
| Default tables, seeds 1, 2, 8, 17, 31 × three heroes |     15/15 |        914–964 |       33–34 |        26–60 |                                  291 |
| Scarce, seed 1 × three heroes                        |       3/3 |      957–1,015 |          32 |        59–95 |                                  153 |
| Rich, seed 1 × three heroes                          |       3/3 |        885–892 |       35–36 |         7–10 |                                  341 |

All 21 trials filled ten slots. The first level occurred after 11–12 seconds. The ordinary pilot selected 6–13 distinct new-orb kinds over a run, including duplicates of starting types and any later salvages. Levels 33–34 mean 32–33 hand decisions in a typical successful test. A player taking five seconds per hand would add roughly 2.7 minutes to the displayed combat time.

Scarce uses weights 78/19/3/0/0/0 with jackpots disabled. All three won without Epic, Legendary, Mythic or jackpot draws. The Gambler took 160 damage across healing cycles and finished with 66 HP in that trial. Rich uses 9/14/22/22/23/10 and a 3.5% jackpot check. These unusually strong builds took no damage and could end the boss encounter in seven seconds. This is the clearest remaining tuning risk. These small, accurate-pilot samples cannot estimate a human win rate.

### Distribution checks

The simulation sampled 100,000 rolls per category with stream seed 777. The growth rows below sample the tier function with fixed streak and Luck inputs. They do not measure a continuously evolving character.

| Roll                         | Common | Uncommon |   Rare |   Epic | Legendary | Mythic |
| ---------------------------- | -----: | -------: | -----: | -----: | --------: | -----: |
| Growth, zero Luck, no streak | 44,967 |   27,080 | 16,061 |  7,878 |     3,516 |    498 |
| Card                         | 44,765 |   27,160 | 16,085 |  7,910 |     3,597 |    483 |
| Orb                          | 44,902 |   27,206 | 15,928 |  7,943 |     3,500 |    521 |
| Growth with 50 Luck          | 34,633 |   23,053 | 22,528 | 12,730 |     6,167 |    889 |
| Growth after ten low rolls   | 28,104 |   20,423 | 26,643 | 15,801 |     7,846 |  1,183 |

Quality samples yielded 22,960 Low, 46,070 Standard, 23,927 High, 6,523 Exceptional and 520 Perfect. There were 371 jackpots in 100,000 generated cards against a target of 350. The observed directions for Luck and streak protection match the design. These checks do not prove randomness or universal balance.

## Performance

The Node benchmark maintained the indicated number of live Arcane projectiles against 60 stationary targets. Each sample covers two 120 Hz simulation steps, including refilling the pool. Each size used 300 warm-up samples and 1,800 measured samples. These timings isolate the projectile solver and exclude rendering, enemy AI, UI, sound and most impact work.

| Live shots | Median ms | 95th percentile ms |
| ---------: | --------: | -----------------: |
|         64 |     0.055 |              0.122 |
|        256 |     0.228 |              0.442 |
|        512 |     0.534 |              0.917 |

Real browser animation-frame measurements used a three-orb practice opening at 1366 × 768 and full-inventory wave-nine combat at 1280 × 800. The latter sampled actual frame intervals with a controlled start and stopped after about six seconds per hero.

| Scene            | Frames | Duration | Peak shots | Average FPS | 95th percentile interval |
| ---------------- | -----: | -------: | ---------: | ----------: | -----------------------: |
| Practice         |    416 |  7.016 s |         25 |       59.29 |                  16.8 ms |
| Orbkeeper wave 9 |    353 |  6.016 s |        163 |       58.67 |                  16.8 ms |
| Gambler wave 9   |    353 |  6.016 s |        159 |       58.67 |                  16.8 ms |
| Berserker wave 9 |    348 |  6.016 s |        149 |       57.84 |                  16.8 ms |

The measurements approach the 60 FPS target. They do not establish a sustained 60 FPS guarantee or rendered performance at the 512-shot solver limit.

## Reproduce

After `npm ci`, `npm test` and `npm run build`, point CHROMIUM to a Chromium executable or install the Playwright browser. In a POSIX shell run

```sh
npm run bench
DENSE=1 npm run playtest
SCREENSHOTS=1 npm run playtest
SEEDS=1,2,8,17,31 node scripts/simulate.mjs
RUN_ONLY=1 SCENARIO=scarce SEEDS=1 node scripts/simulate.mjs
RUN_ONLY=1 SCENARIO=rich SEEDS=1 node scripts/simulate.mjs
```

## Known limitations

- Testing was automated. Human difficulty, subjective feedback, audio quality and touch comfort still need physical-device review. No physical Windows GPU, Safari, Firefox, controller, Steam wrapper or extended memory soak was tested.
- Decisions pause combat. A high-roll build can skip some boss patterns. The central trajectory guide uses the targets' current positions. Very dense contacts are bounded and extra projectiles can be dropped at capacity.
- Progress is local to the browser. Version 0.1 imports settings and aggregate records when the older key is accessible in the same storage area. Older saves have no per-orb history to recover. Storage restrictions, different origins or different local file paths can prevent migration. Active runs do not survive page reload.
- Evolution eligibility and ancestry fields are present. Evolution recipes, fusion, cross-device saves and long-term mastery remain future work.
