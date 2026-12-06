#!/usr/bin/env node
/**
 * Submits live platform URLs from sitemap.xml to IndexNow
 * (feeds Bing, DuckDuckGo, Yandex, and ChatGPT Search via Bing).
 *
 * Usage:
 *   node scripts/ping-indexnow.mjs
 *   node scripts/ping-indexnow.mjs --url https://shipsprint.site/blog
 */

const INDEXNOW_KEY = "f4a8e9c2b1d74e639a2f80c1d5e4b7a9";
const SITE_ORIGIN = (process.env.NEXT_PUBLIC_APP_URL || "https://shipsprint.site").replace(/\/+$/, "");
const HOST = new URL(SITE_ORIGIN).hostname;
const KEY_LOCATION = `${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

async function collectSitemapUrls() {
  const res = await fetch(`${SITE_ORIGIN}/sitemap.xml`, {
    headers: { Accept: "application/xml" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${SITE_ORIGIN}/sitemap.xml: HTTP ${res.status}`);
  }
  const xml = await res.text();
  const matches = [...xml.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g)];
  return [...new Set(matches.map((m) => m[1]))];
}

async function main() {
  const args = process.argv.slice(2);
  const urlFlagIndex = args.indexOf("--url");
  const urlList =
    urlFlagIndex !== -1 && args[urlFlagIndex + 1]
      ? [args[urlFlagIndex + 1]]
      : await collectSitemapUrls();

  if (urlList.length === 0) {
    console.log("No URLs found to submit to IndexNow.");
    return;
  }

  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(`Submitting ${urlList.length} URL(s) for ${HOST} to IndexNow...`);
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });

  const body = await res.text();
  console.log(`IndexNow response: HTTP ${res.status}${body ? ` — ${body}` : ""}`);
  if (res.status < 200 || res.status >= 300) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("IndexNow ping failed:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
