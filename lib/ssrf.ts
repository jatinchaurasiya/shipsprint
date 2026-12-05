import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Checks whether an IPv4 address belongs to loopback, private, link-local,
 * CGNAT, documentation, multicast, or reserved space.
 */
function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((segment) => Number(segment));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b, c] = parts as [number, number, number, number];

  // 0.0.0.0/8 ("this network")
  if (a === 0) return true;
  // 10.0.0.0/8 (RFC 1918 private)
  if (a === 10) return true;
  // 100.64.0.0/10 (RFC 6598 CGNAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local + cloud metadata 169.254.169.254)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (RFC 1918 private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 (IETF protocol assignments)
  if (a === 192 && b === 0 && c === 0) return true;
  // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 0 && c === 2) return true;
  // 192.168.0.0/16 (RFC 1918 private)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 198.51.100.0/24 (TEST-NET-2)
  if (a === 198 && b === 51 && c === 100) return true;
  // 203.0.113.0/24 (TEST-NET-3)
  if (a === 203 && b === 0 && c === 113) return true;
  // 224.0.0.0/4 (multicast) and 240.0.0.0/4 (reserved / broadcast)
  if (a >= 224) return true;

  return false;
}

/**
 * Expands a textual IPv6 address into 8 normalized 16-bit integer groups.
 * Handles `::` zero compression and trailing IPv4-embedded forms like `::ffff:127.0.0.1`.
 */
function parseIpv6Groups(raw: string): number[] | null {
  let addr = raw.toLowerCase();
  const zoneIdx = addr.indexOf("%");
  if (zoneIdx !== -1) addr = addr.slice(0, zoneIdx);

  // Convert trailing dotted-quad IPv4 to two 16-bit hex groups.
  const lastColon = addr.lastIndexOf(":");
  if (lastColon !== -1 && addr.slice(lastColon + 1).includes(".")) {
    const v4 = addr.slice(lastColon + 1);
    const octets = v4.split(".").map((n) => Number(n));
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return null;
    }
    const hi = ((octets[0]! << 8) | octets[1]!).toString(16);
    const lo = ((octets[2]! << 8) | octets[3]!).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const parts = addr.split("::");
  if (parts.length > 2) return null;

  const left = parts[0] ? parts[0].split(":").filter(Boolean) : [];
  const right = parts[1] ? parts[1].split(":").filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if ((parts.length === 1 && missing !== 0) || (parts.length === 2 && missing < 0)) {
    return null;
  }

  const hexGroups = [
    ...left,
    ...Array.from({ length: Math.max(0, missing) }, () => "0"),
    ...right,
  ];
  if (hexGroups.length !== 8) return null;

  const nums = hexGroups.map((g) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN));
  if (nums.some((n) => Number.isNaN(n))) return null;
  return nums;
}

/**
 * Returns true if the supplied IPv4/IPv6 literal is loopback, private, link-local,
 * ULA, multicast, unspecified, or otherwise unsafe for outbound SSRF targets.
 */
export function isBlockedIp(rawIp: string): boolean {
  const cleaned = rawIp.trim().replace(/^\[|\]$/g, "");
  const cleanNoZone = cleaned.includes("%")
    ? cleaned.slice(0, cleaned.indexOf("%"))
    : cleaned;

  const version = isIP(cleanNoZone);
  if (version === 4) return isBlockedIpv4(cleanNoZone);
  if (version !== 6) return true; // Fail closed on unparseable IP

  const g = parseIpv6Groups(cleanNoZone);
  if (!g) return true;

  // :: (unspecified) and ::1 (loopback)
  if (g.every((v) => v === 0)) return true;
  if (g.slice(0, 7).every((v) => v === 0) && g[7] === 1) return true;

  // ::ffff:0:0/96 IPv4-mapped IPv6 -> unwrap and validate embedded IPv4
  if (g.slice(0, 5).every((v) => v === 0) && g[5] === 0xffff) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
    return isBlockedIpv4(v4);
  }

  // ::/96 deprecated IPv4-compatible
  if (g.slice(0, 6).every((v) => v === 0)) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
    return isBlockedIpv4(v4);
  }

  // 100::/64 (discard-only)
  if (g[0] === 0x0100 && g.slice(1, 4).every((v) => v === 0)) return true;

  // 2001:db8::/32 (documentation)
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true;

  // 64:ff9b::/96 & 64:ff9b:1::/48 (NAT64)
  if (g[0] === 0x0064 && g[1] === 0xff9b) return true;

  // fc00::/7 (Unique Local Address)
  if ((g[0]! & 0xfe00) === 0xfc00) return true;

  // fe80::/10 (Link-local)
  if ((g[0]! & 0xffc0) === 0xfe80) return true;

  // fec0::/10 (Deprecated site-local)
  if ((g[0]! & 0xffc0) === 0xfec0) return true;

  // ff00::/8 (Multicast)
  if ((g[0]! & 0xff00) === 0xff00) return true;

  return false;
}

const RESTRICTED_HOST_SUFFIXES = [
  ".local",
  ".internal",
  ".localhost",
  ".arpa",
  ".home",
  ".lan",
];

/**
 * Resolves a candidate hostname and verifies every resolved A/AAAA address
 * is a globally routable public IP before making outbound requests.
 */
export async function assertPublicHostname(
  rawHostname: string,
  lookupFn: (
    host: string,
    opts: { all: true }
  ) => Promise<{ address: string; family: number }[]> = (host, opts) =>
    lookup(host, opts)
): Promise<{ ok: true; addresses: string[] } | { ok: false; reason: string }> {
  const hostname = rawHostname.trim().toLowerCase().replace(/\.$/, "");
  if (!hostname || hostname.length > 253) {
    return { ok: false, reason: "Invalid hostname." };
  }

  // Reject bare internal service names (e.g. localhost, redis, app, metadata)
  if (
    hostname === "localhost" ||
    !hostname.includes(".") ||
    RESTRICTED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    return { ok: false, reason: "Internal or reserved hostname is not allowed." };
  }

  // Reject raw IP literals directly (custom domains must be DNS hostnames)
  if (isIP(hostname) !== 0) {
    return { ok: false, reason: "IP addresses are not permitted." };
  }

  try {
    const records = await lookupFn(hostname, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: "Hostname did not resolve to any IP address." };
    }

    const addresses: string[] = [];
    for (const rec of records) {
      if (isBlockedIp(rec.address)) {
        return {
          ok: false,
          reason: `Hostname resolved to a blocked private or reserved IP (${rec.address}).`,
        };
      }
      addresses.push(rec.address);
    }

    return { ok: true, addresses };
  } catch {
    return { ok: false, reason: "DNS lookup failed for hostname." };
  }
}
