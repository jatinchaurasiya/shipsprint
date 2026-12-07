import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildPlatformEntityGraph,
  buildSubpageEntityGraph,
} from "@/components/seo/json-ld";
import { auditCopy } from "@/lib/slop-detector";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));
vi.mock("@/lib/site-lookup", () => ({
  resolvePublicSite: vi.fn(),
}));

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("Root Production SEO / AEO / GEO Guards", () => {
  const prevRootDomain = process.env.ROOT_DOMAIN;
  const prevPublicRootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

  beforeEach(() => {
    process.env.ROOT_DOMAIN = "shipsprint.site";
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "shipsprint.site";
    vi.resetModules();
  });

  afterEach(() => {
    if (prevRootDomain === undefined) delete process.env.ROOT_DOMAIN;
    else process.env.ROOT_DOMAIN = prevRootDomain;
    if (prevPublicRootDomain === undefined) delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    else process.env.NEXT_PUBLIC_ROOT_DOMAIN = prevPublicRootDomain;
  });

  it("auth route layouts set noindex, follow, unique titles, and canonicals", () => {
    for (const path of [
      "app/(auth)/login/layout.tsx",
      "app/(auth)/signup/layout.tsx",
      "app/(auth)/forgot-password/layout.tsx",
      "app/(auth)/reset-password/layout.tsx",
    ]) {
      const src = read(path);
      expect(src, path).toContain("index: false");
      expect(src, path).toContain("follow: true");
      expect(src, path).toContain("canonical:");
    }
    const signupSrc = read("app/(auth)/signup/page.tsx");
    expect(signupSrc).toContain("Create your free ShipSprint account");
    expect(signupSrc).toContain("Create your ShipSprint Basic account");
    expect(signupSrc).toContain("Create your ShipSprint Pro account");
  });

  it("homepage sets ISR revalidate, self-canonical, main landmark, skip link, and removes unbacked stats", async () => {
    const pageSrc = read("app/page.tsx");
    const howSrc = read("components/marketing/how-it-works.tsx");
    const { PLAN_FEATURES, formatPlanFeatureText, planForDisplay } = await import("@/lib/plans");

    expect(pageSrc).toContain("export const revalidate = 300");
    expect(pageSrc).toContain('path: "/"');
    expect(pageSrc).toContain('<main id="main">');
    expect(pageSrc).toContain('href="#main"');
    expect(pageSrc).toContain('fetchPriority="high"');
    expect(pageSrc).not.toContain('<ShipSprintLogo href="/" size="sm" priority');
    expect(pageSrc).not.toContain("Uptime SLA");
    expect(pageSrc).not.toContain("every install tracked");
    expect(pageSrc).not.toContain("Weekly installs");
    expect(pageSrc).not.toContain("Average indie maker rating");
    expect(pageSrc).not.toContain('"ZH"');
    expect(pageSrc).toContain('href="/examples"');
    expect(pageSrc).toContain("See flagship layout");
    expect(pageSrc).toContain("every store tap tracked");
    expect(howSrc).toContain("ShipSprint gives every app the same conversion-focused layout.");

    const emailFeature = PLAN_FEATURES.find((f) => f.label === "Email capture")!;
    expect(
      formatPlanFeatureText(emailFeature, emailFeature.get(planForDisplay("basic")))
    ).toBe("Unlimited email capture");
  });

  it("/robots.txt serves one sitemap, explicit AI crawler groups, and Content-Signal allowing search and training", async () => {
    const { GET: getRobots } = await import("@/app/robots.txt/route");
    const req = new Request("https://shipsprint.site/robots.txt", {
      headers: { host: "shipsprint.site" },
    });
    const res = await getRobots(req as any);
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain("Sitemap: https://shipsprint.site/sitemap.xml");
    expect(body).not.toContain("site.xml");
    expect(body).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=yes");
    for (const bot of [
      "OAI-SearchBot",
      "GPTBot",
      "PerplexityBot",
      "ClaudeBot",
      "Claude-SearchBot",
      "Google-Extended",
    ]) {
      expect(body).toContain(`User-Agent: ${bot}`);
    }
  });

  it("/site.xml redirects 301 to /sitemap.xml on the platform host", async () => {
    const { GET: getSiteXml } = await import("@/app/site.xml/route");
    const req = new Request("https://shipsprint.site/site.xml", {
      headers: { host: "shipsprint.site" },
    });
    const res = await getSiteXml(req as any);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://shipsprint.site/sitemap.xml");
  });

  it("/llms.txt returns 200 text/plain with single-layout summary and hub links on root domain", async () => {
    const { GET: getLlms } = await import("@/app/llms.txt/route");
    const req = new Request("https://shipsprint.site/llms.txt", {
      headers: { host: "shipsprint.site" },
    });
    const res = await getLlms(req as any);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
    const body = await res.text();
    expect(body).toContain("# ShipSprint");
    expect(body).toContain("Jatin Chaurasiya");
    expect(body).toContain("single flagship landing page layout");
    expect(body).toContain("https://shipsprint.site/");
    expect(body).toContain("https://shipsprint.site/pricing");
    expect(body).toContain("https://shipsprint.site/faq");
    expect(body).not.toContain("/templates");
  });

  it("static platform sitemap entries emit deterministic lastModified and include /pricing and /faq", async () => {
    const { resolveSitemapEntries } = await import("@/lib/sitemap");
    const first = await resolveSitemapEntries("shipsprint.site");
    await new Promise((r) => setTimeout(r, 15));
    const second = await resolveSitemapEntries("shipsprint.site");
    const firstHome = first.find((e) => e.url === "https://shipsprint.site/");
    const secondHome = second.find((e) => e.url === "https://shipsprint.site/");
    expect(firstHome?.lastModified).toEqual(secondHome?.lastModified);
    expect(first.some((e) => e.url === "https://shipsprint.site/pricing")).toBe(true);
    expect(first.some((e) => e.url === "https://shipsprint.site/faq")).toBe(true);
    expect(first.every((e) => e.url.startsWith("https://shipsprint.site/"))).toBe(true);
  });

  it("JSON-LD entity graph links Organization, WebSite, and SoftwareApplication without fake ratings or PostalAddress", () => {
    const graph = buildPlatformEntityGraph([
      {
        "@type": "Offer",
        name: "Free",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/OnlineOnly",
      },
    ]) as { "@graph": Array<Record<string, unknown>> };
    const types = graph["@graph"].map((n) => n["@type"]);
    expect(types).toContain("Organization");
    expect(types).toContain("WebSite");
    expect(types).toContain("SoftwareApplication");
    const org = graph["@graph"].find((n) => n["@type"] === "Organization") as Record<string, unknown>;
    expect(org.legalName).toBe("ShipSprint Operations");
    expect((org.founder as Record<string, unknown>)?.name).toBe("Jatin Chaurasiya");
    expect((org.foundingLocation as Record<string, unknown>)?.name).toBe("India");
    expect(org.areaServed).toBe("Worldwide");
    const serialized = JSON.stringify(graph);
    expect(serialized).toContain("https://shipsprint.site/#organization");
    expect(serialized).not.toContain("aggregateRating");
    expect(serialized).not.toContain("PostalAddress");

    const subGraph = buildSubpageEntityGraph([
      { name: "Home", url: "https://shipsprint.site/" },
      { name: "Imprint / Legal Notice", url: "https://shipsprint.site/imprint" },
    ]) as { "@graph": Array<Record<string, unknown>> };
    expect(subGraph["@graph"].map((n) => n["@type"])).toEqual([
      "Organization",
      "WebSite",
      "BreadcrumbList",
    ]);
  });

  it("root metadata copy passes slop quality check", () => {
    const heroCopy =
      "ShipSprint turns your App Store and Google Play links, screenshots and app icon into a fast, mobile-first landing page. Free to start, live in minutes.";
    expect(auditCopy(heroCopy).isClean).toBe(true);
  });

  it("homepage and legal metadata obey length, brand-echo, and share-card rules (Step 1.4)", async () => {
    const {
      PLATFORM_HOME_TITLE,
      PLATFORM_HOME_DESCRIPTION,
      PLATFORM_OG_IMAGE_ALT,
      buildMarketingMetadata,
    } = await import("@/lib/seo-metadata");

    expect(PLATFORM_HOME_TITLE.length).toBeLessThanOrEqual(60);
    expect(PLATFORM_HOME_DESCRIPTION.length).toBeGreaterThanOrEqual(120);
    expect(PLATFORM_HOME_DESCRIPTION.length).toBeLessThanOrEqual(155);
    expect(PLATFORM_HOME_DESCRIPTION).not.toMatch(/apple-inspired/i);
    expect(PLATFORM_OG_IMAGE_ALT).not.toMatch(/60 seconds/i);

    const imprintMeta = buildMarketingMetadata({
      title: "Imprint / Legal Notice — ShipSprint",
      description:
        "Legal provider details: sole proprietor identity, India country notice, support and legal contact emails, and copyright notice procedure.",
      path: "/imprint",
    });
    expect(imprintMeta.openGraph?.title).toBe("Imprint / Legal Notice — ShipSprint");
    expect(imprintMeta.openGraph?.url).toBe("https://shipsprint.site/imprint");
    expect(imprintMeta.twitter?.title).toBe("Imprint / Legal Notice — ShipSprint");

    for (const legalFile of [
      "app/imprint/page.tsx",
      "app/privacy/page.tsx",
      "app/terms/page.tsx",
    ]) {
      const src = read(legalFile);
      expect(src, legalFile).toContain("buildMarketingMetadata");
      const descMatch = src.match(/description:\s*\n?\s*"([^"]+)"/);
      expect(descMatch, `${legalFile} description`).not.toBeNull();
      const desc = descMatch![1]!;
      expect(desc.length, `${legalFile} desc length`).toBeGreaterThanOrEqual(120);
      expect(desc.length, `${legalFile} desc length`).toBeLessThanOrEqual(155);
      expect(desc, `${legalFile} desc brand echo`).not.toContain("ShipSprint");
    }
  });

  it("/pricing and /faq metadata, marketing paths, and FAQ copy pass SEO and SlopMonster checks", async () => {
    const { isMarketingPath } = await import("@/lib/consent");
    const { HOME_FAQS, PRICING_FAQS, FAQ_CATEGORIES } = await import("@/lib/faq-data");

    expect(isMarketingPath("/pricing")).toBe(true);
    expect(isMarketingPath("/faq")).toBe(true);

    for (const pagePath of ["app/pricing/page.tsx", "app/faq/page.tsx"]) {
      const src = read(pagePath);
      expect(src, pagePath).toContain("export const revalidate = 300");
      expect(src, pagePath).toContain("buildMarketingMetadata");
      const titleMatch = src.match(/title:\s*"([^"]+)"/);
      const descMatch = src.match(/description:\s*\n?\s*"([^"]+)"/);
      expect(titleMatch?.[1]?.length).toBeLessThanOrEqual(60);
      expect(descMatch?.[1]?.length).toBeGreaterThanOrEqual(120);
      expect(descMatch?.[1]?.length).toBeLessThanOrEqual(155);
    }

    const allFaqs = [
      ...HOME_FAQS,
      ...PRICING_FAQS,
      ...FAQ_CATEGORIES.flatMap((c) => c.items),
    ];
    for (const item of allFaqs) {
      // Plan limits (e.g. 100 subscribers / 100 signups) are verified constants from lib/plans.ts.
      const audit = auditCopy(`${item.q} ${item.a}`, { allowProof: true });
      expect(audit.isClean, `SlopMonster hit in FAQ ${item.id}: ${JSON.stringify(audit.hits)}`).toBe(
        true
      );
    }
  });

  it("all 11 Phase 5 P1 routes are in marketing paths, sitemap, llms.txt, pass metadata bounds and SlopMonster", async () => {
    const { isMarketingPath } = await import("@/lib/consent");
    const { resolveSitemapEntries } = await import("@/lib/sitemap");
    const { GET: getLlms } = await import("@/app/llms.txt/route");
    const { USE_CASE_PAGES } = await import("@/lib/use-case-pages");
    const { COMPARE_PAGES } = await import("@/lib/compare-pages");
    const { generatePrivacyPolicy } = await import("@/lib/legal-pages");

    const p1Paths = [
      "/ios-app-landing-page",
      "/android-app-landing-page",
      "/app-store-landing-page",
      "/use-cases/app-launch",
      "/examples",
      "/compare/shipsprint-vs-carrd",
      "/compare/shipsprint-vs-framer",
      "/compare/shipsprint-vs-applaunchflow",
      "/compare/shipsprint-vs-superapp",
      "/tools/privacy-policy-generator",
      "/about",
    ];

    const sitemapEntries = await resolveSitemapEntries("shipsprint.site");
    const sitemapUrls = new Set(sitemapEntries.map((entry) => entry.url));

    const llmsRes = await getLlms(
      new Request("https://shipsprint.site/llms.txt", {
        headers: { host: "shipsprint.site" },
      }) as any
    );
    expect(llmsRes.status).toBe(200);
    const llmsBody = await llmsRes.text();

    for (const routePath of p1Paths) {
      expect(isMarketingPath(routePath), `isMarketingPath(${routePath})`).toBe(true);
      expect(sitemapUrls.has(`https://shipsprint.site${routePath}`), `sitemap has ${routePath}`).toBe(
        true
      );
      expect(llmsBody, `llms.txt has ${routePath}`).toContain(`https://shipsprint.site${routePath}`);
    }

    for (const [key, page] of Object.entries(USE_CASE_PAGES)) {
      expect(page.titleTag.length, `${key} title <= 60`).toBeLessThanOrEqual(60);
      expect(page.metaDescription.length, `${key} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(page.metaDescription.length, `${key} desc <= 155`).toBeLessThanOrEqual(155);
      const chunks = [
        page.eyebrow,
        page.h1,
        page.lead,
        page.answerHeading,
        page.answerBody,
        page.checklistTitle,
        ...page.checklistItems,
        ...page.highlights.map((h) => `${h.title} ${h.body}`),
        ...page.faqs.map((f) => `${f.q} ${f.a}`),
      ];
      for (const chunk of chunks) {
        const audit = auditCopy(chunk, { allowProof: true });
        expect(audit.isClean, `UseCase ${key} slop: ${JSON.stringify(audit.hits)}`).toBe(true);
      }
    }

    for (const [key, page] of Object.entries(COMPARE_PAGES)) {
      expect(page.titleTag.length, `${key} title <= 60`).toBeLessThanOrEqual(60);
      expect(page.metaDescription.length, `${key} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(page.metaDescription.length, `${key} desc <= 155`).toBeLessThanOrEqual(155);
      const chunks = [
        page.eyebrow,
        page.h1,
        page.lead,
        page.verdictTitle,
        page.verdictBody,
        ...page.rows.map((r) => `${r.dimension} ${r.shipsprint} ${r.competitor}`),
        ...page.chooseShipSprint,
        ...page.chooseCompetitor,
        ...page.faqs.map((f) => `${f.q} ${f.a}`),
      ];
      for (const chunk of chunks) {
        const audit = auditCopy(chunk, { allowProof: true });
        expect(audit.isClean, `Compare ${key} slop: ${JSON.stringify(audit.hits)}`).toBe(true);
      }
    }

    for (const pagePath of [
      "app/examples/page.tsx",
      "app/about/page.tsx",
      "app/tools/privacy-policy-generator/page.tsx",
    ]) {
      const src = read(pagePath);
      expect(src, pagePath).toContain("export const revalidate = 300");
      expect(src, pagePath).toContain("buildMarketingMetadata");
      const titleMatch = src.match(/title:\s*"([^"]+)"/);
      const descMatch = src.match(/description:\s*\n?\s*"([^"]+)"/);
      expect(titleMatch?.[1]?.length, `${pagePath} title <= 60`).toBeLessThanOrEqual(60);
      expect(descMatch?.[1]?.length, `${pagePath} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(descMatch?.[1]?.length, `${pagePath} desc <= 155`).toBeLessThanOrEqual(155);
    }

    const legacyPolicy = generatePrivacyPolicy("MyApp", "a@b.com");
    expect(legacyPolicy).toContain("Apple App Store and Google Play");
    expect(legacyPolicy).toContain("Account Deletion");
    expect(legacyPolicy).toContain("GDPR & Regional Privacy Rights");

    const iosNoAccountPolicy = generatePrivacyPolicy("MyApp", "a@b.com", {
      platform: "ios",
      collectAccount: false,
      gdprCompliant: false,
      supportUrl: "javascript:alert(1)",
    });
    expect(iosNoAccountPolicy).not.toContain("request the deletion of your account");
    expect(iosNoAccountPolicy).not.toContain("Google Play");
    expect(iosNoAccountPolicy).not.toContain("GDPR & Regional Privacy Rights");
    expect(iosNoAccountPolicy).not.toContain("javascript:alert(1)");
    expect(iosNoAccountPolicy).toContain("Apple App Store");
    expect(iosNoAccountPolicy).toContain("does not require user accounts");

    const gdprSupportPolicy = generatePrivacyPolicy("MyApp", "a@b.com", {
      supportUrl: "https://myapp.shipsprint.site/support",
    });
    expect(gdprSupportPolicy).toContain("https://myapp.shipsprint.site/support");
    expect(read("app/tools/privacy-policy-generator/page.tsx")).toContain(
      "App Support URL + GDPR-Ready Privacy Policy"
    );
  });

  it("Phase 4 performance: uses next/font/local latin preloads, inlineCss, and single-size hero LCP image without logo preloads", () => {
    const nextConfigSrc = read("next.config.ts");
    const layoutSrc = read("app/layout.tsx");
    const pageSrc = read("app/page.tsx");
    const logoSrc = read("components/brand/logo.tsx");

    expect(nextConfigSrc).toContain("inlineCss: true");
    expect(layoutSrc).toContain('from "next/font/local"');
    expect(layoutSrc).not.toContain('import "@fontsource/');
    expect(layoutSrc).toContain("inter-latin-400-normal.woff2");
    expect(layoutSrc).toContain("inter-latin-600-normal.woff2");
    expect(layoutSrc).toContain("geist-mono-latin-400-normal.woff2");

    expect(pageSrc).toContain('from "next/font/local"');
    expect(pageSrc).toContain("plus-jakarta-sans-latin-600-normal.woff2");
    expect(pageSrc).not.toContain("@fontsource/plus-jakarta-sans/600.css");
    expect(pageSrc).not.toContain("@fontsource/plus-jakarta-sans/700.css");

    // Both hero mockups share the same sizes attribute so mobile does not download two image widths.
    const heroSizesMatches = pageSrc.match(
      /sizes="\(max-width: 640px\) 190px, \(max-width: 1024px\) 218px, 235px"/g
    );
    expect(heroSizesMatches?.length).toBe(2);

    // Logo defaults priority to false and sets responsive sizes.
    expect(logoSrc).toContain("priority = false");
    expect(logoSrc).toContain('sizes="(max-width: 640px) 150px, 220px"');
  });

  it("Phase 4 steps 4.3-4.5: edge ISR CSP, modern browserslist, lazy client JS, 44px mobile header drawer, and compact consent bar", () => {
    const pkgSrc = read("package.json");
    const proxySrc = read("proxy.ts");
    const caddySrc = read("infra/Caddyfile");
    const pageSrc = read("app/page.tsx");
    const headerSrc = read("components/marketing/marketing-header.tsx");
    const mobileMenuSrc = read("components/marketing/mobile-menu.tsx");
    const consentSrc = read("components/analytics/analytics-consent.tsx");
    const smoothScrollSrc = read("components/providers/smooth-scroll.tsx");
    const howLazySrc = read("components/marketing/how-it-works-lazy.tsx");

    expect(pkgSrc).toContain('"browserslist"');
    expect(proxySrc).toContain('buildCsp("marketing-static"');
    expect(caddySrc).toContain("encode zstd gzip");

    expect(pageSrc).toContain("HowItWorksLazy");
    expect(pageSrc).toContain("below-fold-auto");
    expect(howLazySrc).toContain('dynamic(');
    expect(howLazySrc).toContain("ShipSprint gives every app the same conversion-focused layout.");
    expect(smoothScrollSrc).toContain("requestIdleCallback");

    expect(headerSrc).toContain("<MobileMenu />");
    expect(mobileMenuSrc).toContain("h-11 w-11");
    expect(mobileMenuSrc).toContain('href: "/examples"');
    expect(mobileMenuSrc).toContain('href: "/pricing"');
    expect(mobileMenuSrc).toContain('href: "/faq"');
    expect(mobileMenuSrc).toContain('href: "/tools/privacy-policy-generator"');
    expect(mobileMenuSrc).toContain('href: "/about"');

    expect(consentSrc).toContain("Analytics stay off unless accepted.");
    expect(consentSrc).toContain("requestIdleCallback");
  });

  it("Phase 5C /blog hub, 6 guides, /for/indie-makers, and IndexNow are wired cleanly and pass SlopMonster", async () => {
    const { BLOG_POSTS } = await import("@/lib/blog-posts");
    const { isMarketingPath } = await import("@/lib/consent");
    const { resolveSitemapEntries } = await import("@/lib/sitemap");
    const { GET: getLlms } = await import("@/app/llms.txt/route");
    const { INDEXNOW_KEY, INDEXNOW_KEY_PATH } = await import("@/lib/indexnow");
    const { buildArticleEntityGraph } = await import("@/components/seo/json-ld");

    expect(BLOG_POSTS.length).toBe(6);
    expect(isMarketingPath("/blog")).toBe(true);
    expect(isMarketingPath("/for/indie-makers")).toBe(true);

    const sitemapEntries = await resolveSitemapEntries("shipsprint.site");
    const sitemapUrls = new Set(sitemapEntries.map((e) => e.url));
    expect(sitemapUrls.has("https://shipsprint.site/blog")).toBe(true);
    expect(sitemapUrls.has("https://shipsprint.site/for/indie-makers")).toBe(true);

    const llmsRes = await getLlms(
      new Request("https://shipsprint.site/llms.txt", {
        headers: { host: "shipsprint.site" },
      }) as any
    );
    const llmsBody = await llmsRes.text();
    expect(llmsBody).toContain("https://shipsprint.site/blog");
    expect(llmsBody).toContain("https://shipsprint.site/for/indie-makers");

    for (const post of BLOG_POSTS) {
      expect(isMarketingPath(post.path)).toBe(true);
      expect(sitemapUrls.has(`https://shipsprint.site${post.path}`), post.path).toBe(true);
      expect(llmsBody, post.path).toContain(`https://shipsprint.site${post.path}`);
      expect(post.titleTag.length, `${post.slug} title <= 60`).toBeLessThanOrEqual(60);
      expect(post.metaDescription.length, `${post.slug} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(post.metaDescription.length, `${post.slug} desc <= 155`).toBeLessThanOrEqual(155);

      const chunks = [
        post.h1,
        post.quickAnswer,
        ...post.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])]),
      ];
      for (const chunk of chunks) {
        const audit = auditCopy(chunk, { allowProof: true });
        expect(audit.isClean, `Blog ${post.slug} slop: ${JSON.stringify(audit.hits)}`).toBe(true);
      }
    }

    const articleGraph = buildArticleEntityGraph({
      items: [
        { name: "Home", url: "https://shipsprint.site/" },
        { name: "Blog", url: "https://shipsprint.site/blog" },
      ],
      headline: BLOG_POSTS[0]!.h1,
      description: BLOG_POSTS[0]!.metaDescription,
      url: `https://shipsprint.site${BLOG_POSTS[0]!.path}`,
      datePublished: BLOG_POSTS[0]!.publishedAt,
      dateModified: BLOG_POSTS[0]!.updatedAt,
    });
    const articleJson = JSON.stringify(articleGraph);
    expect(articleJson).toContain('"@type":"Article"');
    expect(articleJson).toContain('"Jatin Chaurasiya"');

    expect(read(`public${INDEXNOW_KEY_PATH}`).trim()).toBe(INDEXNOW_KEY);
    expect(read("scripts/ping-indexnow.mjs")).toContain(INDEXNOW_KEY);
    expect(read(".github/workflows/deploy.yml")).toContain("ping-indexnow.mjs");
  });

  it("Commercial compare, alternatives, and best roundup routes are wired cleanly and pass SlopMonster", async () => {
    const { COMPARE_PAGES } = await import("@/lib/compare-pages");
    const { ALTERNATIVE_PAGES } = await import("@/lib/alternative-pages");
    const { BEST_PAGES } = await import("@/lib/best-pages");
    const { isMarketingPath } = await import("@/lib/consent");
    const { resolveSitemapEntries } = await import("@/lib/sitemap");
    const { GET: getLlms } = await import("@/app/llms.txt/route");
    const { buildItemListEntityGraph } = await import("@/components/seo/json-ld");

    const caddySrc = read("infra/Caddyfile");
    expect(caddySrc).toContain("/alternatives/*");
    expect(caddySrc).toContain("/best/*");

    const homeSrc = read("app/page.tsx");
    expect(homeSrc).toContain("text-emerald-700");

    const sitemapEntries = await resolveSitemapEntries("shipsprint.site");
    const sitemapUrls = new Set(sitemapEntries.map((e) => e.url));
    const llmsRes = await getLlms(
      new Request("https://shipsprint.site/llms.txt", {
        headers: { host: "shipsprint.site" },
      }) as any
    );
    const llmsBody = await llmsRes.text();

    const compareAndAlt = [
      ...Object.values(COMPARE_PAGES),
      ...Object.values(ALTERNATIVE_PAGES),
    ];
    expect(Object.keys(COMPARE_PAGES).length).toBe(7);
    expect(Object.keys(ALTERNATIVE_PAGES).length).toBe(4);
    expect(Object.keys(BEST_PAGES).length).toBe(2);

    for (const page of compareAndAlt) {
      expect(isMarketingPath(page.path)).toBe(true);
      expect(sitemapUrls.has(`https://shipsprint.site${page.path}`), page.path).toBe(true);
      expect(llmsBody, page.path).toContain(`https://shipsprint.site${page.path}`);
      expect(page.titleTag.length, `${page.slug} title <= 60`).toBeLessThanOrEqual(60);
      expect(page.metaDescription.length, `${page.slug} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(page.metaDescription.length, `${page.slug} desc <= 155`).toBeLessThanOrEqual(155);

      const chunks = [
        page.h1,
        page.lead,
        page.verdictTitle,
        page.verdictBody,
        ...page.rows.map((r) => `${r.dimension} ${r.shipsprint} ${r.competitor}`),
        ...page.chooseShipSprint,
        ...page.chooseCompetitor,
        ...page.faqs.map((f) => `${f.q} ${f.a}`),
      ];
      for (const chunk of chunks) {
        const audit = auditCopy(chunk, { allowProof: true });
        expect(audit.isClean, `Page ${page.slug} slop: ${JSON.stringify(audit.hits)}`).toBe(true);
      }
    }

    for (const best of Object.values(BEST_PAGES)) {
      expect(isMarketingPath(best.path)).toBe(true);
      expect(sitemapUrls.has(`https://shipsprint.site${best.path}`), best.path).toBe(true);
      expect(llmsBody, best.path).toContain(`https://shipsprint.site${best.path}`);
      expect(best.titleTag.length, `${best.slug} title <= 60`).toBeLessThanOrEqual(60);
      expect(best.metaDescription.length, `${best.slug} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(best.metaDescription.length, `${best.slug} desc <= 155`).toBeLessThanOrEqual(155);

      const chunks = [
        best.h1,
        best.lead,
        best.disclosureNote,
        best.quickPickHeading,
        best.quickPickBody,
        ...best.items.flatMap((it) => [it.name, it.bestFor, it.summary, ...it.pros, it.tradeOff]),
        ...best.faqs.map((f) => `${f.q} ${f.a}`),
      ];
      for (const chunk of chunks) {
        const audit = auditCopy(chunk, { allowProof: true });
        expect(audit.isClean, `Best ${best.slug} slop: ${JSON.stringify(audit.hits)}`).toBe(true);
      }

      const listGraph = buildItemListEntityGraph({
        items: [{ name: "Home", url: "https://shipsprint.site/" }],
        listName: best.h1,
        listUrl: `https://shipsprint.site${best.path}`,
        listItems: best.items.map((it) => ({ name: it.name, description: it.summary })),
      });
      expect(JSON.stringify(listGraph)).toContain('"@type":"ItemList"');
    }
  });

  it("Use-case and Google Play pages (waitlist, pre-launch, product-hunt, beta-testing, app-downloads, google-play) pass SEO and SlopMonster", async () => {
    const { USE_CASE_PAGES } = await import("@/lib/use-case-pages");
    const { isMarketingPath } = await import("@/lib/consent");
    const { resolveSitemapEntries } = await import("@/lib/sitemap");
    const { GET: getLlms } = await import("@/app/llms.txt/route");

    expect(Object.keys(USE_CASE_PAGES).length).toBe(11);
    expect(read("infra/Caddyfile")).toContain("/google-play-landing-page");

    const sitemapUrls = new Set(
      (await resolveSitemapEntries("shipsprint.site")).map((e) => e.url)
    );
    const llmsBody = await (
      await getLlms(
        new Request("https://shipsprint.site/llms.txt", {
          headers: { host: "shipsprint.site" },
        }) as any
      )
    ).text();

    for (const slug of [
      "waitlist-landing-page",
      "pre-launch-landing-page",
      "product-hunt-launch",
      "beta-testing-landing-page",
      "app-downloads",
      "google-play-landing-page",
    ]) {
      const page = USE_CASE_PAGES[slug]!;
      expect(page).toBeDefined();
      expect(isMarketingPath(page.path)).toBe(true);
      expect(sitemapUrls.has(`https://shipsprint.site${page.path}`), page.path).toBe(true);
      expect(llmsBody, page.path).toContain(`https://shipsprint.site${page.path}`);
      expect(page.titleTag.length, `${slug} title <= 60`).toBeLessThanOrEqual(60);
      expect(page.metaDescription.length, `${slug} desc >= 120`).toBeGreaterThanOrEqual(120);
      expect(page.metaDescription.length, `${slug} desc <= 155`).toBeLessThanOrEqual(155);
    }
  });
});
