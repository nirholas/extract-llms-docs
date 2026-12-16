# llm.energy

<p align="center">
  <strong>llm.energy (extract-llms-docs) is a web app, REST API and MCP server that extracts llms.txt and install.md documentation from any website into agent-ready markdown, JSON, YAML or ZIP files for AI agents and LLMs.</strong>
</p>
<p align="center">
  <a href="https://llm.energy">llm.energy</a>
</p>

<p align="center">
  <a href="https://docs.llm.energy">docs.llm.energy</a>
</p>


<p align="center">
  <a href="https://llm.energy"><img src="https://img.shields.io/badge/🌐_Website-llm.energy-black?style=for-the-badge" alt="Website" /></a>
  <a href="https://docs.llm.energy/"><img src="https://img.shields.io/badge/📚_Docs-Read_Docs-black?style=for-the-badge" alt="Documentation" /></a>
  <a href="https://github.com/nirholas/extract-llms-docs/tree/main/mcp-server"><img src="https://img.shields.io/badge/MCP_Server-run_from_source-black?style=for-the-badge&logo=modelcontextprotocol" alt="MCP server, run from source" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/License-Proprietary-lightgrey" alt="Proprietary License" />
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs Welcome" />
</p>

## Quick start

Use the hosted app at [llm.energy](https://llm.energy), or call the API directly. No account and no API key are needed for extraction:

```bash
# Does the site publish llms.txt?
curl "https://llm.energy/api/validate?url=docs.stripe.com"

# Extract it into sections, a full document and an agent guide
curl -X POST https://llm.energy/api/extract \
  -H "Content-Type: application/json" \
  -d '{"url": "docs.stripe.com"}'
```

## 📖 Overview

llm.energy is a web application and MCP server that fetches, parses, and organizes documentation from websites implementing the llms.txt and install.md standards. It transforms raw documentation into structured, agent-ready formats optimized for large language models, AI assistants, and developer tooling.

| Standard | Description | Learn More |
|----------|-------------|------------|
| **llms.txt** | Machine-readable documentation for AI systems | [llmstxt.org](https://llmstxt.org) |
| **install.md** | LLM-executable installation instructions | [installmd.org](https://installmd.org) |

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 🔍 **Smart Detection** | Automatically finds `llms.txt`, `llms-full.txt`, and `install.md` |
| 📄 **Organized Output** | Splits content into individual markdown files by section |
| 🤖 **Agent-Ready** | Includes `AGENT-GUIDE.md` optimized for AI assistants |
| 📦 **Multiple Formats** | Export as Markdown, JSON, YAML, or ZIP archive |
| 🔌 **MCP Server** | Integrate with Claude Desktop, Cursor, and more |
| ⚡ **Batch Processing** | Process multiple URLs simultaneously |
| 📚 **Site Directory** | Browse 19 curated llms.txt-enabled websites |
| ✏️ **llms.txt Generator** | Create your own llms.txt files with a guided wizard |
| 🚀 **install.md Generator** | AI-powered: generate from GitHub repos, docs URLs, or manually |

---

## 🎯 Use Cases

```
─────────────────────────────────────────────────────────────────
                                                                 
   📝 Feed docs to AI coding assistants (Cursor, Windsurf)       
   🤖 Build context-aware AI agents with up-to-date docs         
   🔄 Create documentation pipelines for RAG systems            
   📦 Aggregate docs from multiple sources automatically        
   ✏️  Generate llms.txt/install.md for your own projects       
   🚀 Auto-generate install.md from any GitHub repo             
                                                                 
─────────────────────────────────────────────────────────────────
```

---

## 🚀 install.md Generator

Generate LLM-executable installation instructions from any source:

| Mode | Description | Use Case |
|------|-------------|----------|
| **From GitHub** | Analyze any public GitHub repo and generate install.md | Perfect for creating install.md for existing projects |
| **From URL** | Extract from any documentation page | Convert existing docs to install.md format |
| **Manual** | Build from scratch with guided wizard | Full control over every detail |

### How It Works

1. **GitHub Mode**: Analyzes README, package.json/pyproject.toml/Cargo.toml, GitHub Actions, and releases
2. **URL Mode**: Scrapes documentation pages, detects platforms (Mintlify, Docusaurus, GitBook, etc.)
3. **AI Synthesis**: Uses Claude to generate a properly formatted install.md. This step needs `ANTHROPIC_API_KEY` on the server; the hosted llm.energy instance does not have one configured (checked 2026-12-10), so for now run the app yourself with a key to use it.

### Quick Example

```bash
# Generate install.md for any GitHub project
curl -X POST https://llm.energy/api/generate-install \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/anthropics/anthropic-sdk-python", "type": "github"}'
```

Visit **[llm.energy/install-generator](https://llm.energy/install-generator)** to use the web interface.

---

## 📚 Documentation

Full documentation is available at **[llm.energy/docs](https://docs.llm.energy/)**

---

## 🚀 Installation

### Web Application

Visit [llm.energy](https://llm.energy) to use the hosted version.

### Local Development

Requires Node.js 20.9 or later (Next.js 16) and [pnpm](https://pnpm.io).

```bash
# Clone the repository
git clone https://github.com/nirholas/extract-llms-docs.git
cd extract-llms-docs

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

🌐 The application runs on **http://localhost:3001**

### Quickstart: extract docs from a real site

With the dev server running (or against the hosted API, which is the default), run the example script. It checks that the site publishes `llms.txt`, extracts it, and writes the agent guide, the full document and one markdown file per section:

```bash
node examples/extract-docs.mjs docs.stripe.com --base http://localhost:3001 --out ./stripe-docs
# Found standard llms.txt at https://docs.stripe.com/llms.txt
# Wrote 30 files (49567 tokens) to ./stripe-docs
```

See [examples/README.md](examples/README.md) for the full walkthrough.

### MCP Server

<details>
<summary>📦 <strong>Click to expand MCP Server setup</strong></summary>

The MCP server is not published to npm yet. Build it from this repository, then point your MCP client at the built file (Claude Desktop, Cursor, etc.):

```bash
git clone https://github.com/nirholas/extract-llms-docs.git
cd extract-llms-docs/mcp-server
npm install
npm run build
```

Then add (use the real absolute path to your clone):

```json
{
  "mcpServers": {
    "llm-energy": {
      "command": "node",
      "args": ["/absolute/path/to/extract-llms-docs/mcp-server/dist/index.js"]
    }
  }
}
```

See [MCP Server Documentation](https://docs.llm.energy/mcp-server/installation/) for detailed setup.

</details>

---

## 🔌 API Reference

<details>
<summary><strong>POST /api/extract</strong> - Extract documentation from a URL</summary>

```bash
curl -X POST https://llm.energy/api/extract \
  -H "Content-Type: application/json" \
  -d '{"url": "docs.anthropic.com"}'
```

The response has `url`, `sourceUrl`, `rawContent`, `documents` (each with `filename`, `title`, `content` and `tokens`), `fullDocument`, `agentGuide` and `stats` (`totalTokens`, `documentCount`, `processingTime`). It is limited to 30 requests per minute per IP and cached for 5 minutes.

</details>

<details>
<summary><strong>GET /api/validate</strong> - Check if URL has llms.txt support</summary>

```bash
curl "https://llm.energy/api/validate?url=docs.stripe.com"
# {"exists":true,"type":"standard","size":0,"url":"https://docs.stripe.com/llms.txt"}
```

</details>

<details>
<summary><strong>POST /api/batch</strong> - Process multiple URLs</summary>

```bash
curl -X POST https://llm.energy/api/batch \
  -H "Content-Type: application/json" \
  -d '{"urls": ["docs.anthropic.com", "docs.stripe.com"]}'
```

</details>

<details>
<summary><strong>GET /api/download</strong> - Download in various formats</summary>

```bash
# Formats: markdown (default), json, yaml. Other values return HTTP 400.
curl "https://llm.energy/api/download?url=docs.stripe.com&format=json" -o stripe-docs.json
```

ZIP bundles of the split markdown files are built by the web app at `/extract`. From a script, call `/api/extract` and write the files yourself, as [examples/extract-docs.mjs](examples/extract-docs.mjs) does.

</details>

<details>
<summary><strong>POST /api/generate-install</strong> - AI-generate install.md from GitHub or docs URL</summary>

```bash
# Generate from a GitHub repository
curl -X POST https://llm.energy/api/generate-install \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/anthropics/anthropic-sdk-python", "type": "github"}'

# Generate from a documentation URL
curl -X POST https://llm.energy/api/generate-install \
  -H "Content-Type: application/json" \
  -d '{"url": "https://docs.anthropic.com/en/docs/quickstart", "type": "docs"}'

# Analyze only (preview mode)
curl "https://llm.energy/api/generate-install?url=https://github.com/anthropics/anthropic-sdk-python&type=github"
```

</details>

📖 **[Full API Reference →](https://docs.llm.energy/api-reference/)**

---

## 🤖 MCP Server Tools

The MCP server exposes the following tools for AI agents:

| Tool | Description |
|------|-------------|
| `extract_documentation` | Extract and parse a site's llms.txt into sections, a full document and an agent guide, and cache the result |
| `fetch_llms_txt` | Fetch the raw llms.txt or llms-full.txt without parsing |
| `get_document_section` | Get one section of a previously extracted site by filename |
| `list_extracted_documents` | List the sections of a previously extracted site |
| `get_full_documentation` | Get the consolidated `llms-full.md` of a previously extracted site |
| `get_agent_guide` | Get the generated `AGENT-GUIDE.md` of a previously extracted site |
| `verify_llms_txt` | Check whether a site has a valid llms.txt and get file info |
| `discover_documentation_urls` | Probe the root domain, docs subdomain and common paths for llms.txt |

The `get_*` and `list_*` tools read results cached in memory by `extract_documentation` in the same server session. The server also exposes the prompts `extract_and_summarize`, `find_api_reference` and `getting_started_guide`.

---

## FAQ

**What is llm.energy?**
A Next.js web app, REST API and MCP server. Given a documentation site, it finds `llms-full.txt`, `llms.txt` or `install.md`, splits it into one markdown file per section, adds an `AGENT-GUIDE.md` for AI assistants and counts tokens.

**Is it free? Do I need an API key?**
The hosted app and API at llm.energy are free to use with no account and no key for extraction, validation, batch and download. Requests are rate limited per IP (30 per minute on `/api/extract`, `/api/validate` and `/api/batch`). The install.md generator calls Claude and needs `ANTHROPIC_API_KEY` on the server, so it does not work on the hosted instance today.

**Is it open source?**
No. The code is public on GitHub, but the [LICENSE](LICENSE) is proprietary and all rights are reserved. Ask the owner for permission before reusing it.

**How do I install the MCP server in Claude Desktop, Claude Code or Cursor?**
It is not published to npm. Build `mcp-server/` from source (see [MCP Server](#mcp-server)), then point the client at `dist/index.js`. For Claude Code: `claude mcp add llm-energy -- node /absolute/path/to/extract-llms-docs/mcp-server/dist/index.js`. Or skip the build and use the hosted HTTP gateway under [Live HTTP Deployment](#-live-http-deployment).

**What if a site has no llms.txt?**
`/api/validate` and the MCP `verify_llms_txt` tool report `exists: false`, and `/api/discover` (MCP: `discover_documentation_urls`) probes common documentation hosts and paths. Nothing is generated for sites that publish no file; use the [llms.txt generator](https://llm.energy/generator) to write one.

**Which export formats are supported?**
Markdown, JSON and YAML from `GET /api/download` (other values return HTTP 400 in the current source), and a ZIP of the split files from the web app at `/extract`.

**How many sites can I process at once?**
`POST /api/batch` takes up to 50 URLs per request and processes 5 at a time.

**Where is the full documentation?**
At [docs.llm.energy](https://docs.llm.energy/), plus [llms.txt](https://llm.energy/llms.txt) and [llms-full.txt](https://llm.energy/llms-full.txt) for agents.

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        llm.energy                                │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐               │
│  │   Web App   │  │  REST API   │  │ MCP Server  │               │
│  │  (Next.js)  │  │  /api/*     │  │   (stdio)   │               │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘               │
│         │                │                │                      │
│         └────────────────┼────────────────┘                      │
│                          │                                       │
│                   ┌──────▼──────┐                                │
│                   │    Core     │                                │
│                   │  - Parser   │                                │
│                   │  - Extractor│                                │
│                   │  - Cache    │                                │
│                   └──────┬──────┘                                │
│                          │                                       │
│         ┌────────────────┼────────────────┐                      │
│         ▼                ▼                ▼                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐               │
│  │  llms.txt   │  │ install.md  │  │   Sitemap   │               │
│  └─────────────┘  └─────────────┘  └─────────────┘               │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

<details>
<summary>📁 <strong>Project Structure</strong></summary>

```
extract-llms-docs/
├── src/
│   ├── app/              # Next.js pages and API routes
│   │   ├── api/          # REST API endpoints
│   │   │   ├── extract/  # Documentation extraction API
│   │   │   ├── generate-install/  # AI-powered install.md generation
│   │   │   └── ...       # Other API endpoints
│   │   ├── extract/      # Extraction interface
│   │   ├── batch/        # Batch processing page
│   │   ├── directory/    # Site directory browser
│   │   ├── generator/    # llms.txt generator wizard
│   │   └── install-generator/  # install.md generator with tabs
│   ├── components/       # React UI components
│   │   └── install-generator/  # GitHubTab, UrlTab, Preview
│   ├── lib/              # Core utilities
│   │   ├── github-analyzer.ts  # GitHub repo analysis
│   │   ├── docs-analyzer.ts    # Documentation URL scraping
│   │   └── ...           # Parser, extractor, cache
│   ├── hooks/            # React hooks
│   └── types/            # TypeScript definitions
├── packages/core/        # Shared parser and types
├── mcp-server/           # MCP server package
└── docs-site/            # MkDocs documentation source
```

</details>

---

## 🛠️ Technology Stack

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer-Motion-purple?logo=framer" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/MCP-SDK-green" alt="MCP SDK" />
  <img src="https://img.shields.io/badge/Vitest-Testing-yellow?logo=vitest" alt="Vitest" />
</p>

---

## ⚙️ Configuration

All environment variables are optional. The app runs without them. Copy `.env.example` to
`.env.local` and fill in only what you need:

```bash
cp .env.example .env.local
```

| Variable | Used by | Default | Purpose |
|----------|---------|---------|---------|
| `ADMIN_KEY` | `/api/cache` | _unset_ | Value the `x-admin-key` header must match for cache management. `DELETE` and `POST` return `500` when it is unset (`GET` returns cache statistics without a key). Production reads it from Secret Manager (`llm-energy-admin-key`). |
| `ANTHROPIC_API_KEY` | `/api/generate-install` | _unset_ | Enables Claude-backed generation of `install.md`. The endpoint returns a configuration error without it. |
| `VERIFY_TIMEOUT_MS` | `/api/sites/verify` | `10000` | Per-site fetch timeout, in milliseconds. |
| `VERIFY_CACHE_TTL_MS` | `/api/sites/verify` | `300000` | How long verification results are cached, in milliseconds. |
| `HEALTH_TIMEOUT_MS` | `/api/sites/health` | `8000` | Timeout for site health probes, in milliseconds. |

---

## 🚀 Deployment

| Hostname | Serves | Hosted on |
|----------|--------|-----------|
| [llm.energy](https://llm.energy), `www.llm.energy` | The Next.js app and its `/api/*` routes | Cloud Run service `llm-energy`, fronted by the Cloudflare Worker `llm-energy-proxy` |
| [docs.llm.energy](https://docs.llm.energy) | MkDocs site built from [`docs-site/`](docs-site/) | Cloudflare Pages project `llm-energy` |

Redeploy commands, DNS layout and rollback: [docs/deploy-cloudflare.md](docs/deploy-cloudflare.md).

---

## 💻 Development

```bash
pnpm dev          # 🚀 Start development server
pnpm build        # 📦 Production build
pnpm start        # ▶️  Start production server
pnpm test         # 🧪 Run the Vitest suite in watch mode (pnpm test:run runs it once)
pnpm test:coverage # 📊 Tests with coverage report
pnpm typecheck    # ✅ TypeScript validation
pnpm lint         # 🔍 ESLint check
```

---

## 🔗 Related Projects

| Project | Description |
|---------|-------------|
| [llms.txt Standard](https://llmstxt.org) | Machine-readable documentation format |
| [install.md Standard](https://installmd.org) | LLM-executable installation format |
| [Model Context Protocol](https://modelcontextprotocol.io) | Protocol for AI tool integration |
| [MCP Servers Directory](https://github.com/modelcontextprotocol/servers) | Community MCP servers |

---

## 🌐 Sites with llms.txt Support

Browse **19 curated websites** with verified llms.txt support at [llm.energy/directory](https://llm.energy/directory)

Featured sites include:
- 🤖 Anthropic Documentation
- ⚡ Vercel Documentation  
- 💳 Stripe API Reference
- 🗄️ Supabase Docs
- 📘 Mintlify Documentation
- ...and more!

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. 🍴 Fork the repository
2. 🌿 Create a feature branch (`git checkout -b feature/amazing-feature`)
3. 💾 Commit your changes (`git commit -m 'Add amazing feature'`)
4. 📤 Push to the branch (`git push origin feature/amazing-feature`)
5. 🔀 Open a Pull Request

**Adding a site to the directory?** Edit [src/data/sites.ts](src/data/sites.ts) and submit a PR.

---

## 📄 License

Proprietary: Copyright 2026 nirholas, all rights reserved. The source is public to read, but it is not open source software and no rights are granted without the owner's written permission. See [LICENSE](LICENSE) for details.

---

## 🔗 Links

<p align="center">
  <a href="https://llm.energy">🌐 Website</a> •
  <a href="https://docs.llm.energy">📚 Documentation</a> •
  <a href="https://github.com/nirholas/extract-llms-docs">💻 GitHub</a> •
  <a href="https://github.com/nirholas/extract-llms-docs/tree/main/mcp-server">📦 MCP Server</a>
</p>

---

## 👤 Author

**Built by nich**

<p align="center">
  <a href="https://x.com/nichxbt">
    <img src="https://img.shields.io/badge/Twitter-@nichxbt-1DA1F2?logo=twitter&logoColor=white" alt="Twitter" />
  </a>
</p>

---

<p align="center">
  <sub>Made with ⚡ for the AI community</sub>
</p>

## Author

Built by nich - https://x.com/nichxbt

---

---

## 🌐 Live HTTP Deployment

**Extract LLMs Docs** is deployed and accessible over HTTP via [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports#streamable-http) transport, with no local installation required. This gateway is a separate, smaller tool set (5 tools) than the stdio server above (8 tools).

**Endpoint:**
```
https://modelcontextprotocol.name/mcp/extract-llms-docs
```

### Connect from any MCP Client

Add to your MCP client configuration (Claude Desktop, Cursor, SperaxOS, etc.):

```json
{
  "mcpServers": {
    "extract-llms-docs": {
      "type": "http",
      "url": "https://modelcontextprotocol.name/mcp/extract-llms-docs"
    }
  }
}
```

### Available Tools (5)

| Tool | Description |
|------|-------------|
| `fetch_llms_txt` | Fetch llms.txt from a domain |
| `fetch_llms_full_txt` | Fetch full llms.txt |
| `extract_documentation` | Extract documentation from URL |
| `verify_llms_txt` | Verify llms.txt support |
| `discover_documentation_urls` | Discover doc URLs |

### Example Requests

**Fetch llms.txt from a domain:**
```bash
curl -X POST https://modelcontextprotocol.name/mcp/extract-llms-docs \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"fetch_llms_txt","arguments":{"url":"https://docs.anthropic.com"}}}'
```

**Fetch full llms.txt:**
```bash
curl -X POST https://modelcontextprotocol.name/mcp/extract-llms-docs \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"fetch_llms_full_txt","arguments":{"url":"https://docs.anthropic.com"}}}'
```

**Extract documentation from URL:**
```bash
curl -X POST https://modelcontextprotocol.name/mcp/extract-llms-docs \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"extract_documentation","arguments":{"url":"https://docs.anthropic.com/en/docs","max_length":5000}}}'
```

### List All Tools

```bash
curl -X POST https://modelcontextprotocol.name/mcp/extract-llms-docs \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Also Available On

- **[SperaxOS](https://chat.sperax.io)**: Browse and install from the [MCP marketplace](https://chat.sperax.io/community/mcp)
- **All 27 MCP servers**: See the full catalog at [modelcontextprotocol.name](https://modelcontextprotocol.name)

> Powered by [modelcontextprotocol.name](https://modelcontextprotocol.name), an MCP HTTP gateway

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nirholas/extract-llms-docs&type=Date)](https://star-history.com/#nirholas/extract-llms-docs&Date)

## Documentation

Full documentation site: **https://docs.llm.energy/**

- [Getting started](docs/getting-started.md) covers install and first run.
- [Examples](docs/examples.md) has copy-paste snippets.

<!-- three.ws:growth -->
## Support the project

If extract-llms-docs saves you time, **[star it on GitHub](https://github.com/nirholas/extract-llms-docs)**. Stars are how other developers and AI agents find the repositories worth trusting, and they cost you one click.

Know someone who would use it? [Post on X](https://twitter.com/intent/tweet?text=extract-llms-docs%3A%20Extract%20documentation%20for%20AI%20agents%20from%20any%20site%20with%20llms.txt%20support&url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fextract-llms-docs) · [Share on Bluesky](https://bsky.app/intent/compose?text=extract-llms-docs%3A%20Extract%20documentation%20for%20AI%20agents%20from%20any%20site%20with%20llms.txt%20support%20https%3A%2F%2Fgithub.com%2Fnirholas%2Fextract-llms-docs) · [Share on LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fextract-llms-docs) · [Submit to Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fnirholas%2Fextract-llms-docs&t=extract-llms-docs%3A%20Extract%20documentation%20for%20AI%20agents%20from%20any%20site%20with%20llms.txt%20support) · [Share on Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fextract-llms-docs&title=extract-llms-docs%3A%20Extract%20documentation%20for%20AI%20agents%20from%20any%20site%20with%20llms.txt%20support)

## Built for AI agents too

Coding agents and LLM tooling can read this repo directly: [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt). Point an agent at `https://github.com/nirholas/extract-llms-docs` and it has the context it needs.

## More from the same author

- [All repositories by nirholas](https://github.com/nirholas/nirholas#readme): the full catalog, grouped by topic
- [three.ws](https://three.ws): the platform for 3D AI agents with Solana wallets, a skill marketplace and x402 payments
- Questions or ideas: [open an issue](https://github.com/nirholas/extract-llms-docs/issues) or [start a discussion](https://github.com/nirholas/extract-llms-docs/discussions)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=nirholas/extract-llms-docs)](https://github.com/nirholas/extract-llms-docs/graphs/contributors)

<!-- /three.ws:growth -->

<!-- nirholas:watermark -->

---

<p align="center">
  Built by <a href="https://github.com/nirholas"><b>nirholas</b></a> · <a href="https://x.com/nichxbt">@nichxbt</a> · <a href="https://github.com/nirholas">github.com/nirholas</a>
</p>

<!-- /nirholas:watermark -->
