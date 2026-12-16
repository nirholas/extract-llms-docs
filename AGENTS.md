# extract-llms-docs Development Guidelines

> Extract documentation for AI agents from any site with llms.txt support. Features MCP server, REST API, batch processing, and multiple export formats.

## Project Overview

extract-llms-docs (llm.energy) is a Next.js 16 / React 19 / Tailwind web app, REST API and MCP server written in TypeScript. See the README for full documentation. The software is proprietary (see `LICENSE`), not open source.

### Commands

Requires Node.js 20.9 or later and pnpm (the repo ships `pnpm-lock.yaml`).

- `pnpm install` installs dependencies.
- `pnpm dev` starts the app on http://localhost:3001.
- `pnpm lint` runs `eslint .`.
- `pnpm typecheck` runs `tsc --noEmit`.
- `pnpm test:run` runs the Vitest suite once (`pnpm test` watches).
- `pnpm build` runs `next build`; `pnpm start` serves it on `PORT` (default 3001).
- MCP server: `cd mcp-server && npm install && npm test`, then `node dist/cli.js` (stdio) or `node dist/cli.js --http`.
- Docs site: `pnpm docs:install` then `pnpm docs:build` (MkDocs, writes `public/docs`).

### Layout

- `src/app/**`: pages (`/`, `/extract`, `/batch`, `/directory`, `/generator`, `/install-generator`), `api/**` route handlers, `robots.ts`, `sitemap.ts` and the `og.png` route.
- `src/lib/seo.ts`: shared canonical and Open Graph metadata. Page routes are client components, so their metadata lives in each route's `layout.tsx`.
- `public/`: static files served at the site root (`llms.txt`, `llms-full.txt`, `.well-known/security.txt`) and the built docs in `public/docs`.
- `mcp-server/`: the MCP server, published to npm as `@nirholas/extract-llms-docs`. Its version must match in `package.json` and the root `server.json` (twice). `docs-site/`: MkDocs sources for docs.llm.energy.

### Terminal Management

- **Always use background terminals** (`isBackground: true`) for every command so a terminal ID is returned
- **Always kill the terminal** after the command completes, whether it succeeds or fails, never leave terminals open
- Do not reuse foreground shell sessions, stale sessions block future terminal operations in Codespaces
- In GitHub Codespaces, agent-spawned terminals may be hidden, they still work. Do not assume a terminal is broken if you cannot see it
- If a terminal appears unresponsive, kill it and create a new one rather than retrying in the same terminal

## Contributing

- Follow the existing code style
- Test changes before submitting PRs
- Update documentation when adding features
- See [CONTRIBUTING.md](CONTRIBUTING.md) for full guidelines

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes, APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev`, verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
