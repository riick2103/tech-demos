# Agent instructions

Plan every demo with [skills/project-planning/SKILL.md](skills/project-planning/SKILL.md).

## Scope

- Only add or change files under `apps/<slug>/` for the demo being built.
- Never create new repositories. All demos live in this monorepo.
- Never edit `tracking/` or other apps.

## Building a demo

- Each app must be self-contained, with its own `package.json`, lockfile, and `bunfig.toml`. Commit the lockfile.
- In each app's `bunfig.toml`, set the following before installing any dependencies:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

- Start from an official scaffold using `bunx create-*` (for example, `bunx create-next-app`). Use non-interactive options, skip the scaffolder's initial dependency install, and create the app's `bunfig.toml` before running `bun install`. Remove any nested Git repository created by the scaffolder.
- Build the UI with shadcn/ui using a minimalist preset.
- Make sure the demo runs from its app directory with `bun install` and `bun run dev`.
- Keep the goal, MVP scope, tasks, stack, and progress in `apps/<slug>/PLAN.md`, and update it as the demo changes.

## Pull requests

- Open exactly one pull request per demo against `main`. Push follow-up changes to the same pull request.
- Attach at least one screenshot and at least one video of the running app to the pull request.
- Describe what the demo shows, how to run it, and any environment variables it needs. Never commit secrets.
