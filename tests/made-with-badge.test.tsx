import { describe, it, expect, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  MadeWithShipSprintBadge,
  resolveMadeWithBadgeHref,
} from "@/components/ui/made-with-shipsprint-badge";
import { PageRenderer } from "@/components/renderer/page-renderer";
import { SiteRenderer } from "@/components/renderer/site-renderer";
import { getFlagshipDefaultContent } from "@/lib/templates";
import type { SiteContent, SitePage } from "@/types/database";
import { planForDisplay } from "@/lib/plans";

const ORIGINAL_APP_URL = process.env.NEXT_PUBLIC_APP_URL;
const ORIGINAL_ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

afterEach(() => {
  process.env.NEXT_PUBLIC_APP_URL = ORIGINAL_APP_URL;
  process.env.NEXT_PUBLIC_ROOT_DOMAIN = ORIGINAL_ROOT_DOMAIN;
});

function sampleContent(): SiteContent {
  return getFlagshipDefaultContent("FocusFlow");
}

function samplePage(): SitePage {
  return {
    id: "page-privacy",
    slug: "privacy",
    title: "Privacy Policy",
    page_type: "privacy",
    content_markdown: "# Privacy Policy\n\nNo personal data is sold.",
    is_published: true,
    updated_at: "2026-12-01T00:00:00.000Z",
  };
}

describe("MadeWithShipSprintBadge root referral link", () => {
  it("resolves an absolute platform URL with referral UTMs instead of '/'", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;

    const href = resolveMadeWithBadgeHref("focusflow");
    expect(href).toBe(
      "https://shipsprint.site/?utm_source=made_with_badge&utm_medium=referral&utm_campaign=focusflow"
    );
  });

  it("uses configured NEXT_PUBLIC_APP_URL cleanly without trailing double slashes", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://shipsprint.site/";
    const href = resolveMadeWithBadgeHref();
    expect(href).toBe(
      "https://shipsprint.site/?utm_source=made_with_badge&utm_medium=referral"
    );
  });

  it("renders a real external anchor with rel='noopener' (preserving Referer) on published sites", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;

    const html = renderToStaticMarkup(
      <MadeWithShipSprintBadge isPreview={false} siteSlug="focusflow" />
    );

    expect(html).toContain(
      'href="https://shipsprint.site/?utm_source=made_with_badge&amp;utm_medium=referral&amp;utm_campaign=focusflow"'
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener"');
    expect(html).not.toContain('href="/"');
    expect(html).not.toContain("noreferrer");
  });

  it("renders a non-navigating note pill in preview mode", () => {
    const html = renderToStaticMarkup(
      <MadeWithShipSprintBadge isPreview={true} siteSlug="focusflow" />
    );

    expect(html).toContain('data-testid="made-with-shipsprint-badge"');
    expect(html).toContain('role="note"');
    expect(html).not.toContain("<a ");
    expect(html).not.toContain('href="#"');
  });

  it("wires siteSlug into SiteRenderer on Free plan and hides badge on paid plans", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;

    const freeHtml = renderToStaticMarkup(
      <SiteRenderer
        content={sampleContent()}
        plan={planForDisplay("free")}
        isPreview={false}
        slug="focusflow"
      />
    );
    expect(freeHtml).toContain("utm_campaign=focusflow");

    const basicHtml = renderToStaticMarkup(
      <SiteRenderer
        content={sampleContent()}
        plan={planForDisplay("basic")}
        isPreview={false}
        slug="focusflow"
      />
    );
    expect(basicHtml).not.toContain("made-with-shipsprint-badge");
  });

  it("wires siteSlug and isPreview through PageRenderer", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;

    const liveSubpageHtml = renderToStaticMarkup(
      <PageRenderer
        content={sampleContent()}
        page={samplePage()}
        siteSlug="focusflow"
        isPreview={false}
        plan={planForDisplay("free")}
      />
    );
    expect(liveSubpageHtml).toContain("utm_campaign=focusflow");
    expect(liveSubpageHtml).toContain('target="_blank"');

    const draftSubpageHtml = renderToStaticMarkup(
      <PageRenderer
        content={sampleContent()}
        page={samplePage()}
        siteSlug="focusflow"
        isPreview={true}
        plan={planForDisplay("free")}
      />
    );
    expect(draftSubpageHtml).toContain('role="note"');
    expect(draftSubpageHtml).not.toContain("utm_source=made_with_badge");
  });
});
