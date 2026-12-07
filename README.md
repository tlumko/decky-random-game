# decky-random-game

Decky Loader plugin for Steam Deck that opens a random game page from your Steam library.

Frontend-only plugin (no Python backend process).

## Build

```bash
npm install
npm run typecheck
npm run build
```

This produces `dist/index.js`.

## Package & Install on Steam Deck

Create an installable zip:

```bash
npm run zip
```

**Install from ZIP**: copy `out/decky-random-game.zip` to the Deck, enable **Developer Mode** in Decky Loader settings, and install it from the Developer tab.
Then reload the plugin from Decky's Developer tab.
