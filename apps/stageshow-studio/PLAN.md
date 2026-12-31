# Stageshow Studio

## Goal

A single-user studio that shows what Benji Taylor's Stageshow kit can do: three polished looping faux-product scenes and a bento grid, with timeline controls, live look/branding edits, and one-click PNG and video export.

## MVP

One user opens the app, picks a scene (assign a task, edit a design, phone swipe, or the bento grid combining them), watches it loop, and uses the timeline to play, pause, replay, scrub and change speed. They rename the faux product, edit the headline, pick an accent color and switch the look between light, dark, blueprint and glass — the scene updates live. They export the current frame as a PNG and record a video of the loop in the browser. Their settings survive a reload via localStorage. Runs with `cd apps/stageshow-studio && bun install && bun run dev`.

### Out of scope

- Authentication, accounts, or any multi-user features.
- A backend, API keys, or network calls at runtime.
- A scene editor or script authoring UI — the three scenes and grid are fixed compositions; only branding and look are editable.
- Frame-accurate offline video encoding (WebCodecs) — the browser-recorded WebM is the MVP export.
- Mobile-first editing UI (scenes ship compact designs, but the studio targets desktop).

## Tasks

- [x] Plan written to PLAN.md (this file).
- [x] Scaffold runs: `bunfig.toml` with `minimumReleaseAge = 259200` written first, then `bunx create-vite` (react-ts) with no install, nested `.git` removed, `bun install` succeeds, Tailwind v4 + shadcn/ui initialized with a minimalist (neutral) preset. Verify: `bun run dev` serves the default page.
- [x] Stageshow kit vendored under `src/stageshow/kit` with MIT attribution, and a `scene.html` iframe entry that installs the kit's virtual clock and renders one scene. Verify: opening `/scene.html?scene=assign` shows a looping scene.
- [x] Three scenes built from the closest gold examples and reshaped into one faux product ("Relay" by default): assign-a-task (from `linear`'s command-menu assignment), design-edit (from `figma`'s canvas + color picker), phone swipe (from `swipe`). Verify: each loops seamlessly in the studio with no console warnings about loop seams.
- [x] Bento grid view combining the three stories plus stat/object tiles, following `bento`'s one-hero rule. Verify: grid renders as one composition, only some tiles show UI chrome.
- [x] Timeline controls wired over postMessage to the iframe's virtual clock: play, pause, replay, scrub (restart + advance to time), speed 0.5/1/1.5/2. Verify: pausing freezes the scene but not the studio UI; scrubbing to a time lands on the right beat.
- [x] Branding and look controls: product name, headline, accent color, look (light / dark / blueprint / glass), persisted to localStorage and restored on reload. Verify: edits apply live; reload keeps them.
- [x] Export: PNG still of the current frame (html-to-image inside the scene iframe) and a browser-recorded WebM of one loop (canvas stream + MediaRecorder). Verify: both downloads open and look right.
- [x] Minimal `bun test` coverage for the critical logic: preferences serialization/migration and the scrub/transport reducer. README.md with run instructions. Verify: `bun test` passes.

## Stack

- Bun + `bunx create-vite` (react-ts): the required runtime and the official scaffold for a client-only React + TypeScript app — no server needed, so Vite beats Next.js here.
- React 19 + TypeScript: what create-vite ships; the Stageshow kit is plain React and works unchanged.
- Stageshow kit (vendored from `benjitaylor/skills`, MIT): the real kit as documented — `SKILL.md` says "Copy `kit/` into the project and import from `kit/index.ts`"; there is no npm package, so vendoring is the documented install.
- Tailwind v4 + shadcn/ui (neutral preset): required UI layer; shadcn blocks cover the toolbar, selects, sliders and popovers without custom UI.
- Scene-in-iframe with the kit's `installVirtualClock()`: the kit's own playground pattern — the iframe owns virtual time so the studio gets true pause/scrub/speed while its own UI stays live, and Tailwind's preflight never leaks into scene CSS.
- html-to-image + MediaRecorder: DOM-to-PNG for stills; a canvas stream fed by rasterized frames for browser-recorded WebM, no backend.
- bun test: built-in runner for the few critical-logic tests.

## Deferred

- Frame-accurate video export with WebCodecs (step the virtual clock per encoded frame) and MP4 muxing.
- More scenes (dashboard spike, AI chat) and a scene-duplication flow.
- Custom design-token import (map a real product's tokens onto the kit, as `references/looks.md` describes).
- GIF export and social-size crops (OG image, 4:5).
- Shareable URL state (encode preferences in the query string).

## Notes on availability

Stageshow is distributed as an agent skill (`npx skills add benjitaylor/skills --skill stageshow`), not an npm package. The documented way to use the kit in an app is to copy `kit/` into the project, which is what this app does (vendored at `src/stageshow/kit`, MIT-licensed, with attribution in `README.md`). Scenes are adapted from the skill's gold examples per its workflow ("Start from an example"), reshaped into this app's own faux product rather than another product's identity.

The bento view is one Stage at a fixed design size so the studio timeline has a single loop. The skill prefers one Stage per tile on a reflowing docs page; this grid is a captured composition instead.

Video export records at 1× pixel ratio and 30 fps so MediaRecorder keeps real-time pacing. PNG stills stay at 2×.

## Progress

- Plan, scaffold, vendored kit, four scenes, timeline, branding, looks, PNG and WebM export, tests, and README are in place.
- Verified in the browser: each scene loops, pause/replay/scrub/speed, live branding and all four looks, localStorage reload, PNG download, and a WebM whose duration matches the loop.
- `bun test` (8) and `bunx tsc -b` pass.
