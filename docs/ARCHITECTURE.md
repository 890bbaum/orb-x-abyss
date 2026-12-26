# Architecture

## Runtime boundaries

The browser layer owns a single requestAnimationFrame loop, an input controller, a mixer, a renderer and a versioned save. Starting a run replaces its Run instance, clears transient effects, resets input and preserves settings. Game objects own no DOM nodes or browser timers. A custom 2D loop keeps the small circular collision model explicit and allows tests to run without a browser.

| Area | Source | Responsibility |
| --- | --- | --- |
| Boot and scenes | src/main.ts | Menus, pause stack, modal actions, focus loss, input routing, result commits |
| Timing and resources | src/engine/config.ts, pool.ts | Fixed clock, seed generator, bounds, entity budgets, dense pools |
| Run state | src/engine/run.ts, events.ts | Update ordering, combat consequences, statistics, feedback interface |
| Controls | src/engine/input.ts, src/combat/player.ts | Pointer conversion, key and touch states, movement, cooldowns, charge |
| Collision | src/combat/collision.ts, physics.ts | Swept contacts, reflection, locks, trails and retirement |
| Content | src/combat/characters.ts, orbs.ts, enemies.ts | Typed character, orb, enemy and instance definitions |
| Combat | src/combat/damage.ts, boss.ts | Critical scaling, actual damage, two attack cycles and telegraphs |
| Progression | src/progression/ | Formations, slots, level choices, XP motion, local records |
| Presentation | src/view/ | Interface templates, CSS, SVGs, image cache, gameplay rendering, transient effects and audio |
| Verification | tests/, scripts/ | Vitest, standalone packer, Playwright and benchmark harnesses |

## Simulation

1. Clamp a long frame to 120 ms and accumulate fixed steps of 1/120 s. Menu transitions reset the accumulator. Critical and heavy impacts consume a small amount of simulation time for hit-stop.
2. Advance the wave director. A wave ends after its last scheduled formation and the last living enemy. A brief clear interval restores HP and removes hostile shots.
3. Sample movement and aim. Each equipped instance generates a fresh projectile specification at cast time. The trajectory uses the central projectile and current enemy positions.
4. Update statuses, movement, telegraphs and hostile attacks. Resolve player projectiles and apply immediate effects. Retire defeated enemies, attract XP, then check level thresholds. A reward freezes progression until a valid choice is made.
5. The King switches patterns at half health. Defeat starts a 1.8-second collapse that disables threats. Death or victory ends simulation and records the result once in the scene transition.

Combat randomness uses a seeded generator. The browser chooses the seed per run. Cosmetic effects use separate randomness, so adjusting particle settings does not change rewards or critical hits.

## Collision contract

A projectile sweeps its center against each candidate circle enlarged by the projectile radius. A swept axis-aligned bounding box rejects distant bodies. The first entering quadratic root competes with the three reflecting wall times and the bottom exit. A corner reverses both axes. Contact consumes only the time up to impact. The rest of the same step continues from a small separation offset.

A lock excludes the same enemy until 65 ms have passed and the projectile has left the combined radius. Piercing consumes a charge before a rebound. A projectile with zero bounces can still deal its final hit. The floor retires the shot and checks the catch lane. Expiry, invalid coordinates, pool caps and a 12-contact per-step guard bound degenerate cases. Enemy positions are sampled each fixed step. There is no rigid-body enemy separation.

The simulation caps friendly orbs at 512, enemies at 72, hostile shots at 96, shards at 160, particles at 480, labels at 70 and transient bolts at 22. Pools recycle dense live entries. The HUD updates at about 12 Hz and on transitions. The canvas backing width ranges from 600 to 1200 pixels.

## Extension guide

- Add an orb definition and symbol, then connect a new effect in Run.impact if required. The normal cast path consumes the same specification for every orb. Add damage attribution, a compendium entry check and a deterministic effect test. Instance metadata reserves stage, quality, rarity, parents, tags, mutations, sockets and modifiers. These fields are inert in 0.1.
- Add an enemy profile, transparent image and formation symbol. Use march for movement or delegate special attacks to a controller like Throne. Add a visual warning before damaging players.
- Level.check creates an offer. Level.choose validates it and applies the reward. A future reveal state can sit between them. There is no personal deck or persistent draw pile.
- Characters share a typed profile. A new hero needs a sprite, selection control, loadout and ability behavior. The current menu resolves only the Orbkeeper.
- Browser saves use `orb-x-abyss:foundation:1`. Validate and migrate versioned fields before changing that contract. A denied storage operation leaves usable in-memory records.

Use the optional query string `?telemetry=1` for a detached window.courtSnapshot object. It provides the current run state for QA. It exposes no commands and makes no network requests.
