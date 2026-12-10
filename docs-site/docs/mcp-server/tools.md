# Tools Reference

Available MCP tools for llm.energy. The stdio server in `mcp-server/` exposes eight tools, three prompts and resources for cached extractions.

The `get_*` and `list_*` tools read results that `extract_documentation` cached in memory during the same server session, so call `extract_documentation` first.

---

## extract_documentation

Extract and parse documentation from a website that has llms.txt or llms-full.txt.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Documentation site URL, for example `docs.anthropic.com` |

**Output**

- Extraction summary
- List of parsed documents with token counts
- Statistics (processing time, document count, total tokens)

---

## fetch_llms_txt

Fetch the raw llms.txt or llms-full.txt content without parsing.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Documentation site URL |

---

## get_document_section

Get one document section from a previously extracted site.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | The URL that was previously extracted |
| `filename` | string | Yes | Section filename, for example `getting-started.md` |

---

## list_extracted_documents

List all document sections from a previously extracted URL.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | The URL that was previously extracted |

---

## get_full_documentation

Get the consolidated documentation (`llms-full.md`) from a previously extracted URL.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | The URL that was previously extracted |

---

## get_agent_guide

Get the generated `AGENT-GUIDE.md` from a previously extracted URL.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | The URL that was previously extracted |

---

## verify_llms_txt

Check whether a website has a valid llms.txt or llms-full.txt, and where it lives.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Website URL to verify, for example `docs.stripe.com` |

This tool performs live HTTP checks, so it is a good first step before extraction.

---

## discover_documentation_urls

Discover possible llms.txt locations for a domain by checking the root domain, a docs subdomain and common paths.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Base URL or domain to check |

---

## Prompts

| Prompt | Arguments | Purpose |
|--------|-----------|---------|
| `extract_and_summarize` | `url` | Extract a site's docs and summarize them |
| `find_api_reference` | `url`, optional `topic` | Locate the API reference for a topic |
| `getting_started_guide` | `url` | Build a getting-started guide from the docs |
