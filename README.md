# The GAME pack

![The bot steers the yellow block through every gap](demo.webp)

Claude made a game in one file, then wrote a player that teaches itself to beat it.

- `game.html` is the game (DROP). Open it in a browser and play: left/right arrows or tap. Dodge 500 rows to win.
- `bot.js` is the player. It reads the rules straight out of game.html, so it plays the real game.
- `attempts.json` is the real log of the run in the video.
- `finished/` holds the video.

## Run the bot

```bash
node bot.js
```

Needs Node 18 or newer, nothing to install. It takes well under a second.

What happens: the bot has 6 settings (how far ahead it looks, how much it fears a block, and so on).
Attempt 1 starts with every setting at zero, so it never moves and scores 0. After every game it changes
its settings a little at random and keeps the change only if the score did not get worse.
In the video run it was stuck at 5 points for about 200 attempts, then won on attempt 394.
Then it plays 20 levels it never trained on. It won 20 of 20.

Change `rng(2026)` in bot.js to another number and it learns along a different path.

## Try it with your own game

Ask Claude Code: "Read game.html and bot.js. Make me a different one-file game, and change bot.js so it
learns to play it the same way: few settings, small random changes, keep what works."

MIT licence.
