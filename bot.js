// bot.js - a player for DROP (game.html) that teaches itself.
//
// The bot only sees what is on the screen: where the blocks are and where it is.
// It has 6 settings (how far ahead it looks, how much it fears a block, ...).
// Attempt 1 starts with every setting at zero: it knows nothing.
// After every game it changes its settings a little at random and keeps the change
// only if the score did not get worse. That is all the "learning" there is.
//
//   node bot.js            train on level 1, then test on 20 levels it never saw
//   node bot.js --quick    only show the current best settings playing level 1

const fs = require('fs'), path = require('path');

// ---- the game: read the rules straight out of game.html, so the bot plays the real thing
const html = fs.readFileSync(path.join(__dirname, 'game.html'), 'utf8');
const rules = html.match(/<script id="game">([\s\S]*?)<\/script>/)[1];
const { createGame, LANES, PLAYER_Y, rng } =
  new Function(rules + '; return { createGame, LANES, PLAYER_Y, rng };')();

// ---- the brain: score every lane, go towards the cheapest one
const NAMES = ['look ahead', 'fear of blocks', 'fear on the way', 'cost of moving', 'pull to the middle', 'calm'];
function decide(p, s) {
  const [look, fear, fearPath, moveCost, middle, calm] = p;
  const danger = [0, 0, 0, 0, 0], close = [0, 0, 0, 0, 0];
  for (const row of s.rows) {
    const dist = PLAYER_Y - row.y;                 // how far above the player the row is
    if (dist < -0.06) continue;                    // already gone
    const w = Math.exp(-Math.max(dist, 0) / (0.02 + Math.abs(look)));
    const near = Math.exp(-Math.max(dist, 0) / 0.06);   // only blocks about to land
    row.lanes.forEach((b, l) => { if (b) { danger[l] += w; close[l] += near; } });
  }
  const cost = l => {
    let c = danger[l] * fear + Math.abs(l - s.target) * moveCost + Math.abs(l - 2) * middle;
    for (let k = Math.min(l, s.target) + 1; k < Math.max(l, s.target); k++) c += close[k] * fearPath;
    return c;
  };
  let best = s.target, bestCost = cost(s.target);
  for (let l = 0; l < LANES; l++) if (cost(l) < bestCost - Math.abs(calm)) { best = l; bestCost = cost(l); }
  return Math.sign(best - s.target);
}

function play(p, seed, record) {
  const g = createGame(seed);
  while (!g.state.over && g.state.t < 60 * 60 * 20) g.step(decide(p, g.state));
  return record ? g.state : { score: g.state.score, won: g.state.won, ticks: g.state.t };
}

module.exports = { decide, play, NAMES };

// ---- training: change a little, keep what works
if (require.main === module) {
  const TRAIN_LEVEL = 1, MAX_TRIES = 400;
  const r = rng(2026);
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
  let best = [0, 0, 0, 0, 0, 0], bestScore = -1;
  const log = [];
  for (let n = 1; n <= MAX_TRIES; n++) {
    const p = n === 1 ? best.slice() : best.map(v => +(v + gauss() * 0.4).toFixed(3));
    const res = play(p, TRAIN_LEVEL);
    const kept = res.score >= bestScore;
    if (kept) { best = p; bestScore = res.score; }
    log.push({ attempt: n, score: res.score, won: res.won, kept, best: bestScore, settings: p });
    console.log(`attempt ${String(n).padStart(3, '0')}  score ${String(res.score).padStart(3)}  ${res.won ? 'WON ' : kept ? 'kept' : '    '}  best ${bestScore}`);
    if (res.won) break;
  }
  const tests = [];
  for (let k = 0; k < 20; k++) {
    const seed = 1000 + k;                          // levels the bot never trained on
    const res = play(best, seed);
    tests.push({ level: seed, score: res.score, won: res.won });
  }
  console.log('\nnew levels:', tests.map(x => x.won ? 'WIN' : x.score).join(' '));
  console.log('won', tests.filter(x => x.won).length, 'of 20');
  console.log('settings:', NAMES.map((n, i) => `${n} ${best[i]}`).join(', '));
  fs.writeFileSync(path.join(__dirname, 'attempts.json'), JSON.stringify({ trainLevel: TRAIN_LEVEL, best, names: NAMES, log, tests }, null, 1));
}
