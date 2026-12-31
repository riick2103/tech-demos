# Stageshow Studio

A single-user studio for three looping faux-product scenes and a bento grid, built with [Stageshow](https://benji.org/stageshow) by Benji Taylor.

Pick a scene, play or scrub the timeline, edit the product name, headline, accent and look, then export a PNG still or a browser-recorded WebM of the loop. Preferences stay in `localStorage`. There is no backend and no API key.

## Run

```bash
cd apps/stageshow-studio
bun install
bun run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

```bash
bun test
bun run build
```

## What it shows

- **Assign** — command-menu assignment of a task to Maya Chen
- **Design** — select a button, open its fill, drag the hue
- **Swipe** — archive a message with a phone swipe
- **Bento** — the three stories composed as one features grid

Looks: light, dark, blueprint, glass.

## Stageshow

Stageshow is an agent skill, not an npm package. This app vendors the kit at `src/stageshow/kit` (MIT, see `src/stageshow/LICENSE`), which is the documented install: copy `kit/` into the project and import from it.

Scenes run in `scene.html` with the kit's virtual clock, so the studio can pause, scrub and change speed while its own UI stays live.
