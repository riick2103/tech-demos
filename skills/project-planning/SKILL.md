---
name: project-planning
description: Plan an MVP-first tech demo built with Bun and shadcn/ui.
---

# Project planning

Use this skill to plan a demo, and save the resulting plan to `apps/<slug>/PLAN.md`.

## Planning steps

1. **Clarify the goal.** State in one sentence what the demo shows and what the viewer should learn or experience.
2. **Define a single-user MVP.** Describe the smallest end-to-end flow for one user. List explicit outs: features that will not be built. Leave out authentication, multi-user features, and production infrastructure unless they are essential to the demo.
3. **Write vertical slices.** Break the MVP into a short ordered list of outcome-oriented tasks. Each task delivers something the user can see or do, end to end, with a clear completion check.
4. **Choose one opinionated framework.** Pick a single framework that fits the demo and follow its conventions. Default to Next.js with the App Router and TypeScript unless the demo needs something else. Use Bun for installation, scripts, and tests.
5. **Start from an official scaffold.** Use `bunx create-*`, such as `bunx create-next-app`, with its skip-install option. Before any install, write `apps/<slug>/bunfig.toml`:

   ```toml
   [install]
   minimumReleaseAge = 259200
   ```

   This requires package releases to be at least three days old. Then run `bun install` inside the app.
6. **Use shadcn/ui.** Initialize shadcn/ui with a minimalist preset. Start from existing shadcn blocks and adapt them instead of building custom UI from scratch.
7. **Keep checks minimal.** Write only a few tests for the core user flow or essential logic. Use at most a simple git hook for quick checks, confined to the app so that other apps are unaffected; skip hooks if they would change root-level configuration.

## Output shape

```markdown
# <Demo name>

## Goal

<One sentence.>

## MVP

<Single-user end-to-end flow.>

### Out of scope

- <Explicit exclusion.>

## Tasks

- [ ] <Outcome-oriented vertical slice and how to verify it.>

## Stack

- <Scaffold, framework, library, or UI choice>: <one-line rationale.>

## Deferred

- <Idea or improvement that can be added later.>
```
