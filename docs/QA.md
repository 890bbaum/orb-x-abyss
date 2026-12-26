# Playtest report • 0.1.1

## Automated simulation

11 Node tests passed. Coverage includes swept high-speed contact, corner speed preservation, pierce ordering, movement bounds and aim, pulse cooldown, indirect kill rewards, capped upgrade draws, damage immunity, restart state, boss phase and victory, deeper wave transition, an unmodified seeded winning run, projectile lifetime and record recovery.

Each policy played the same 40 seeds and always chose the first card. Times exclude menus and hitstop.

| Input policy | Victories | Average seconds | Mean level |
|---|---:|---:|---:|
| Stand still | 3/40 | 41.45 | 8.28 |
| Alternate left and right | 35/40 | 53.65 | 8.33 |
| Same strafe plus Pulse | 40/40 | 37.21 | 8.53 |

These are deterministic bots, not a human difficulty study. Continuous strafing with Pulse remains strong. The early single-pack tuning let a stationary test character win in 29 s. Later waves now get reinforcements, and the enraged Warden uses delayed attacks. The boundary test exposed slow drag movement at the edge. Clamping the destination before normalizing fixed it.

## Performance

Node 24.24, isolated simulation, 12,000 ticks per case with 24 stationary durable enemies. Approximate median / p95 milliseconds per tick were 0.009 / 0.032 at 12 orbs and 0.023 / 0.077 at 144. This excludes browser layout, audio and rendering. The fixed step is 8.33 ms. The projectile pool and effects are capped. This does not establish a hardware FPS guarantee.

## Scope and known issues

Inspected rendered canvas frames for the opening, mixed formations and Warden phase II. Local Chromium launcher lacked its browser executable. Browser checks are recorded separately after deployment. No physical iOS/Android, controller, extended human play session or device thermal testing. Exact CCD applies to orb sweeps against enemy positions updated each step. Overlapping enemies and contacts above the per-step cap can produce small deviations. Hitstop varies with frame cadence.

Records and preferences persist on the same origin. Closing a tab ends a run. Save export, campaign, settlement, currency, character selection, relics, true fusions and music are future work. There is no claim of testing those systems.

## 0.1.1 • Live Chrome check

GitHub Pages build 2 succeeded. In the deployed game I inspected the menu, started play, moved with D, triggered Pulse with Space, selected Starfall, paused and restarted. The new run showed wave 1, 100 HP, level 1, zero points. I inspected 390 × 844 and 320 × 568 CSS viewports inside the layout harness, picked Twin Orbs, and changed to landscape. Leaving the game frame paused combat. No game-origin warnings or errors appeared. Extension metadata errors were unrelated. The harness showed about 56–60 callbacks per second in short samples, a measure of parent-page animation scheduling only. The browser test did not simulate an actual touch screen.

## 0.2.0 • Orb expansion

All 20 automated checks passed. New coverage includes both orders of all recipes, a nonmatching choice and recovery, individual elemental effects, paired effects, summon and healing limits, and independent synthetic touch pointers. A canvas smoke render found a missing size fallback for the two new enemies. Corrected and visually inspected wave 4.

The 40-seed Aether runs yielded 1 stationary win, 30 strafe wins and 40 strafe-plus-Pulse wins. The respective average combat durations were 42.36, 58.26 and 36.59 s. There is still a large advantage to using Pulse on cooldown.

A separate six-seed sweep of each of the 12 starters reached a fusion and victory in 72/72 automated strafing runs using Pulse and first-card picks. Initially Void averaged 29.1 s while Thorn averaged 47.5 s. Tuning rift damage and introducing returning thorns narrowed the range across starters to 30.0–36.7 s. This sample favors optimal pairing and cannot predict player win rates. The simulation still runs faster than real time. At 12 and 144 active orbs p95 was approximately 0.061 and 0.204 ms/tick respectively in one Node sample, excluding drawing.

Known limitations include the dominant first-card fusion path, shared impact sound family, no persistent recipe journal and no physical touch or low-end GPU profiling. Frame rate in particle-heavy rooms needs a hardware pass.
