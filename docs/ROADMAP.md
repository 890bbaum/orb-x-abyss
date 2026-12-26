# Recommended 0.2 plan · The Veiled Offering

The goal is to make two runs with the same hero develop differently while retaining reliable control over build direction.

## 1. Lock the baseline

Keep a small seed suite for 0.1. Record completion rate, time to first level, late-wave incoming damage, share of damage by orb, offers skipped and peak projectiles. Add a manual playtest pass with at least one new player and one experienced player. Use the same input profiles for balance comparisons.

## 2. Randomize growth independently

At each level, roll a bounded base-stat gain using a dedicated seeded stream. Display the exact gain and its effect on the next volley. Keep a minimum offensive gain over a fixed number of levels to guard against a long drought. Retain the ability to reproduce a run from its seed and choices.

## 3. Introduce face-down offers

Generate three independent offers when the level threshold is crossed. Present them face-down, let the player reveal them and commit exactly one. Keep the roll stable through menu visits and input retries. No personal deck, pre-run card list or permanent draw pile. Start with common, rare and a tightly capped jackpot tier. Include a way to acquire an additional orb early.

## 4. Add build decisions

Prototype one additional slot earned during the run, meaningful duplicates and a small set of orb ranks. Preview current versus proposed damage, speed, effects and slot changes before accepting an upgrade. Test synergy between two existing elements before introducing a large reaction table.

## 5. Release gates

- Reproduce offers and stat growth across reloadable test fixtures. Prevent duplicate grants from repeated taps or key presses.
- Maintain the current 8–12 minute target for successful normal runs. Inspect weak and strong seed outliers separately.
- Repeat offline launch, input, 20 restarts, both outcomes, settings persistence, mobile layout and performance checks.
- Validate a save migration with malformed, empty and existing 0.1 records.

Leave fusion trees, permanent mastery, settlement building and infinite progression for later milestones. Each needs its own balance and persistence contract.
