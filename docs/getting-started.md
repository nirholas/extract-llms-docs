# Getting started with extract-llms-docs

llm.energy - Extract documentation for AI agents from any site with llms.txt support

## Install

llm.energy is an application, not a library, so there is nothing to `npm install` into your own project. Use the hosted app at https://llm.energy, or run your own copy (Node.js 20.9 or later):

```bash
git clone https://github.com/nirholas/extract-llms-docs.git
cd extract-llms-docs
pnpm install
pnpm dev   # http://localhost:3001
```

## Available commands

Available commands:

| Command | Runs |
|---|---|
| `npm run dev` | `next dev -p 3001` |
| `npm run build` | `next build` |
| `npm run start` | `next start -p ${PORT:-3001}` |
| `npm run lint` | `eslint .` |
| `npm run test` | `vitest` |
| `npm run typecheck` | `tsc --noEmit` |

## Next steps

- [Examples](./examples.md) shows runnable snippets.
- The [README](https://github.com/nirholas/extract-llms-docs#readme) is the complete reference.
- Found a problem? [Open an issue](https://github.com/nirholas/extract-llms-docs/issues).
