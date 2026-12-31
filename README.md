# KnightBot

Play chess against a traditional search engine or a small neural network trained to predict one player's moves. Both run locally in the browser. No API keys or GPU required.

## Play

Download the repository, extract it and open **offline/KnightBot-Fixed.html**. On Windows you can also use **offline/Start KnightBot.cmd** to serve the game locally with Python 3.

## Develop and deploy

Use Node.js 24. From the repository root run:

```sh
npm ci
npm test
npm run dev
```

For Vercel, import the repository using the Vite preset. Build with `npm run build` and serve `dist`. The standalone HTML is a separate snapshot of this release.

## Engine

- **Classic** uses custom legal move generation, negamax with alpha-beta pruning, iterative deepening and a limited tactical search. Difficulty adjusts thinking time. If a worker fails, the fallback runs on the main thread with a 400 ms target.
- **Personal CNN** scores only legal moves. It selects the highest scoring move, without a tactical search. The Engine tab shows up to five predictions. Scores estimate move preference, not winning chances.
- **Rules** are implemented in TypeScript without an external chess engine. Threefold repetition and the fifty-move rule are claimed automatically. Common insufficient-material endings are detected. Game progress stays in browser storage.

## Training and evaluation

The dataset contains 81,601 moves by one player from 2,798 games. Complete games were split chronologically into 2,238 training, 280 validation and 280 test games. The model uses 12 piece planes plus six state planes. Three 3×3 convolution layers feed a 73-channel output for each origin square.

| Test sample | Moves | Top 1 | Top 5 |
| --- | ---: | ---: | ---: |
| All test positions | 7,265 | 27.75% | 60.22% |
| After ten half-moves | 5,896 | 22.93% | 55.85% |

These results measure agreement with recorded moves. They do not establish Elo or prove style imitation. See ml/results.json for random legal-move baselines.

To train with your own standard Chess.com PGN, use Node 24 and Python 3.12 in a virtual environment:

```sh
python -m pip install tensorflow-cpu==2.20.0
node ml/prepare.mjs path/to/games.pgn YourUsername samples.bin
python ml/train.py samples.bin 4
```

The raw games are excluded. Model weights are distributed with the game. Retraining writes public/policy.bin, results and a reference vector. The reference test expects the first sample to be the initial position. The standalone HTML retains its original weights.
