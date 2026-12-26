# Eclipse Court

## Baseline and priorities

The initial one-file prototype combined timers, input, storage, rendering and combat. Auto-casting, touch movement, ten upgrades, the fifth-wave Warden, pause, restart and the old record were worth preserving. Discrete projectile overlap missed high-speed contacts. Chained kills could leave zero-health enemies. Crystals outside the playable region could stall levelling. Window size changed encounter balance.

Implementation order for the foundation was swept collisions and a fixed world, unified hit and reward handling, formation and boss logic, then responsive controls, art, feedback, profiling and release checks.

## One run

The player controls the bottom half of a 560 × 720 court. Automatic fire leaves attention free for dodging. Manual aim lets the player bank around dense front ranks. Six or seven seconds of persistent fire can leave many shots in motion, each limited to 3.6 seconds. Fire never waits on their return. Use Rift Pulse every seven seconds to redirect shots at nearby targets, raise their multiplier to at least 1.5, erase red bolts and fire a five-orb fan. Ground fissures still require movement.

A seed selects rows, chevrons or staggered groups, bat placement, attack delays, critical rolls and drafts. Waves 2–4 get a second formation. Imps close in, bats rush, guards soak hits and archers warn before shooting. At half health the Warden summons bats, moves farther, attacks faster and follows attacks with delayed fans. Leave the red lanes within 1.05 seconds. Victory allows a new run or deeper waves. Normal kills grant 10 points and a 3 XP crystal. The Warden awards 150 and 30. The first level costs 12 XP, then each costs 7 more. Stage transitions restore 8 HP. No offline timers or paid items.

## Technical map

- physics.mjs handles 120 Hz stepping constants, seeded random numbers, a 64-unit spatial grid and swept orb contacts. Up to ten contacts resolve in each tick. The wall collision budget, lifetime and a 144-projectile cap bound work.
- game.mjs owns the run, shot pool, damage, XP, choices and victory. encounter.mjs handles enemies, formations and hazards. content.mjs defines stat blocks and upgrade caps.
- render.mjs draws the arena actors and cosmetic effects. Cosmetic randomness does not advance the gameplay seed. audio.mjs caps synthesized effects at twelve voices. input.mjs handles pointers and keys. main.mjs manages menus, frame scheduling and HUD. profile.mjs accepts the old best-score key and mirrors v1 settings and records to a backup.
- Original generated pixel artwork in assets/ comprises eclipse scenery, court floor and six-character atlas. Rune icons and sound effects are authored in code.

## Milestones

| Version | Next playable outcome |
|---|---|
| 0.1 | One complete court, formation combat, 14 powers, Warden victory, deeper waves and restart |
| 0.2 | Add an orb registry with twelve distinct mechanics, status interactions, pair fusions, enemies and feedback. Test each effect and ensure a recipe can finish before the boss. |
| 0.3 | Add character selection, relics, elites, permanent unlocks and richer results. Migrate saves with import/export. |
| 0.4 | Place and upgrade buildings, spend run resources, connect production with research. |
| 0.5 | Add world choice, distinct hazards, biome-specific encounters and bosses. |
| 0.6 | Add advanced evolutions, secret recipes and a discovery journal. |
| 0.7 | Expand sprite animation, music, art, accessibility and controller support. |
| 0.8 | Add daily seeds, challenges, endless scaling, mastery and boss rush. |
| 0.9 | Playtest full progression, profile representative phones and desktops, verify migration and tune economy. |
| 1.0 | Release only after completing the connected loops and regression suite. |

Longer-term targets include 40 base orbs, 60 fusions, 15 advanced evolutions and 20 characters. These counts describe the design goal.
