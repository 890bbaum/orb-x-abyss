# Fate & Fortune · Balance reference

## Tuning locations

Edit `src/progression/balance.ts` for probabilities, quality buckets, milestones, resources, enemy curves, formation counts and limits. Edit `growth.ts` for each stat's distribution and cap, `cards.ts` for eligibility and reward strength, and `waves.ts` for formation strings and cadence. Base orb numbers and modifier definitions live in `src/combat/orbs.ts`. Impact logic and status tables live in `traits.ts` and `status.ts`. Rerun tests, simulation and browser checks after changing them.

## Level growth

The XP cost to leave level L is `round(26 + 7n + 0.22n²)` with `n = L − 1`. XP pickups multiply their value by the player's XP gain. Fractions and overflow carry forward. The starter occupies one of three unlocked slots. Each of levels 4, 8, 12, 16, 20, 24 and 28 unlocks one more, up to ten. Slot cards accelerate this. These milestones fit the measured level 32–34 finishes better than waiting for level 35.

| Tier      | Base odds | Growth multiplier | Orb power | Distinct modifiers |
| --------- | --------: | ----------------: | --------: | -----------------: |
| Common    |       45% |                 1 |         1 |                  0 |
| Uncommon  |       27% |              1.25 |      1.15 |                  1 |
| Rare      |       16% |               1.6 |      1.35 |                  1 |
| Epic      |        8% |               2.1 |      1.65 |                  2 |
| Legendary |      3.5% |                 3 |       2.1 |                  2 |
| Mythic    |      0.5% |                 5 |      2.75 |                  3 |

Let L be nonnegative Luck and S the number of consecutive Common or Uncommon growth rolls. Each tier receives a weight equal to its base odds times `1 + boost × coefficient`. Divide every weight by their sum. The coefficients in table order are 0, 0.18, 1.35, 1.75, 2.05 and 2.2.

- `boost = L/(L+32) + clamp(0.18 × (S−3), 0, 1.45)`. The streak bonus starts after four low rolls and resets on Rare or better.
- Cards and orbs roll separately with S equal to zero. Luck has diminishing returns. Quality and the jackpot check use separate draws.
- Each growth roll has a budget B equal to three times the tier multiplier. Draw `ceil(B)` weighted attributes, favoring distinct eligible stats. The first is damage, rate, critical chance or critical damage while any remain uncapped. Each raw increment is uniform in its range, scaled by `B/ceil(B)` and floored at the range minimum. Apply caps after each gain. Discrete flat gains round to integers. This gives every ordinary level at least three rolls before its card.
- Flat adds a value, relative multiplies by `1 + gain/100` and pp adds percentage points. For example, 5% crit plus 1 pp gives 6%. Adding max HP also heals the amount gained.

| Attribute      | Standard roll   | Weight |           Cap |
| -------------- | --------------- | -----: | ------------: |
| Max HP         | +2–8            |     15 |           500 |
| Damage         | relative 1–5%   |     21 |            48 |
| Attack speed   | relative 0.5–3% |     15 | 4.2 volleys/s |
| Movement       | relative 0.5–2% |      6 |           365 |
| Orb speed      | relative 1–4%   |      9 |          1.9× |
| Crit chance    | +0.2–1 pp       |     10 |           65% |
| Crit damage    | +1–5 pp         |      8 |          350% |
| Luck           | +1–2            |      7 |            90 |
| XP gain        | +1–3 pp         |      6 |          160% |
| Gold gain      | +1–3 pp         |      5 |          200% |
| Pickup radius  | +10–35          |      4 |           430 |
| Knockback      | relative 2–7%   |      6 |            2× |
| Bonus rebounds | +1              |      2 |             6 |
| Multishot      | +1              |   0.65 |             3 |
| Armor          | +1–2            |      4 |            28 |
| Regeneration   | +0.04–0.12 HP/s |      3 |      0.8 HP/s |

## Five cards, three reveals, one pick

Each new hand is generated and shuffled in full before input. Up to three cards can be revealed and one kept. Each card first gets an independent tier. It then has a 0.35% jackpot chance when at least one jackpot is eligible. A normal five-card hand has about a 1.74% chance to contain a jackpot if all five checks are available. The six eligible jackpot types share this chance uniformly. Royal Fortune raises equipped levels, Perfect Creation sets quality to 100, Infinity adds up to three bounces, Golden Opportunity grants a slot and 350 gold, Double Destiny grants two Double Pick charges, and Mythic Awakening grants a Mythic orb.

When space exists, one position reserves a new orb unless its jackpot check succeeds. Other offers use the following weights after filtering invalid or banned targets. Let T be the card tier index from 0 to 5.

| Category  |                      Weight | Result                                                                                |
| --------- | --------------------------: | ------------------------------------------------------------------------------------- |
| New orb   | 40 with space, 17 when full | Independently generated orb plus 12T gold                                             |
| Upgrade   |                          21 | Add 1 + floor(T/2) levels to the specified instance, capped at five                   |
| Attribute |                          21 | Midpoint roll times (1.4 + 0.45T), with rounding and caps. Multishot always adds one. |
| Slot      |                           5 | Open one slot and gain 20T gold                                                       |
| Utility   |                          11 | Restore 25 + 12T HP, collect 100 + 40T gold or gain 1 + floor(T/3) tool charges       |
| Special   |                           4 | Fill the Echo meter, heal 15 + 5T HP and gain one Vision                              |

Reroll starts with two charges and costs 125 gold once exhausted. A hand allows at most three rerolls before taking anything. A reroll keeps the current hand size, pick and reveal limits. It clears seen and revealed IDs. Players start with two Vision charges and one each of Extra Reveal, Extra Card, Double Pick and Banish. The Gambler gains another Extra Reveal. The hand can grow to six. Double Pick permits two distinct selections. Banish replaces one face-up card, refunds that reveal and blocks the exact reward key on future draws. A run holds at most eight distinct bans. A declined orb in the slot dialog grants `60 + 30 × orb tier + 12T` gold. Duplicate upgrades preserve the original's identity, rarity and quality.

## Orb power and combat

Quality rolls uniformly within a weighted bucket. Low 0–39 has 23%, Standard 40–69 has 46%, High 70–89 has 24%, Exceptional 90–99 has 6.5% and Perfect 100 has 0.5%. The starter is Common with a minimum quality of 40. Practice samples use Common quality 50. Modifiers draw without replacement from Powerful, Swift, Bouncing, Precise, Giant, Persistent, Forceful and Keen.

- Let `q = 0.80 + 0.004 × quality` and let M be 1, 1.20, 1.45, 1.75 or 2.15 at levels one through five. P is the rarity power above.
- Normal damage uses P. Blood, Ice, Frost, Nature, Void and Water use `1 + 0.52(P−1)` for damage. Control duration or healing uses potency `(1 + 0.45(P−1)) × sqrt(q × M)` where applicable.
- Base shot damage rounds the product of player damage, orb factor, rarity damage factor, M, q, Powerful (1.15) and active Berserker frenzy (1.38), with a minimum of one. A perfect Common has a 1.20 factor while a quality-zero Uncommon has 0.92 before modifiers.
- Speed is base speed × player speed multiplier × `(0.95 + 0.001 × quality)` × Swift (1.20). Shot lifetime is eight seconds, eleven with Persistent. Crit chance caps at 90% on a shot, 98% after Mark. Actual damage excludes overkill.
- Multishot adds up to three streams per orb at 48% damage. Every third caught primary projectile enables two side streams on the next volley at 52% for the Orbkeeper and 38% otherwise. Both bonuses round up and add to each other. Focus offsets adjacent orbs by 0.013 radians, Spread by 0.052.
- Burn, Poison and Plasma tick on the source instance. Slow, Freeze, Root, Wet, Vulnerability, Mark and accumulated chill use separate rules. Guardians shorten hard control and slow by 45%. The King ignores immobilization, slow and chill. Wet and Vulnerability amplify damage additively. Incoming player damage is `max(1, round(raw × 100/(100 + 3 × armor)))` followed by one second of protection.

## Court pacing

Formation counts are 17, 19, 21, 22, 23, 24, 25, 26, 27 and 1. From wave four the cadence cycles through 0.44, 0.76 and 1.8 times the base interval. Non-boss HP factors are 1, 1.42, 2.2, 3.15, 4.4, 6.2, 8.5, 11, 14 and 14. Elite HP scales by another 3.7. Speed grows by 4.5% of base per wave after the first. Regular kills grant one base gold, elite kills 25 and quadruple XP. Each cleared wave restores up to 10 HP, or 45 before the boss. The King has 43,500 HP and changes phase at half life.
