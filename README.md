# KnightBot

KnightBot lets you play against two very different opponents in your browser. One searches for the strongest move it can find. The other predicts what one particular player would play.

- **Classic** searches ahead with negamax and alpha-beta pruning. Higher difficulty gives it more time to think.
- **Personal CNN** uses a neural network trained on 2,238 games by one player. It ranks legal moves and plays its first choice. The Engine tab shows the alternatives it considered.

Across [7,265 test positions](ml/results.json), the network’s first choice matched the player’s move **27.75%** of the time. The move appeared in its top five **60.22%** of the time. These are prediction scores, not win rates.

**Play offline:** Download and extract the repository, then open [`offline/KnightBot-Fixed.html`](offline/KnightBot-Fixed.html) in a browser. Both opponents run on your device.
