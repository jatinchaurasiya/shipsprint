import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * H12 regression guard — ShipSprint's own legal pages.
 *
 * The audit found the imprint/privacy/terms incomplete for a paid, EU-facing
 * service: no identifiable legal entity, no DMCA procedure, no GDPR legal
 * bases/transfers/retention/complaint right, and no governing law or
 * severability. These are content-shape assertions on purpose: the failure
 * mode is a section silently disappearing in a redesign, which no runtime
 * test would catch.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const imprint = read("app/imprint/page.tsx");
const privacy = read("app/privacy/page.tsx");
const terms = read("app/terms/page.tsx");
const entity = read("lib/legal-entity.ts");
const footer = read("components/brand/site-footer.tsx");
const signup = read("app/(auth)/signup/page.tsx");

describe("H12 — single source of legal identity", () => {
  it("defines the identity once and imports it everywhere", () => {
    expect(entity).toMatch(/export const LEGAL_ENTITY/);
    for (const page of [imprint, privacy, terms]) {
      expect(page).toMatch(/from "@\/lib\/legal-entity"/);
    }
  });

  it("publishes one legal and privacy address, not several", () => {
    // privacy@ and legal@ were used interchangeably. legal@ is the single
    // legal/privacy/DMCA contact and is the one published in the imprint.
    expect(entity).toMatch(/legalEmail:\s*"legal@shipsprint\.site"/);
    expect(entity).toMatch(/privacyEmail:\s*"legal@shipsprint\.site"/);
    expect(entity).toMatch(/dmcaAgentEmail:\s*"legal@shipsprint\.site"/);
    const all = [imprint, privacy, terms, footer, signup].join("\n");
    expect(all).not.toMatch(/privacy@shipsprint\.site/);
    expect(all).not.toMatch(/dmca@shipsprint\.site/);
  });
});

describe("H12a — imprint identifies a real entity", () => {
  it("names the operator, entity description, country, and responsible person", () => {
    expect(imprint).toMatch(/operatorName/);
    expect(imprint).toMatch(/entityDescription/);
    expect(imprint).toMatch(/postalAddress/);
    expect(imprint).toMatch(/Responsible for the content/);
    expect(entity).toMatch(/operatorName:\s*"Jatin Chaurasiya"/);
    expect(entity).toMatch(/country:\s*"India"/);
  });

  it("states the company/VAT position instead of omitting it", () => {
    expect(imprint).toMatch(/Company \/ VAT number/);
    expect(imprint).toMatch(/not a\s+registered company/);
  });

  it("links the copyright procedure and the designated agent", () => {
    expect(imprint).toMatch(/designated\s+agent/);
    expect(imprint).toMatch(/\/terms#copyright/);
  });
});

describe("H12b — DMCA procedure", () => {
  it("has a designated agent, notice elements, counter-notice, and repeat-infringer policy", () => {
    expect(terms).toMatch(/id="copyright"/);
    expect(terms).toMatch(/designated agent/);
    expect(terms).toMatch(/penalty of perjury/);
    expect(terms).toMatch(/Counter-notification/);
    expect(terms).toMatch(/Repeat infringers/);
    expect(terms).toMatch(/10 to 14 business days/);
  });
});

describe("H12c — privacy policy covers GDPR duties", () => {
  it("identifies the controller and the processor role for customer sites", () => {
    expect(privacy).toMatch(/data controller/i);
    expect(privacy).toMatch(/processor/i);
  });

  it("lists the legal bases", () => {
    expect(privacy).toMatch(/Art\. 6\(1\)\(b\)/);
    expect(privacy).toMatch(/Art\. 6\(1\)\(f\)/);
    expect(privacy).toMatch(/Art\. 6\(1\)\(a\)/);
    expect(privacy).toMatch(/Art\. 6\(1\)\(c\)/);
  });

  it("discloses international transfers and safeguards", () => {
    expect(privacy).toMatch(/United States/);
    expect(privacy).toMatch(/standard contractual clauses/);
    expect(privacy).toMatch(/Data Privacy Framework/);
  });

  it("gives per-category retention periods that match the code", () => {
    // 90-day analytics prune: app/api/cron/maintenance/route.ts
    expect(privacy).toMatch(/90 days/);
    // 180-day consent cookie: lib/consent.ts
    expect(privacy).toMatch(/180 days/);
    expect(privacy).toMatch(/7 days/);
    expect(privacy).toMatch(/30 days/);
  });

  it("states the complaint right, children's data, and breach handling", () => {
    expect(privacy).toMatch(/supervisory authority/);
    expect(privacy).toMatch(/Data Protection Board of India/);
    expect(privacy).toMatch(/children/i);
    expect(privacy).toMatch(/72 hours/);
  });

  it("keeps the analytics description truthful (H4)", () => {
    expect(privacy).toMatch(/Google Tag Manager/);
    expect(privacy).toMatch(/Minilytics/);
    expect(privacy).toMatch(/shipsprint_consent/);
    expect(privacy).not.toMatch(/No Third-Party Cookies:/);
    expect(privacy).toMatch(/may set cookies/);
  });
});

describe("H12d — terms have the missing clauses", () => {
  it("has governing law and jurisdiction (India)", () => {
    expect(terms).toMatch(/Governing law and jurisdiction/);
    expect(entity).toMatch(/governingCountry:\s*"India"/);
  });

  it("has entire agreement, severability, and no waiver", () => {
    expect(terms).toMatch(/Entire agreement/);
    expect(terms).toMatch(/Severability/);
    expect(terms).toMatch(/No waiver/);
  });

  it("gives a suspension notice and an appeal process", () => {
    expect(terms).toMatch(/appeal/i);
    expect(terms).toMatch(/10 business days/);
  });

  it("preserves mandatory consumer rights despite the governing law", () => {
    expect(terms).toMatch(/consumer law/);
  });
});

describe("H12e — signup acceptance links the final documents", () => {
  it("links terms and privacy from the required checkbox", () => {
    expect(signup).toMatch(/href="\/terms"/);
    expect(signup).toMatch(/href="\/privacy"/);
    expect(signup).toMatch(/required/);
  });
});
