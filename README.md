# B2B Lead Contact, DNS/MX Email Verifier & Ad-Pixel Enricher (MCP Server + n8n)

[![Apify Store](https://img.shields.io/badge/Apify_Store-Live_Actor-00C26B?style=flat-square)](https://apify.com/xbxbxb/b2b-website-contact-enricher)
[![MCP Ready](https://img.shields.io/badge/MCP-Claude_%7C_Cursor_%7C_n8n-6366F1?style=flat-square)](https://modelcontextprotocol.io)
[![Zero Dependencies](https://img.shields.io/badge/Node.js-Zero_Dependencies-38BDF8?style=flat-square)](#quick-start)

A lightweight **Model Context Protocol (MCP) server** and ready-to-import **n8n lead-generation workflow** for extracting fresh, verified B2B contacts directly from company websites and Google Maps datasets.

- **Free Local Tool (`verify_domain_mx`):** Zero-dependency real-time DNS/MX, SPF, DMARC, and mail-provider check (`Google Workspace`, `Microsoft 365`, `Proofpoint`, `Mimecast`, `Zoho`, etc.) — **no API key needed**.
- **Full Cloud Enrichment (`enrich_b2b_domains`):** Connects 1-click to the production Apify Store Actor [**Website Email Scraper, MX Verifier, Ad Pixels & Lead Enricher**](https://apify.com/xbxbxb/b2b-website-contact-enricher) for:
  - Multi-page pure-HTTP crawling (auto-discovers `/contact`, `/about`, `/team`, `/imprint` with zero browser bloat)
  - Cloudflare `data-cfemail` decoding + junk/noreply filtering + named-email ranking
  - Live DNS/MX verification & mail-provider classification
  - Phones, WhatsApp, LinkedIn, Instagram, X, Facebook, YouTube & TikTok links
  - **Commercial Buying Signals:** `isRunningAds`, Meta Pixel, Google Ads/GTM, TikTok Pixel, Shopify, WooCommerce, HubSpot, Klaviyo, Intercom, Calendly
  - 1-click chaining from **Apify Google Maps Scraper** via `sourceDatasetId`

---

## Quick Start (Claude Desktop / Cursor / Windsurf)

Clone or download this repository, then add it to your MCP config (`claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "b2b-lead-enricher": {
      "command": "node",
      "args": ["/path/to/b2b-lead-mx-enricher-mcp/index.js"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN_OPTIONAL_FOR_CLOUD_ENRICHMENT"
      }
    }
  }
}
```

### Or Connect Directly via Hosted Apify MCP Server (Zero Local Install)

Run the hosted cloud Actor directly inside Claude / Cursor / ChatGPT via Apify MCP:
- **Apify Store Page:** https://apify.com/xbxbxb/b2b-website-contact-enricher
- **Pay-Per-Event Pricing:** Ultra-low pure-HTTP compute (~$0.002–$0.004 per enriched domain, BYOK AI icebreakers at $0 markup).

---

## Included Ready-to-Import n8n Workflow

Import [`n8n-google-maps-to-verified-emails.json`](./n8n-google-maps-to-verified-emails.json) directly into **n8n** to run an automated B2B outreach pipeline:

```text
Google Maps Scraper -> Website Contact, MX Email & Ad-Pixel Enricher -> Filter Valid MX & Active Ads -> Google Sheets / HubSpot / Instantly
```

---

## Sample Enriched Output

```json
{
  "domain": "example-agency.com",
  "bestEmail": "alex@example-agency.com",
  "mxValid": true,
  "mailProvider": "Google Workspace",
  "hasSpf": true,
  "hasDmarc": true,
  "phones": ["+1-415-555-0199"],
  "linkedin": "https://linkedin.com/company/example-agency",
  "isRunningAds": true,
  "adPixels": ["Meta Pixel", "Google Ads / GTM"],
  "techStack": ["Shopify", "Klaviyo", "HubSpot"]
}
```

---

## Need a Custom Scraper, Lead Pipeline, or n8n Automation?

- **Hosted Cloud Enricher (Apify Store):** https://apify.com/xbxbxb/b2b-website-contact-enricher
- **Done-for-You Lead Lists & Custom n8n/Apify Pipelines:** https://www.fiverr.com/s/YLeQvZp

## License

MIT
