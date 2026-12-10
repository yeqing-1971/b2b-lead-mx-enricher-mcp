#!/usr/bin/env node
/**
 * B2B Lead Contact, DNS/MX Verifier & Ad-Pixel Enricher — Model Context Protocol (MCP) Server
 *
 * Exposes two tools over JSON-RPC 2.0 stdio:
 *  1. verify_domain_mx    — Free local real-time DNS MX + SPF/DMARC + Mail Provider lookup (no API key required)
 *  2. enrich_b2b_domains  — Full multi-page website contact, Cloudflare email decoding, phones, socials,
 *                           ad pixels & tech-stack enrichment powered by Apify Store Actor:
 *                           https://apify.com/xbxbxb/b2b-website-contact-enricher
 */

import dns from 'node:dns/promises';
import readline from 'node:readline';

const ACTOR_SLUG = 'xbxbxb~b2b-website-contact-enricher';
const SERVER_INFO = { name: 'b2b-lead-mx-enricher-mcp', version: '1.0.0' };

const TOOLS = [
  {
    name: 'verify_domain_mx',
    description:
      'Run a live local DNS MX, SPF, and DMARC check on any business domain and identify its email provider (Google Workspace, Microsoft 365, Proofpoint, Mimecast, Zoho, etc.). Zero API key required.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Business domain or email address (e.g. "stripe.com" or "sales@stripe.com")',
        },
      },
      required: ['domain'],
    },
  },
  {
    name: 'enrich_b2b_domains',
    description:
      'Enrich one or more B2B company websites (or an upstream Apify Google Maps Dataset ID) with verified business emails, Cloudflare decoding, DNS/MX mail providers, phone numbers, social links, Meta/Google/TikTok ad pixels, and CRM/e-commerce tech stack via Apify.',
    inputSchema: {
      type: 'object',
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of company websites or domains (e.g. ["https://apify.com", "https://hubspot.com"])',
        },
        sourceDatasetId: {
          type: 'string',
          description: 'Optional Apify Dataset ID from Google Maps Scraper for 1-click batch enrichment',
        },
        maxPagesPerDomain: {
          type: 'integer',
          minimum: 1,
          maximum: 20,
          default: 5,
          description: 'Max pages to inspect per domain (homepage + auto-discovered contact/about/team pages)',
        },
        verifyEmailMx: {
          type: 'boolean',
          default: true,
          description: 'Verify extracted email domains via live DNS/MX & detect mail provider',
        },
      },
    },
  },
];

function detectMailProvider(mxHosts) {
  const joined = mxHosts.join(' ').toLowerCase();
  if (joined.includes('google.com') || joined.includes('googlemail.com')) return 'Google Workspace';
  if (joined.includes('outlook.com') || joined.includes('protection.outlook.com')) return 'Microsoft 365';
  if (joined.includes('pphosted.com') || joined.includes('proofpoint.com')) return 'Proofpoint';
  if (joined.includes('mimecast.com')) return 'Mimecast';
  if (joined.includes('zoho.com') || joined.includes('zoho.eu')) return 'Zoho Mail';
  if (joined.includes('yahoodns.net')) return 'Yahoo Mail';
  if (joined.includes('emailsrvr.com')) return 'Rackspace';
  if (joined.includes('protonmail.ch')) return 'Proton Mail';
  if (joined.includes('messagingengine.com')) return 'Fastmail';
  return mxHosts.length ? 'Custom / Self-Hosted' : 'None';
}

async function verifyDomainMx(rawInput) {
  const cleaned = String(rawInput || '')
    .trim()
    .toLowerCase()
    .replace(/^mailto:/, '')
    .replace(/^https?:\/\//, '')
    .split('/')[0];
  const domain = cleaned.includes('@') ? cleaned.split('@').pop() : cleaned.replace(/^www\./, '');
  if (!domain || !domain.includes('.')) {
    return { domain, validMx: false, error: 'Invalid domain format' };
  }

  let mxRecords = [];
  try {
    const records = await dns.resolveMx(domain);
    mxRecords = records
      .sort((a, b) => a.priority - b.priority)
      .map((r) => ({ exchange: r.exchange, priority: r.priority }));
  } catch {
    mxRecords = [];
  }

  let hasSpf = false;
  try {
    const txts = await dns.resolveTxt(domain);
    hasSpf = txts.some((chunks) => chunks.join('').toLowerCase().includes('v=spf1'));
  } catch {}

  let hasDmarc = false;
  try {
    const dmarc = await dns.resolveTxt('_dmarc.' + domain);
    hasDmarc = dmarc.some((chunks) => chunks.join('').toLowerCase().includes('v=dmarc1'));
  } catch {}

  const mxHosts = mxRecords.map((r) => r.exchange);
  return {
    domain,
    validMx: mxRecords.length > 0,
    mailProvider: detectMailProvider(mxHosts),
    hasSpf,
    hasDmarc,
    mxRecords,
  };
}

async function enrichB2bDomains(args) {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error(
      'Missing APIFY_TOKEN environment variable. Get a free token at https://console.apify.com/settings/integrations and run Actor https://apify.com/xbxbxb/b2b-website-contact-enricher'
    );
  }

  const payload = {
    maxPagesPerDomain: args.maxPagesPerDomain ?? 5,
    verifyEmailMx: args.verifyEmailMx ?? true,
  };
  if (Array.isArray(args.urls) && args.urls.length > 0) {
    payload.urls = args.urls.map((u) => {
      const s = String(u).trim();
      return { url: /^https?:\/\//i.test(s) ? s : 'https://' + s };
    });
  }
  if (args.sourceDatasetId) {
    payload.sourceDatasetId = String(args.sourceDatasetId).trim();
  }
  if (!payload.urls && !payload.sourceDatasetId) {
    throw new Error('Provide either urls (array of domains/URLs) or sourceDatasetId.');
  }

  const endpoint = 'https://api.apify.com/v2/acts/' + ACTOR_SLUG + '/run-sync-get-dataset-items?token=' + encodeURIComponent(token) + '&memory=512';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error('Apify API error (' + res.status + '): ' + errText.slice(0, 400));
  }
  return await res.json();
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function handleRequest(req) {
  const { id, method, params } = req;
  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
  }
  if (method === 'notifications/initialized') return;
  if (method === 'tools/list') {
    return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  }
  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments || {};
    try {
      let data;
      if (toolName === 'verify_domain_mx') {
        data = await verifyDomainMx(args.domain);
      } else if (toolName === 'enrich_b2b_domains') {
        data = await enrichB2bDomains(args);
      } else {
        throw new Error('Unknown tool: ' + toolName);
      }
      return send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
      });
    } catch (err) {
      return send({
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err?.message || err) }],
        },
      });
    }
  }
  if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed));
  } catch (err) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: ' + err.message } });
  }
});
