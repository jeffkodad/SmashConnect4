# SmashConnect4

A local fighter-select board. Add players, each with a color, then pick a player and click fighters to claim them in that player's color.

## Run

Open `index.html` in a browser:

```sh
open index.html
```

Nothing to install. Players and claims are saved in the browser's local storage, so they survive a refresh.

## Use

- **Add a player**: type a name, pick a color, press Add. Click a player's swatch to change their color later.
- **Claim a fighter**: select a player (click them or press 1–9), then click a fighter.
- **Release**: click your own fighter again, or right-click any fighter to clear it.
- **Undo**: the Undo button or Cmd+Z.

## The board image

The board is your own screenshot of the select screen, cropped to the fighter grid, at `assets/select-screen.png`. It is listed in `.gitignore`, so it stays on this machine and is not pushed.

Clickable regions are laid over each fighter using the pixel positions in `BOARD` in `roster.js`. If you swap in a different screenshot, crop it to the grid the same way, or update those numbers to match.
