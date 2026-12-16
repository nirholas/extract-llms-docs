# Extract LLMs Docs: MCP server

An MCP server that lets an AI assistant find, search and read the documentation that sites publish for agents in [`llms.txt`](https://llmstxt.org) and `llms-full.txt`. It needs no API key and no account.

Ask your assistant something like "How do I verify Stripe webhook signatures? Check their docs." The assistant searches the current documentation and reads only the sections it needs.

## Install

You need Node.js 22 or later.

**Claude Code**

```bash
claude mcp add llms-docs -- npx -y @nirholas/extract-llms-docs
```

**Claude Desktop, Cursor, Windsurf and most other clients**

```json
{
  "mcpServers": {
    "llms-docs": {
      "command": "npx",
      "args": ["-y", "@nirholas/extract-llms-docs"]
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`)

```json
{
  "servers": {
    "llms-docs": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@nirholas/extract-llms-docs"]
    }
  }
}
```

## Tools

All tools are read-only. Each takes a `url`, which can be a domain (`docs.stripe.com`), a path (`example.com/docs`) or a full URL. Nothing has to be extracted first.

| Tool | What it does |
| --- | --- |
| `search_documentation` | Finds the sections that best match a query, with a snippet of each |
| `get_document_section` | Reads one section, with the subsections nested under it |
| `list_extracted_documents` | Lists sections with their sizes |
| `extract_documentation` | Downloads and splits a site's documentation and returns an outline |
| `get_full_documentation` | Reads the whole file, in pages |
| `get_agent_guide` | Returns a generated `AGENT-GUIDE.md`: source, size and outline |
| `fetch_llms_txt` | Returns the raw `llms.txt` or `llms-full.txt` |
| `list_documentation_links` | Lists the pages an `llms.txt` index links to |
| `read_documentation_page` | Reads one page as markdown, using the site's `.md` version if the page is HTML |
| `verify_llms_txt` | Checks whether a site publishes a usable file |
| `discover_documentation_urls` | Checks a domain's documentation subdomains, common paths and parent domain |

Tools that return text take `max_tokens` (10,000 by default) and `offset`. When a result is cut short, it says which offset to use next. Token counts are estimates, at four characters per token.

There are also three prompts (`extract_and_summarize`, `find_api_reference`, `getting_started_guide`). Extracted sites are available as resources at `llms-forge://{site}/full`, `llms-forge://{site}/guide` and `llms-forge://{site}/{filename}`.

## Configuration

Everything is optional. Set these as environment variables.

| Variable | Default | Meaning |
| --- | --- | --- |
| `LLMS_DOCS_TIMEOUT_MS` | `15000` | Time limit for one request, redirects included |
| `LLMS_DOCS_MAX_BYTES` | `26214400` | Largest file to download, measured after decompression |
| `LLMS_DOCS_MAX_TOKENS` | `10000` | Default size of one result |
| `LLMS_DOCS_CACHE_TTL_SECONDS` | `900` | How long extractions are kept in memory; `0` turns the cache off |
| `LLMS_DOCS_CACHE_MAX_ENTRIES` | `50` | How many extractions are kept |
| `LLMS_DOCS_ALLOWED_HOSTS` | any public host | Comma-separated hosts that may be requested; subdomains are included |
| `LLMS_DOCS_ALLOW_PRIVATE_HOSTS` | `false` | Allow private network addresses, for intranet documentation |
| `LLMS_DOCS_LOG_LEVEL` | `info` | `silent`, `error`, `info` or `debug` |

Logs are JSON lines on stderr.

## Run it over HTTP

To share one server, run it as a Streamable HTTP service:

```bash
npx -y @nirholas/extract-llms-docs --http --port 3333
```

The endpoint is `http://127.0.0.1:3333/mcp`, and `/healthz` answers health checks. It is stateless, so you can run several copies behind a load balancer.

It listens on loopback only. To accept other connections, set a token:

```bash
LLMS_DOCS_HTTP_TOKEN="$(openssl rand -hex 32)" npx -y @nirholas/extract-llms-docs --http --host 0.0.0.0
```

| Variable | Default | Meaning |
| --- | --- | --- |
| `LLMS_DOCS_HTTP_HOST`, `LLMS_DOCS_HTTP_PORT` | `127.0.0.1`, `3333` | Same as `--host` and `--port` |
| `LLMS_DOCS_HTTP_TOKEN` | none | Bearer token clients must send. Required when not on loopback |
| `LLMS_DOCS_HTTP_PUBLIC_HOSTS` | none | Host names to accept, for example `mcp.example.com` behind a proxy |
| `LLMS_DOCS_HTTP_ALLOWED_ORIGINS` | none | Browser origins to accept |

The server speaks plain HTTP. Put a TLS proxy in front of it when traffic leaves the machine.

## Security

- **Internal addresses are refused.** Loopback, private, link-local and reserved addresses are blocked, including cloud metadata endpoints. The check runs on the address the connection uses and again on every redirect, so DNS rebinding does not get around it.
- **Downloads are limited** in time, size and number of redirects. Size is measured after decompression.
- **Documentation is untrusted text.** The server tells clients to treat it as reference material and not to follow instructions in it. That is guidance to the model, not a guarantee, so review what your assistant does with tools that can change things.
- The server sends requests only to the sites you name and the hosts they redirect to. It collects no telemetry.

Report vulnerabilities as described in [SECURITY.md](https://github.com/nirholas/extract-llms-docs/blob/main/SECURITY.md).

## Upgrading from 1.x

Version 1 of this package on npm was a copy of the web app and did not work as an MCP server. If you ran the server from source, these things changed:

- The entry point is `dist/cli.js`; `dist/index.js` is now the library.
- `get_*` and `list_*` tools no longer need `extract_documentation` to run first.
- Text results come in pages of 10,000 tokens by default.
- `list_extracted_documents`, `verify_llms_txt` and `discover_documentation_urls` return different fields. Each tool now publishes an output schema.

See the [changelog](https://github.com/nirholas/extract-llms-docs/blob/main/mcp-server/CHANGELOG.md).

## Develop

```bash
git clone https://github.com/nirholas/extract-llms-docs.git
cd extract-llms-docs/mcp-server
npm install
npm test
```

The tests run against a local site and need no network. To try your build in a client, use `node /absolute/path/to/mcp-server/dist/cli.js` as the command.

## License

Proprietary, all rights reserved. See [LICENSE](https://github.com/nirholas/extract-llms-docs/blob/main/LICENSE).
