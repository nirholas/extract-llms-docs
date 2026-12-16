# Self Hosting

Deploy llm.energy on your own infrastructure.

---

## Requirements

- Node.js 18+
- pnpm (recommended)

---

## Clone & Install

```bash
git clone https://github.com/nirholas/extract-llms-docs.git
cd extract-llms-docs
pnpm install
```

---

## Development

```bash
pnpm dev
```

Open [http://localhost:3001](http://localhost:3001)

---

## Production Build

```bash
pnpm build
pnpm start
```

---

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/nirholas/extract-llms-docs)

Or via CLI:

```bash
vercel --prod
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |

---

## MCP Server

To share one MCP server with a team, run it over HTTP with a token:

```bash
LLMS_DOCS_HTTP_TOKEN="$(openssl rand -hex 32)" npx -y @nirholas/extract-llms-docs --http --host 0.0.0.0 --port 3333
```

The endpoint is `/mcp` and the health check is `/healthz`. Put a TLS proxy in front of it. See [Installation](mcp-server/installation.md#run-over-http) for the settings.
