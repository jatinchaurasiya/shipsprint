/**
 * Pure hostname classification and customer-prefix normalization.
 *
 * Extracted from `proxy.ts` so Server Components, Route Handlers, metadata
 * generators (`robots.ts`, `sitemap.ts`, `llms.txt`), and public site renderers
 * never pull Edge middleware / Supabase session machinery into RSC bundles.
 */

export type HostKind = "app" | "subdomain" | "custom";

function getRootDomain(): string {
  return (
    process.env.ROOT_DOMAIN ||
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    "localhost:3000"
  )
    .toLowerCase()
    .split(":")[0]!;
}

function getAppHosts(rootDomain: string): Set<string> {
  const r2Domain = (process.env.R2_PUBLIC_DOMAIN || "")
    .toLowerCase()
    .split(":")[0]!;

  return new Set<string>([
    rootDomain,
    `www.${rootDomain}`,
    `assets.${rootDomain}`,
    "assets.localhost",
    ...(r2Domain ? [r2Domain] : []),
    "localhost",
    "127.0.0.1",
    ...(process.env.APP_HOSTS ?? "")
      .split(",")
      .map((host) => host.trim().toLowerCase().split(":")[0]!)
      .filter(Boolean),
  ]);
}

const rootDomainAtModuleLoad = getRootDomain();
const appHostsAtModuleLoad = getAppHosts(rootDomainAtModuleLoad);

export function classifyHost(rawHost: string): { kind: HostKind; value: string | null } {
  const hostname = rawHost.toLowerCase().split(":")[0]!;
  if (!hostname) return { kind: "app", value: null };

  if (appHostsAtModuleLoad.has(hostname)) return { kind: "app", value: null };

  // Customer subdomain: myapp.shipsprint.site, or myapp.localhost in dev.
  if (hostname.endsWith(`.${rootDomainAtModuleLoad}`)) {
    const label = hostname.slice(0, -(rootDomainAtModuleLoad.length + 1));
    if (label) return { kind: "subdomain", value: label };
  }
  if (hostname.endsWith(".localhost")) {
    const label = hostname.slice(0, -".localhost".length);
    if (label) return { kind: "subdomain", value: label };
  }

  return { kind: "custom", value: hostname };
}

/**
 * Normalizes redundant `/site` or `/site/<slug>` prefixes requested on customer
 * subdomains or custom domains.
 */
export function stripCustomerSitePrefix(pathname: string, hostValue: string): string | null {
  if (pathname !== "/site" && !pathname.startsWith("/site/")) {
    return null;
  }

  let rest = pathname.slice("/site".length);
  if (rest.startsWith("/")) {
    rest = rest.slice(1);
  }

  if (!rest) {
    return "/";
  }

  const segments = rest.split("/").filter(Boolean);
  if (segments.length === 0) {
    return "/";
  }

  const first = segments[0]!.toLowerCase();
  const hostVal = hostValue.toLowerCase();

  if (
    first === hostVal ||
    first === `custom:${hostVal}` ||
    (hostVal.includes(".") && first === hostVal.split(".")[0])
  ) {
    segments.shift();
  } else if (segments.length === 1 && !["privacy", "terms", "support", "imprint"].includes(first)) {
    return "/";
  } else if (segments.length > 1) {
    segments.shift();
  }

  const remaining = segments.join("/");
  return remaining ? `/${remaining}` : "/";
}
