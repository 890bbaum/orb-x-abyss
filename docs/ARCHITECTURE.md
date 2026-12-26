# Architecture · 0.2

The application retains the Foundation TypeScript, Vite, Canvas 2D and DOM architecture. Combat can run without a browser. One animation loop, input controller, renderer, mixer and save service live for the page lifetime. Restart replaces the run, resets controls and clears transient effects. Game entities own no browser timers or DOM nodes.

| Module                                                       | Responsibility                                                                                      |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| src/main.ts                                                  | Scene transitions, input routing, reward dialogs, save checkpoints and optional read-only snapshots |
| src/engine/config.ts, pool.ts                                | Fixed clock, seeded generator, geometry, budgets and compact object pools                           |
| src/engine/run.ts, events.ts                                 | Run lifetime, combat ordering, stats and presentation callbacks                                     |
| src/engine/input.ts, src/combat/player.ts                    | Pointer, keys, touch, movement, charge and cooldowns                                                |
| src/combat/collision.ts, physics.ts, patterns.ts             | Swept contacts, reflection, locks, firing patterns and trail buffers                                |
| src/combat/orbs.ts, characters.ts, enemies.ts                | Typed content, orb generation, projectile specifications and enemy movement                         |
| src/combat/traits.ts, status.ts, damage.ts                   | Impact interactions, timed effects, mitigation and damage attribution                               |
| src/combat/boss.ts, src/progression/waves.ts                 | Formation timing, boss movement, attack cycles and transition cues                                  |
| src/progression/balance.ts, growth.ts                        | Independent streams, weighted odds, curves, growth and caps                                         |
| src/progression/pickups.ts, cards.ts, level.ts, inventory.ts | XP collection, eligible offers, transactions and ordered slots                                      |
| src/progression/save.ts                                      | Schema validation, migration, discoveries and permanent records                                     |
| src/view/                                                    | Interface templates, reward flow, CSS, SVGs, image cache, renderer, bounded effects and audio       |
| tests/, scripts/                                             | Unit tests, build packaging, production browser checks, stress tests and simulations                |

## Frame and collision model

A fixed clock advances combat in 1/120 s ticks. Incoming frame time is limited to 120 ms to avoid a long catch-up after stalls. Menus pause simulation. A run controls its battle, reward, collapse and result phases independently of menu navigation. The director admits formations, then player movement and firing, enemies, hostile shots, friendly orbs, cleanup and XP run in order. A lethal hit stops further battle consequences. The King's death starts a separate collapse sequence.

The court uses a 600 × 800 coordinate space and keeps its 3:4 aspect. Each segment tests wall times and rejects bodies outside the swept bounding box. The first entering root on an expanded circle determines contact. A reflection preserves speed, corrects the position by a small normal offset and consumes the remaining tick. Corners may reverse both axes. Contact locks require both a short cooldown and geometric separation. A pierce consumes a pass without reversing velocity. A shot retires on a return, lifetime expiry, exhausted rebounds, non-finite motion or a degenerate contact storm. The preview uses the same geometry for the central shot with current target positions. It does not predict future movement.

A bounded pool swaps its last live element into a released position. Projectiles reuse typed trail arrays and lock maps. Upper limits are 512 player shots, 72 enemies, 96 hostile shots, 160 XP drops, 480 particles and 70 floating texts. Overflow XP joins an existing pickup. Crystal and Echo emit at most 12 children per simulation step and stop at 400 live shots. Bonus shots never create further children or earn catches. Above 75 live shots, trails shorten and enemy sprites render above the volley. Warnings and hostile projectiles render in front.

## Rewards and persistence

A run owns independent combat, spawn, growth, card, orb and visual streams. The seed field accepts unsigned 32-bit values. The simulation reduces numeric seeds to 32 bits. Equal input ticks, settings affecting play and choices are required to reproduce a run. Menus and audio cannot consume reward draws.

XP can cross several thresholds at once. The level service reserves all earned levels, applies the first growth roll and milestone and deals the current hand. It processes each later level only after the previous selection closes, so upgrades affect subsequent eligibility. Reading a hand never consumes random numbers. Charges, revealed IDs, taken IDs and a monotonically increasing serial prevent stale card actions. A second pick whose target became invalid converts to gold. Replacement requires an explicit confirmation. The inventory stores stable orb objects plus an acquisition journal so retiring an instance preserves its contribution.

Schema 2 uses `orb-x-abyss:fortune:2`. On first load the reader imports supported fields from `orb-x-abyss:foundation:1` and leaves that key untouched. It checks finite totals, settings types, ranges and known modifiers. A malformed record is backed up under a timestamped suffix before fallback. An unrecognized schema is protected from writes. If storage is unavailable, the session runs in memory. All three heroes are available at release. The selected hero, roster, settings, collection and aggregate records are independent of temporary run state. A per-run weak journal prevents double counting on repeated discovery checkpoints and result commits.

## Extension seams

An orb carries stage, parents, mutations, tags, sockets, modifiers, level, quality and stable ID. A level-five base orb is eligible for a later evolution system. Add recipes as pure validators and commit replacements atomically through inventory operations. Derive adjacency from the two rows of five slots. Put new run-scoped effects in typed status or character definitions, new reward kinds in the eligibility and resolution pair, and permanent unlocks behind a versioned save migration. Keep world configuration separate from the director and keep permanent progression separate from run RNG. No deck editor, inactive reward cards or unfinished progression menus ship here.
