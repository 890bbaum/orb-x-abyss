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
