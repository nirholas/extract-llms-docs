# Changelog

All notable changes to llm.energy will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- MCP server 2.0.0, published to npm as `@nirholas/extract-llms-docs`: search, linked pages, paging, Streamable HTTP and protection against requests to internal addresses. See [mcp-server/CHANGELOG.md](mcp-server/CHANGELOG.md)
- Site discoverability: canonical links, Open Graph and Twitter cards, JSON-LD (`WebSite`, `SoftwareApplication`, `SoftwareSourceCode`), `robots.txt` that allows search and AI crawlers, `sitemap.xml`, a generated `/og.png` share image, `/llms-full.txt` and `/.well-known/security.txt`
- README FAQ and quick start; `AGENTS.md` build, test and lint commands
- `mcp-server/package.json`: `mcpName`, `homepage`, `bugs` and `repository.directory`; `server.json` lists the hosted streamable-http endpoint and uses the schema's icon array
- `examples/extract-docs.mjs`: runnable script that validates a site, extracts its llms.txt and writes the markdown files to disk
- ESLint flat config (`eslint.config.mjs`) for Next.js 16
- `skippedSources` in extract, split and batch responses: files left out because they were over the size limit

### Changed
- Tailwind CSS 4: the theme moved from `tailwind.config.ts` into `src/app/globals.css`, and `@tailwindcss/postcss` replaces `autoprefixer`. Browsers older than Safari 16.4, Chrome 111 and Firefox 128 are no longer supported
- Major updates to tsParticles 4, framer-motion 15, lucide-react 1, nanoid 6, tailwind-merge 3 and Vitest 5. lucide-react no longer has brand icons, so the GitHub mark is now `src/components/GithubIcon.tsx`
- The app runs on Cloudflare Workers through the OpenNext adapter (`npm run cf:deploy`) instead of Cloud Run
- One request loads at most 10 MB of documentation. A larger `llms-full.txt` is skipped in favor of `llms.txt`; if nothing fits, the API returns HTTP 413
- README, `docs-site` API reference and MCP tool reference rewritten against the code: real 8 tools and 3 prompts, 30 requests per minute rate limit, real response shapes
- License wording on the site, README, `llms.txt` and `mcp-server/README.md` now says proprietary, matching `LICENSE`
- `pnpm lint` runs `eslint .` because `next lint` was removed in Next.js 16
- pnpm overrides moved from `package.json` to `pnpm-workspace.yaml`, where current pnpm reads them
- `/api/download` returns HTTP 400 for unsupported formats instead of serving markdown labelled as that format

### Fixed
- Header, footer and hero GitHub links pointed at an unrelated repository; they now point at this one
- Removed instructions for an `npm install llms-forge` library and an `npx @nirholas/extract-llms-docs` CLI that do not exist
- Batch progress elapsed time kept counting only when an item changed status; it now ticks every second
- Data-fetching effects no longer set state after unmount
- README and docs showed `POST /api/validate` and `format=zip`, which the API does not implement

## [1.1.0] - 2026-01-16

### Added

#### Infrastructure
- **Caching**: LRU cache with TTL support for extraction results
  - Reduces redundant fetches for frequently accessed sites
  - Configurable TTL (default: 5 minutes)
  - Cache statistics endpoint for monitoring
  
- **Rate Limiting**: IP-based rate limiting for API protection
  - Sliding window algorithm
  - Default: 30 requests per minute
  - Proper HTTP headers (X-RateLimit-*)
  - 429 responses with Retry-After header

- **Validation Endpoint**: `/api/validate` to check if a site has llms.txt
  - Quick HEAD request validation
  - Separate cache with shorter TTL

#### Features
- **Site Directory**: Browse known llms.txt-compatible sites
  - Categorized by type (AI, Developer Tools, Documentation, Cloud)
  - Search and filter functionality
  - Site suggestion form

- **Batch Processing**: Process multiple URLs at once
  - `/api/batch` endpoint
  - Parallel processing with concurrency limits
  - Progress tracking
  - Combined ZIP download

- **Export Formats**: Support for multiple output formats
  - Markdown (default)
  - JSON with structured metadata
  - YAML export

- **llms.txt Generator**: Tool to create llms.txt files
  - Wizard-based UI
  - Section editor with drag-and-drop
  - Live preview
  - Download generated file

#### Developer Experience
- **Shared Core Package**: `@llm-energy/core` 
  - Deduplicated parser code between web app and MCP server
  - Shared types for consistency
  - Reusable generator functions

- **Testing**: Comprehensive test suite with Vitest
  - Unit tests for parser, cache, rate limiter, generators
  - 80%+ code coverage target
  - Test commands: `pnpm test`, `pnpm test:coverage`

#### UI Improvements
- **Syntax Highlighting**: Code blocks in preview
- **Mobile Responsiveness**: Improved download experience on mobile
- **Icon Cleanup**: Replaced emojis with Lucide icons throughout

### Changed
- Updated Stats component to show real metrics (removed fake numbers)
- Improved error messages with more helpful guidance
- Enhanced loading states with skeleton components

### Fixed
- Mobile layout issues in OutputSection
- Accessibility improvements (focus states, aria-labels)
- TypeScript strict mode compliance

### Technical Debt
- Consolidated duplicate code into shared package
- Added JSDoc comments to public functions
- Removed unused dependencies

## [1.0.0] - 2026-01-01

### Added
- Initial release of llm.energy
- Extract documentation from llms.txt files
- Parse into organized markdown sections
- Generate AGENT-GUIDE.md for AI assistants
- ZIP download functionality
- MCP Server for programmatic access
- Dark theme with cyber-green accents
- Particle background animations
