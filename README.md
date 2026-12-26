# ORB × ABYSS • Eclipse Court

**0.2.0 • Orb expansion** · [Play on GitHub Pages](https://890bbaum.github.io/orb-x-abyss/)

Bank luminous orbs through advancing ranks in a ruined courtyard. The Warden arrives on wave five. Kill it to win, then cash out or descend into another, harder set of waves.

Choose **Starting orb** on the title screen, then **Enter the Abyss**. At level 2 the resonant choice pairs with your starter. Alternate volleys until level 4, then fuse them or keep drafting upgrades. If you choose a different orb, a later draft offers to replace it with a match.

## Play locally

Download the repository ZIP and extract the entire folder. Open index.html in a modern browser. All graphics and effects are included. For a local server run `python3 -m http.server 8080` and open http://localhost:8080/. Progress is local to that browser and origin.

| Action | Desktop | Touch |
|---|---|---|
| Move | WASD or arrows | Drag in the lower half |
| Focus fire | Hold primary mouse button | Hold in the upper arena |
| Auto-fire | Release aim | Release aim |
| Rift Pulse | Space or button | Tap Rift Pulse |
| Upgrade | 1, 2, 3 or click | Tap a card |
| Pause | P, Esc or button | Pause button |

Use Pulse just after the Warden fires. It clears red bolts, hardens active shots and launches a fan. Leave marked lanes before they erupt. Crystals home automatically. A new run resets skills. Settings, wins and best score persist when storage is available.

## Develop and deploy

Node 20+ recommended. No runtime packages, npm install or server build are needed.

- Edit the ES modules under src/. Run `node build.mjs` to regenerate game.js before testing or committing. Keep internal imports on single lines and top-level names unique for this small bundler.
- `node build.mjs offline.html` additionally creates a portable single HTML file with embedded assets.
- `node --test tests/*.test.mjs`, `node tests/balance.mjs`, `node tests/starters.mjs` and `node tests/performance.mjs` run the simulation checks. Serve tests/layout.html over HTTP for viewport checks.
- GitHub Pages uses main, root directory. Push the tested sources, generated bundle, assets, HTML and CSS together. Check the Pages build and verify the version, start and pause on the live page. No tokens or user data belong in the repository.

[Game design and roadmap](docs/DESIGN.md) · [Test report and known issues](docs/QA.md) · [History](CHANGELOG.md)
