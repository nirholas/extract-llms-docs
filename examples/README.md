# Examples

Runnable examples for the llm.energy REST API. They need Node.js 18 or newer and no extra dependencies.

## extract-docs.mjs

Extracts a site's `llms.txt` documentation and saves it as markdown files ready to hand to an AI agent or index for RAG.

```bash
# Against the hosted API
node examples/extract-docs.mjs docs.stripe.com

# Against your own dev server (pnpm dev, port 3001)
node examples/extract-docs.mjs docs.stripe.com --base http://localhost:3001 --out ./stripe-docs
```

What it does, step by step:

1. `GET /api/validate?url=<site>` checks that the site publishes `llms.txt` or `llms-full.txt`. If it does not, the script exits with an error.
2. `POST /api/extract` with `{"url": "<site>"}` fetches the file and splits it into sections.
3. The agent guide (`AGENT-GUIDE.md`), the combined document and one numbered markdown file per section are written to the output folder.

Sample run against `docs.stripe.com`:

```text
Found standard llms.txt at https://docs.stripe.com/llms.txt
Source: https://docs.stripe.com/llms.txt
Wrote 30 files (49567 tokens) to ./stripe-docs
```

The number of files and tokens depends on what the site publishes the day you run it.

## Plain curl

```bash
curl "http://localhost:3001/api/validate?url=docs.stripe.com"

curl -X POST http://localhost:3001/api/extract \
  -H "Content-Type: application/json" \
  -d '{"url": "docs.stripe.com"}'

curl "http://localhost:3001/api/download?url=docs.stripe.com&format=yaml" -o stripe-docs.yaml
```

`/api/download` supports `format=markdown` (default), `json` and `yaml`. Any other value returns HTTP 400.

## More

- [API reference](https://docs.llm.energy/api-reference/)
- [MCP server](../mcp-server/README.md) for Claude Desktop, Cursor and other MCP clients
