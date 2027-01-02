# Contributing to Root Native UI

Thanks for your help. This project is a `pnpm` monorepo with shared packages and an Expo example app. Keep each change small, and make sure a reviewer can check it.

## Before you start

Comment on the issue that you want to work on. Wait until a maintainer assigns it to you, and then start. Then two people don't do the same work.

A bot checks this on each pull request that fixes an issue. Put `Fixes #<number>` in the description of the pull request.

## Development Stack

| Tool | Version |
| --- | --- |
| Node.js | 24 (the version in `.nvmrc`) |
| pnpm | 10.x |
| Expo SDK | 58 |
| React Native | 0.88.2 |
| React | 19.3.0 |
| TypeScript | 5.x (strict) |

## Setup

```bash
git clone https://github.com/rootnative/ui.git
cd ui
pnpm install
pnpm run build
```

## Workflow

1. Create a feature branch from `main`.
2. Change the source in `packages/core/src` or `packages/material3/src`.
3. Build the packages with `pnpm run build`.
4. Check the change in the example app (`pnpm run example`).
5. Run `pnpm run lint` and `pnpm run format` before you open a PR.

## Proof that the change runs

Run your change on a device, a simulator, or an emulator before you open a pull request. You can use AI to write the code, but run it yourself.

Add both of these to the description:

- A screenshot or a video. For a gesture or an animation, add a video. Edit the description in the browser, and drop the file in.
- A line that says where you ran it, such as `Tested on: iPhone 16 simulator, iOS 18.6`.

A bot checks this on a pull request that changes the code of a package or the example app. If your change has nothing to show, say so in the description. A maintainer then turns the check off.

## Useful Commands

| Command | Description |
| --- | --- |
| `pnpm run build` | Builds all packages. |
| `pnpm run check` | Runs the lint and the type check. |
| `pnpm run typecheck` | Type-checks all packages. |
| `pnpm run test` | Runs all tests. |
| `pnpm run lint` | Lints all packages. |
| `pnpm run format` | Formats the code with Prettier. |
| `pnpm run example` | Starts the Expo dev server of the example app. |
| `pnpm run docs:dev` | Starts the docs site. The first run exports the example app for the demo on the home page. |
| `pnpm run clean` | Removes the build output. |
| `pnpm --filter @rootnative/core build` | Builds only the core package. |
| `pnpm --filter @rootnative/material3 build` | Builds only the Material Design 3 package. |

To start the example app on one platform, run `pnpm --filter example ios`, `android`, or `web`.

## Code Style

- No semicolons, single quotes, trailing commas (see `.prettierrc`).
- A component exports its types, its styles, and its component from separate files (`types.ts`, `styles.ts`, `ComponentName.tsx`).
- In `packages/material3`, read theme values with `useMaterialTheme()` from `internal/useMaterialTheme`. It also works when the app passes a theme that isn't an MD3 theme. Lint refuses `useTheme()` there.
