# Installation

Set up the Extract LLMs Docs MCP server for AI assistants. It needs Node.js 22 or later and no API key.

---

## What is MCP?

The [Model Context Protocol](https://modelcontextprotocol.io) (MCP) lets AI assistants use external tools and data sources.

---

## Add it to your client

=== "Claude Code"

    ```bash
    claude mcp add llms-docs -- npx -y @nirholas/extract-llms-docs
    ```

=== "Claude Desktop"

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

    | OS | Configuration file |
    |----|------|
    | macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
    | Windows | `%APPDATA%\Claude\claude_desktop_config.json` |

=== "Cursor"

    Add to `~/.cursor/mcp.json`, or to `.cursor/mcp.json` in a project:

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

=== "VS Code"

    Add to `.vscode/mcp.json`:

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

Restart the client, then ask:

> "Search the Model Context Protocol docs for how tool annotations work."

---

## Settings

Everything is optional. Set these as environment variables in the client configuration.

| Variable | Default | Meaning |
|----------|---------|---------|
| `LLMS_DOCS_TIMEOUT_MS` | `15000` | Time limit for one request, redirects included |
| `LLMS_DOCS_MAX_BYTES` | `26214400` | Largest file to download, measured after decompression |
| `LLMS_DOCS_MAX_TOKENS` | `10000` | Default size of one result |
| `LLMS_DOCS_CACHE_TTL_SECONDS` | `900` | How long extractions are kept in memory; `0` turns the cache off |
| `LLMS_DOCS_CACHE_MAX_ENTRIES` | `50` | How many extractions are kept |
| `LLMS_DOCS_ALLOWED_HOSTS` | any public host | Comma-separated hosts that may be requested; subdomains are included |
| `LLMS_DOCS_ALLOW_PRIVATE_HOSTS` | `false` | Allow private network addresses, for intranet documentation |
| `LLMS_DOCS_LOG_LEVEL` | `info` | `silent`, `error`, `info` or `debug` |

By default the server refuses private and internal network addresses. To read intranet documentation, set `LLMS_DOCS_ALLOW_PRIVATE_HOSTS` to `true`, and consider limiting it with `LLMS_DOCS_ALLOWED_HOSTS`.

---

## Run over HTTP

```bash
npx -y @nirholas/extract-llms-docs --http --port 3333
```

The endpoint is `http://127.0.0.1:3333/mcp`, and `/healthz` answers health checks. It listens on loopback only. To listen on other addresses, set `LLMS_DOCS_HTTP_TOKEN`, and have clients send it as a bearer token.

| Variable | Default | Meaning |
|----------|---------|---------|
| `LLMS_DOCS_HTTP_HOST`, `LLMS_DOCS_HTTP_PORT` | `127.0.0.1`, `3333` | Same as `--host` and `--port` |
| `LLMS_DOCS_HTTP_TOKEN` | none | Bearer token clients must send. Required when not on loopback |
| `LLMS_DOCS_HTTP_PUBLIC_HOSTS` | none | Host names to accept, for example `mcp.example.com` behind a proxy |
| `LLMS_DOCS_HTTP_ALLOWED_ORIGINS` | none | Browser origins to accept |

---

## Run from source

```bash
git clone https://github.com/nirholas/extract-llms-docs.git
cd extract-llms-docs/mcp-server
npm install
npm test
```

Then use `node /absolute/path/to/extract-llms-docs/mcp-server/dist/cli.js` as the command.
