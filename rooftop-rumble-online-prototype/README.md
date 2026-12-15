# Rooftop Rumble Online

A small, original browser game prototype inspired by the broad idea of a chaotic, physics-based escape race. It uses original code, drawn characters, and level layouts. It is an independent learning project and is not affiliated with New Eich Games.

## Run locally

Install Node.js 20 or newer, then run `npm install` and `npm start`. Open `http://localhost:8080` in two browser windows to try online rooms. For internet play, deploy the Node server to a host that supports WebSockets. `Dockerfile` and `render.yaml` are included for a small hosted deployment.

## Controls

- Player 1: `W` hop left, `E` hop right, `R` use a burst.
- Player 2: `I` hop left, `O` hop right, `P` use a burst.
- Online players use the Player 1 keys.

## Modes

- Solo scramble against three bots.
- Couch co-op for two players.
- Online rooms for up to four players.
- Time trial with a locally saved best run.

The eight tracks and twelve selectable characters are original additions. The control layout and broad movement-race premise are inspired by the public permission statement from New Eich Games. No original game assets or production source are included.

## Scope of this prototype

The current build includes room creation, room joining, four-player server-authoritative movement, collision, pits, platforms, finish states, track selection, and reconnect-safe room cleanup. It is a foundation for a fuller release. Account systems, matchmaking, moderation, persistence, anti-cheat, mobile controls, and a production monitoring setup still need to be added before public launch.
