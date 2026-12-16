# Changelog

## 2.0.0 - 2026-12-16

First release of `@nirholas/extract-llms-docs` as an MCP server. Versions 1.0.0 to 1.0.2 on npm held the web app by mistake.

### Added
- `search_documentation`, `list_documentation_links` and `read_documentation_page`
- Streamable HTTP transport (`--http`) with bearer token, Host and Origin checks and a health endpoint
- Paging (`max_tokens`, `offset`) for every tool that returns text
- Output schemas, titles and read-only annotations on the tools
- Settings through `LLMS_DOCS_*` environment variables, including a host allowlist
- Support for files below the site root, such as `example.com/docs/llms.txt`

### Changed
- All tools extract on demand, so `extract_documentation` no longer has to run first
- `get_document_section` includes nested subsections unless `include_subsections` is false
- The cache expires entries and is limited in size
- `discover_documentation_urls` also checks `developers`, `developer`, `api` and `platform` subdomains
- The executable moved from `dist/index.js` to `dist/cli.js`
- Node.js 22 or later is required

### Fixed
- `#` comments inside code blocks were treated as headings, which split examples apart
- Text before the first heading was dropped
- Headings in non-Latin scripts all became `section.md`
- HTML error pages served with status 200 were accepted as an llms.txt
- Extraction had no time or size limit

### Security
- Requests to private, loopback, link-local and reserved addresses are refused, on the first request and on redirects
