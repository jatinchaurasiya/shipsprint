import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  computeHorizontalScrollEdges,
  domainStatusCopy,
  generateFeatureId,
  getHorizontalWheelStep,
  normalizeWheelDelta,
  parseReleaseNotes,
  VIEWPORT_CONFIGS,
  BLANK_RELEASE,
  type DomainState,
} from "@/lib/editor";

describe("Editor Domain Status Copy", () => {
  it("reports active status with emerald tone when certificate is issued", () => {
    const state: DomainState = {
      status: "active",
      ssl_status: "active",
      dns_resolves: true,
      instructions: null,
    };
    const copy = domainStatusCopy(state);
    expect(copy.label).toBe("Active");
    expect(copy.tone).toBe("emerald");
    expect(copy.detail).toContain("DNS verified");
  });

  it("reports pending_validation with amber tone and routing guidance", () => {
    const state: DomainState = {
      status: "pending_validation",
      ssl_status: "pending",
      dns_resolves: false,
      instructions: null,
    };
    const copy = domainStatusCopy(state);
    expect(copy.label).toBe("Waiting for DNS");
    expect(copy.tone).toBe("amber");
    expect(copy.detail).toContain("routing record");
  });

  it("reports verification failure with red tone", () => {
    const state: DomainState = {
      status: "failed",
      ssl_status: "failed",
      dns_resolves: false,
      instructions: null,
    };
    const copy = domainStatusCopy(state);
    expect(copy.label).toBe("Verification failed");
    expect(copy.tone).toBe("red");
    expect(copy.detail).toContain("expected DNS records were not found");
  });

  it("defaults to pending_dns with amber tone when state is null or pending_dns", () => {
    const nullCopy = domainStatusCopy(null);
    expect(nullCopy.label).toBe("Pending DNS");
    expect(nullCopy.tone).toBe("amber");

    const pendingCopy = domainStatusCopy({
      status: "pending_dns",
      ssl_status: null,
    });
    expect(pendingCopy.label).toBe("Pending DNS");
    expect(pendingCopy.tone).toBe("amber");
  });
});

describe("Editor Helpers", () => {
  it("generates unique feature ids on consecutive invocations", () => {
    const id1 = generateFeatureId();
    const id2 = generateFeatureId();
    expect(id1).toMatch(/^feat-[a-z0-9]+-[a-z0-9]+$/);
    expect(id2).toMatch(/^feat-[a-z0-9]+-[a-z0-9]+$/);
    expect(id1).not.toBe(id2);
  });

  it("parses multiline release notes, trimming whitespace and filtering empty lines", () => {
    const raw = `
      Instant QR transfers  
      
      Live transaction detail
         Card spend controls   
    `;
    const notes = parseReleaseNotes(raw);
    expect(notes).toEqual([
      "Instant QR transfers",
      "Live transaction detail",
      "Card spend controls",
    ]);
  });

  it("returns empty array for empty release notes", () => {
    expect(parseReleaseNotes("")).toEqual([]);
    expect(parseReleaseNotes("   \n\n  \t  ")).toEqual([]);
  });

  it("provides baseline BLANK_RELEASE with empty fields", () => {
    expect(BLANK_RELEASE.eyebrow).toBe("");
    expect(BLANK_RELEASE.title).toBe("");
    expect(BLANK_RELEASE.release_notes).toEqual([]);
    expect(BLANK_RELEASE.image_url).toBe("");
  });
});

describe("Viewport Configuration", () => {
  it("provides configurations for desktop, tablet, and mobile", () => {
    expect(VIEWPORT_CONFIGS.desktop).toBeDefined();
    expect(VIEWPORT_CONFIGS.tablet).toBeDefined();
    expect(VIEWPORT_CONFIGS.mobile).toBeDefined();
  });

  it("desktop uses unrestricted 100% fluid width", () => {
    expect(VIEWPORT_CONFIGS.desktop.widthClass).toBe("w-full");
    expect(VIEWPORT_CONFIGS.desktop.dimensions).toBe("Fluid");
    expect(VIEWPORT_CONFIGS.desktop.name).toBe("Desktop");
  });

  it("tablet uses 768px width", () => {
    expect(VIEWPORT_CONFIGS.tablet.widthClass).toContain("768px");
    expect(VIEWPORT_CONFIGS.tablet.dimensions).toContain("768");
    expect(VIEWPORT_CONFIGS.tablet.name).toBe("Tablet");
  });

  it("mobile uses 375px width", () => {
    expect(VIEWPORT_CONFIGS.mobile.widthClass).toContain("375px");
    expect(VIEWPORT_CONFIGS.mobile.dimensions).toContain("375");
    expect(VIEWPORT_CONFIGS.mobile.name).toBe("Mobile");
  });
});

describe("Editor Section Tabs Sideways Scroll", () => {
  it("normalizes pixel, line, and page wheel deltas into CSS pixels", () => {
    expect(normalizeWheelDelta(120, 0, 460)).toBe(120);
    expect(normalizeWheelDelta(3, 1, 460)).toBe(48);
    expect(normalizeWheelDelta(1, 2, 460)).toBe(460);
    expect(normalizeWheelDelta(0, 0, 460)).toBe(0);
    expect(normalizeWheelDelta(Number.NaN, 0, 460)).toBe(0);
  });

  it("translates vertical mouse wheel motion into horizontal scroll when tabs overflow", () => {
    expect(
      getHorizontalWheelStep({
        deltaX: 0,
        deltaY: 100,
        deltaMode: 0,
        clientWidth: 460,
        scrollWidth: 820,
      })
    ).toBe(100);

    // Converts line-mode vertical wheel scroll (e.g. Firefox on Linux/Windows)
    expect(
      getHorizontalWheelStep({
        deltaX: 0,
        deltaY: 3,
        deltaMode: 1,
        clientWidth: 460,
        scrollWidth: 820,
      })
    ).toBe(48);

    // Leaves native horizontal trackpad / Shift+wheel scrolling alone
    expect(
      getHorizontalWheelStep({
        deltaX: 80,
        deltaY: 0,
        deltaMode: 0,
        clientWidth: 460,
        scrollWidth: 820,
      })
    ).toBe(0);

    // Does nothing when tabs fit without overflow or during pinch-zoom
    expect(
      getHorizontalWheelStep({
        deltaX: 0,
        deltaY: 100,
        deltaMode: 0,
        clientWidth: 900,
        scrollWidth: 820,
      })
    ).toBe(0);
    expect(
      getHorizontalWheelStep({
        deltaX: 0,
        deltaY: 100,
        deltaMode: 0,
        clientWidth: 460,
        scrollWidth: 820,
        ctrlKey: true,
      })
    ).toBe(0);
  });

  it("computes left and right overflow edges accurately", () => {
    expect(computeHorizontalScrollEdges(0, 460, 460)).toEqual({
      canScrollLeft: false,
      canScrollRight: false,
    });
    expect(computeHorizontalScrollEdges(0, 460, 820)).toEqual({
      canScrollLeft: false,
      canScrollRight: true,
    });
    expect(computeHorizontalScrollEdges(120, 460, 820)).toEqual({
      canScrollLeft: true,
      canScrollRight: true,
    });
    expect(computeHorizontalScrollEdges(360, 460, 820)).toEqual({
      canScrollLeft: true,
      canScrollRight: false,
    });
  });

  it("wires non-passive wheel scrolling, drag-pan, chevrons, and visible thin scrollbar into SectionTabs", () => {
    const tabsSrc = readFileSync(
      join(process.cwd(), "components/editor/section-tabs.tsx"),
      "utf8"
    );
    const panelSrc = readFileSync(
      join(process.cwd(), "components/editor/editor-panel.tsx"),
      "utf8"
    );

    expect(tabsSrc).toContain("scrollbar-thin");
    expect(tabsSrc).not.toContain("scrollbar-none");
    expect(tabsSrc).toContain('addEventListener("wheel", handleWheel, { passive: false })');
    expect(tabsSrc).toContain('aria-label="Scroll sections left"');
    expect(tabsSrc).toContain('aria-label="Scroll sections right"');
    expect(tabsSrc).toContain("onPointerDown={handlePointerDown}");
    expect(panelSrc).toContain("<SectionTabs");
  });
});

describe("Editor LivePreview Desktop 100% Fluid Mode", () => {
  it("renders desktop preview solely in 100% fluid mode without 1200px scaled fit toggle", () => {
    const previewSrc = readFileSync(
      join(process.cwd(), "components/editor/live-preview.tsx"),
      "utf8"
    );

    expect(previewSrc).not.toContain("1200px Fit");
    expect(previewSrc).not.toContain("1200px Desktop");
    expect(previewSrc).not.toContain("desktopMode");
    expect(previewSrc).not.toContain("desktopScale");
    expect(previewSrc).toContain("Desktop (100% Fluid)");
  });
});
