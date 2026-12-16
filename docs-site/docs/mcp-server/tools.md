# Tools Reference

The `@nirholas/extract-llms-docs` MCP server has eleven read-only tools, three prompts, and resources for extracted sites.

Tools extract a site on demand and keep the result in memory for 15 minutes, so no tool has to run before another. Tools that return text come in pages: when a result is cut short, it gives the `offset` for the next call.

---

## search_documentation

Find the sections that best match a query. Returns each section's filename, title, size, score and a snippet. Start here when you know what you are looking for.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `query` | string | Yes | Keywords |
| `limit` | number | No | Most results to return. Default 8 |

---

## get_document_section

Read one section.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `filename` | string | Yes | Section filename from a search or listing, for example `getting-started.md` |
| `include_subsections` | boolean | No | Include the headings nested under this one. Default true |
| `max_tokens` | number | No | Largest amount of text to return, in estimated tokens. Default 10,000 |
| `offset` | number | No | Character position to start from |

---

## list_extracted_documents

List sections with their filenames, heading levels and sizes.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `max_level` | number | No | Leave out headings deeper than this level. Default 6 |
| `offset` | number | No | Number of sections to skip |
| `limit` | number | No | Most sections to return. Default 100 |

---

## extract_documentation

Download a site's `llms-full.txt` (or `llms.txt`), split it into sections and return an outline: title, source, totals and the first 50 sections.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `refresh` | boolean | No | Download again even if a cached copy exists. Default false |

---

## get_full_documentation

Read the whole documentation file, in pages. These files can be very large, so prefer search.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `max_tokens` | number | No | Largest amount of text to return, in estimated tokens. Default 10,000 |
| `offset` | number | No | Character position to start from |

---

## get_agent_guide

Get a generated `AGENT-GUIDE.md` with the source, size and outline of the documentation.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `max_tokens` | number | No | Largest amount of text to return, in estimated tokens. Default 10,000 |
| `offset` | number | No | Character position to start from |

---

## fetch_llms_txt

Fetch the raw file, always fresh from the site.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `prefer` | string | No | `full` tries `llms-full.txt` first, `index` tries `llms.txt` first. Default `full` |
| `max_tokens` | number | No | Largest amount of text to return, in estimated tokens. Default 10,000 |
| `offset` | number | No | Character position to start from |

---

## list_documentation_links

List the pages that an `llms.txt` index links to.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |
| `query` | string | No | Only links whose title, URL or description contains this text |
| `offset` | number | No | Number of links to skip |
| `limit` | number | No | Most links to return. Default 100 |

---

## read_documentation_page

Read one page as markdown. If the page is HTML, the server looks for the `.md` version that many documentation sites publish.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Address of the page |
| `max_tokens` | number | No | Largest amount of text to return, in estimated tokens. Default 10,000 |
| `offset` | number | No | Character position to start from |

---

## verify_llms_txt

Check whether a site publishes a usable `llms.txt` or `llms-full.txt`. Error pages served as HTML do not count.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |

---

## discover_documentation_urls

Look for llms.txt files on a domain, its usual documentation subdomains, common paths and its parent domain.

**Parameters**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | Domain, path or full URL, for example `docs.stripe.com` |

---

## Prompts

| Prompt | Arguments | Purpose |
|--------|-----------|---------|
| `extract_and_summarize` | `url` | Summarize what a site's docs cover |
| `find_api_reference` | `url`, optional `topic` | Find the API reference for a topic |
| `getting_started_guide` | `url` | Write a getting started guide from the docs |

---

## Resources

| URI | Content |
|-----|---------|
| `llms-forge://{site}/full` | The whole documentation file |
| `llms-forge://{site}/guide` | The generated agent guide |
| `llms-forge://{site}/{filename}` | One section |
