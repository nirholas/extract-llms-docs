# Deploying llm.energy

llm.energy is split across two hosts:

| Hostname | What it serves | Host |
|----------|----------------|------|
| `llm.energy`, `www.llm.energy` | Next.js app (UI and `/api/*`) | Cloudflare Worker `llm-energy`, reached through the Worker `llm-energy-proxy` |
| `docs.llm.energy` | MkDocs documentation from `docs-site/` | Cloudflare Pages project `llm-energy` |

The `llm.energy` zone lives on Cloudflare. At Namecheap, the domain's nameservers point to Cloudflare.

## App (Cloudflare Workers)

The app runs on Workers through the [OpenNext adapter](https://opennext.js.org/cloudflare). [`wrangler.jsonc`](../wrangler.jsonc) defines the Worker and [`open-next.config.ts`](../open-next.config.ts) configures the adapter. From the repository root, with an API token that has Workers Scripts:Edit:

```bash
npm ci
npm run cf:preview   # optional: run the production build locally in the Workers runtime
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npm run cf:deploy
```

The Worker is published at <https://llm-energy.nirholas-api.workers.dev>.

### Limits

- **Bundle size:** the free plan allows 3 MB compressed. `cf:deploy` prints the size as `gzip`; it was 2.5 MB in December 2026.
- **CPU time:** the free plan allows 10 ms per request, and extracting a large site takes 100 to 900 ms. Cloudflare lets some of these through and answers the rest with `503` (`error code: 1102`). The Workers Paid plan allows 30 seconds by default and needs no code change.
- **Documentation size:** one request loads at most 10 MB of documentation (`MAX_DOCS_BYTES` in [`src/lib/byte-budget.ts`](../src/lib/byte-budget.ts)), because a Worker has 128 MB of memory. If `llms-full.txt` is larger, the app uses `llms.txt` and lists the file it left out in `skippedSources`. If nothing fits, the API returns `413`.
- **Caches and rate limits** are held in each Worker instance's memory, so they aren't shared between instances.

### Secrets

| Variable | Notes |
|----------|-------|
| `ADMIN_KEY` | Not set. `DELETE /api/cache` returns `500` until it is. |
| `ANTHROPIC_API_KEY` | Not set. `/api/generate-install` returns `503` until it is. |

Set one with `npx wrangler secret put ADMIN_KEY`. The optional timeouts in `.env.example` go under `vars` in `wrangler.jsonc`.

## Domain

The `llm.energy` zone is in a different Cloudflare account from the app Worker. The Worker in [`deploy/cloudflare-proxy/`](../deploy/cloudflare-proxy/) runs in the zone's account, holds `llm.energy` and `www.llm.energy` as Workers Custom Domains, and forwards each request to `ORIGIN`. Cloudflare manages the DNS records and certificates for those hostnames. Don't add `A` or `CNAME` records for them.

`ORIGIN` is set in [`deploy/cloudflare-proxy/wrangler.toml`](../deploy/cloudflare-proxy/wrangler.toml). Redeploy with a token for the zone's account that has Workers Scripts:Edit and Zone:Edit on `llm.energy`:

```bash
cd deploy/cloudflare-proxy
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx wrangler@4 deploy
```

If both are ever in the same account, drop the proxy and add the two hostnames to the app Worker as custom domains.

## Docs (Cloudflare Pages)

```bash
cd docs-site
pip install -r requirements.txt
mkdocs build --strict -d ../_site
cd ..
npx wrangler@4 pages deploy _site --project-name=llm-energy --branch=main
```

[`.github/workflows/cloudflare-pages.yml`](../.github/workflows/cloudflare-pages.yml) does the same thing on each push to `main` that touches `docs-site/`. It needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. `public/docs/` holds the same build. The Next.js app redirects `/docs` and `/docs/<page>` to `https://docs.llm.energy/` (see `redirects()` in [`next.config.mjs`](../next.config.mjs)), so the Pages site is the single canonical docs URL; files with an extension under `/docs`, such as `/docs/llms.txt`, are still served from `public/`.

## Verify

```bash
curl -sI https://llm.energy | head -1                 # 200 (proxy Worker -> app Worker)
curl -s -o /dev/null -w '%{http_code}\n' https://llm.energy/api/extract   # 400 without parameters
curl -sI https://docs.llm.energy | head -1            # 200 (Pages)
curl -s -o /dev/null -w '%{redirect_url}\n' https://llm.energy/docs   # https://docs.llm.energy/
curl -s -X DELETE -o /dev/null -w '%{http_code}\n' https://llm.energy/api/cache  # 500 without ADMIN_KEY set, 401 with it
```

## Rollback

- **App:** `npx wrangler rollback` from the repository root.
- **Docs:** in the Cloudflare dashboard, open Pages → `llm-energy` → Deployments and choose **Rollback** on an earlier deployment.
- **Proxy Worker:** `npx wrangler@4 rollback` from `deploy/cloudflare-proxy/`.
