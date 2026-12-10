# API Reference

REST API for llm.energy.

!!! info "Authentication"
    All endpoints are public and need no key. Rate limits are per client IP in a one-minute window: 30 requests on `/extract`, `/validate` and `/batch`, 60 on `/sites/verify`, 30 on `/sites/health` and 10 on `/generate-install`. Responses carry `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers.

---

## Base URL

```
https://llm.energy/api
```

---

## Endpoints

### Extract Documentation

```
POST /extract
```

**Request Body**

```json
{
  "url": "docs.anthropic.com"
}
```

**Response**

```json
{
  "url": "https://docs.anthropic.com",
  "sourceUrl": "https://docs.anthropic.com/llms.txt",
  "rawContent": "# Anthropic ...",
  "documents": [
    {
      "filename": "01-introduction.md",
      "title": "Introduction",
      "content": "# Introduction ...",
      "tokens": 233
    }
  ],
  "fullDocument": { "filename": "docs.md", "title": "docs Documentation", "content": "...", "tokens": 24768 },
  "agentGuide": { "filename": "AGENT-GUIDE.md", "title": "Agent Guide", "content": "...", "tokens": 32 },
  "stats": {
    "totalTokens": 49567,
    "documentCount": 28,
    "processingTime": 770
  }
}
```

Results are cached for 300 seconds (`X-Cache: HIT` or `MISS`).

---

### Validate a Site

```
GET /validate?url={url}
```

**Response**

```json
{
  "exists": true,
  "type": "standard",
  "size": 0,
  "url": "https://docs.stripe.com/llms.txt"
}
```

`type` is `full` for llms-full.txt and `standard` for llms.txt. `HEAD` is also supported.

---

### Discover llms.txt

```
GET /discover?url={domain}&quick={boolean}&timeout={ms}
```

Scans common documentation hosts and paths. `quick=true` checks only the exact URL. `timeout` defaults to 20000 and is capped at 30000.

**Response**

```json
{
  "success": true,
  "found": true,
  "url": "https://docs.stripe.com",
  "llmsTxtUrl": "https://docs.stripe.com/llms.txt",
  "type": "llms-standard",
  "scannedUrls": ["https://docs.stripe.com/llms.txt"],
  "timeElapsed": 535
}
```

---

### Batch Extract

```
POST /batch
```

**Request Body**

```json
{
  "urls": ["docs.anthropic.com", "docs.stripe.com"]
}
```

At most 50 URLs per request, 5 processed at a time, 30 seconds per URL. `GET /batch` returns these limits. The response has `results` (`url`, `success`, `error`, `data`) and `stats` (`total`, `successful`, `failed`, `totalTokens`).

---

### Download Raw Content

```
GET /download?url={url}&format={markdown|json|yaml}&filename={name}
```

Returns the site's `llms-full.txt` (falling back to `llms.txt`) in one format. Any other `format` value returns HTTP 400. ZIP bundles are built by the web app at `/extract`.

---

## Error Responses

!!! warning "Error Handling"
    Errors return a JSON body with an `error` message. Some endpoints also include `success: false`.

```json
{
  "error": "URL is required"
}
```

| Status | Description |
|--------|-------------|
| 400 | Invalid request parameters |
| 404 | No llms.txt found |
| 429 | Rate limit exceeded |
| 500 | Server error |

---

### Validate install.md

```
POST /validate-install
```

**Request Body**

```json
{
  "content": "# my-tool\n\nOBJECTIVE: Install the tool..."
}
```

Or validate from URL:

```json
{
  "url": "https://example.com/install.md"
}
```

**Response**

```json
{
  "valid": true,
  "parsed": {
    "productName": "my-tool",
    "objective": "Install the tool",
    "doneWhen": "Tool is working",
    "todoItems": [...],
    "steps": [...]
  }
}
```

---

### Check install.md Existence

```
GET /validate-install?url={url}
```

**Response**

```json
{
  "exists": true,
  "url": "https://example.com/install.md",
  "valid": true,
  "productName": "my-tool"
}
```
