import type { FaqItem } from "@/lib/faq-data";

export interface RoundupBuilderItem {
  rank: number;
  name: string;
  bestFor: string;
  freeTier: string;
  paidStartingPrice: string;
  appStoreReady: string;
  summary: string;
  pros: string[];
  tradeOff: string;
  compareHref?: string;
  compareLabel?: string;
}

export interface BestPageData {
  slug: string;
  path: string;
  eyebrow: string;
  titleTag: string;
  metaDescription: string;
  h1: string;
  lead: string;
  disclosureNote: string;
  quickPickHeading: string;
  quickPickBody: string;
  items: RoundupBuilderItem[];
  faqs: FaqItem[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const BEST_PAGES: Record<string, BestPageData> = {
  "app-landing-page-builders": {
    slug: "app-landing-page-builders",
    path: "/best/app-landing-page-builders",
    eyebrow: "2026 Roundup",
    titleTag: "7 Best App Landing Page Builders in 2026 — Compared",
    metaDescription:
      "Compare the 7 best landing page builders for iOS and Android apps: pricing, free plans, store badges, hosted privacy URLs, plus Universal Links support.",
    h1: "Best mobile app landing page builders in 2026",
    lead: "We compared seven website builders used by indie iOS and Android developers across setup speed, custom domain pricing, App Store legal pages, plus AASA support.",
    disclosureNote:
      "Editorial note: This guide is published by ShipSprint Operations. We rank ShipSprint #1 for fast solo app launches while noting honestly where Framer, Webflow, Carrd, or AppLaunchFlow win for specific needs.",
    quickPickHeading: "Quick answer: which builder fits your app launch?",
    quickPickBody:
      "Use ShipSprint if you want a live iOS and Android app page with store badges, cookieless tap tracking plus hosted /privacy and /support pages in under 3 minutes ($0 free or $3.99/month custom domain). Pick Carrd ($19/year) for ultra-cheap static one-pagers, or Framer Pro (~$30/month) and Webflow ($25/month annual) when you must host custom AASA Universal Links directly on your landing domain.",
    items: [
      {
        rank: 1,
        name: "ShipSprint",
        bestFor: "Indie iOS & Android launches needing speed + legal URLs",
        freeTier: "$0 forever (1 live page on shipsprint.site)",
        paidStartingPrice: "$3.99/mo ($35.99/yr Basic)",
        appStoreReady: "Native store badges, QR codes + /privacy, /terms, /support",
        summary:
          "ShipSprint uses one focused flagship layout modeled around mobile app downloads rather than generic website themes. Connect App Store, Google Play plus TestFlight links, upload screenshots, capture up to 100 waitlist emails free, and track store button taps without third-party cookie banners.",
        pros: [
          "Free forever subdomain tier with store links and email capture",
          "$3.99/month custom domain with automated Let's Encrypt HTTPS",
          "Built-in /privacy, /terms plus /support routes for store review",
        ],
        tradeOff:
          "Uses 1 flagship layout rather than freeform drag-and-drop themes, and does not host AASA Universal Link files on customer domains today.",
        compareHref: "/pricing",
        compareLabel: "See ShipSprint plans",
      },
      {
        rank: 2,
        name: "Carrd",
        bestFor: "Lowest annual cost for simple static one-pagers",
        freeTier: "$0 forever (up to 3 basic carrd.co sites)",
        paidStartingPrice: "$19/yr (Pro Standard)",
        appStoreReady: "Manual image/button blocks; single-page legal links",
        summary:
          "Carrd is a lightweight single-page website builder popular with solo makers on a tight budget. You can ship a clean one-page overview quickly, though you source your own App Store and Google Play badges, phone frames, plus separate privacy links.",
        pros: [
          "Lowest annual custom domain price at $19/year (Pro Standard)",
          "Fast static loading and clean minimalist layouts",
        ],
        tradeOff:
          "No native App Store badge components, no cookieless store-tap dashboard, and hosting separate /privacy and /support paths requires extra sites.",
        compareHref: "/compare/shipsprint-vs-carrd",
        compareLabel: "ShipSprint vs Carrd",
      },
      {
        rank: 3,
        name: "AppLaunchFlow",
        bestFor: "Bundled ASO screenshot projects plus launch page",
        freeTier: "Free on applaun.ch subdomain",
        paidStartingPrice: "€15/mo (€99/yr Unlimited) or €9 Launch Pass",
        appStoreReady: "App Store, Google Play + legal URL generation",
        summary:
          "AppLaunchFlow pairs App Store optimization launch workflows with dedicated mobile app landing pages. It works well for teams already managing screenshot projects inside its dashboard.",
        pros: [
          "Built specifically for mobile app launch assets",
          "Generates Privacy Policy, Terms plus Support URLs",
        ],
        tradeOff:
          "Custom domains on Unlimited cost €15/month (€99/year) compared to $3.99/month ($35.99/year) on ShipSprint Basic, and lacks multi-post site blogs.",
        compareHref: "/compare/shipsprint-vs-applaunchflow",
        compareLabel: "ShipSprint vs AppLaunchFlow",
      },
      {
        rank: 4,
        name: "Framer",
        bestFor: "Custom visual motion and hosted AASA on Pro",
        freeTier: "Free on framer.website with Framer banner",
        paidStartingPrice: "Higher monthly site plans (~$30/mo Pro)",
        appStoreReady: "Manual components; AASA supported on Pro (~$30/mo)",
        summary:
          "Framer acts like a visual design canvas with rich animations, responsive breakpoints plus custom Well-Known AASA support on higher tiers.",
        pros: [
          "Complete pixel-level visual design freedom",
          "Supports apple-app-site-association hosting on Framer Pro",
        ],
        tradeOff:
          "High monthly price (~$30/month for Pro features) and longer responsive design setup time for solo developers.",
        compareHref: "/compare/shipsprint-vs-framer",
        compareLabel: "ShipSprint vs Framer",
      },
      {
        rank: 5,
        name: "Webflow",
        bestFor: "Custom CSS/CMS sites and Universal Links hosting",
        freeTier: "Starter $0 on webflow.io (max 2 static pages)",
        paidStartingPrice: "$15/mo annual (Basic) · $25/mo annual (Premium CMS)",
        appStoreReady: "Manual CMS setup; AASA files hosted on paid plans",
        summary:
          "Webflow gives designers granular HTML and CSS layout control plus CMS collections and hosted .well-known files on paid site plans.",
        pros: [
          "Full layout control, strong CMS (Premium) plus AASA support",
          "Clean semantic HTML export and enterprise hosting",
        ],
        tradeOff:
          "Steeper learning curve and $15–$25/month annual site plans ($25–$39 monthly) just to run a custom domain with a blog.",
        compareHref: "/compare/shipsprint-vs-webflow",
        compareLabel: "ShipSprint vs Webflow",
      },
      {
        rank: 6,
        name: "Unicorn Platform",
        bestFor: "Multi-page general SaaS marketing templates",
        freeTier: "Lurker $0 (drafting only — 0 live published websites)",
        paidStartingPrice: "$14/mo monthly or $9/mo annual (Maker)",
        appStoreReady: "Manual SaaS blocks adapted for mobile",
        summary:
          "Unicorn Platform offers fast AI-assisted SaaS website templates and blogging, though publishing a live site requires upgrading from the free Lurker tier.",
        pros: [
          "Unlimited monthly traffic and conversions on paid tiers",
          "Good library of general B2B SaaS blocks",
        ],
        tradeOff:
          "0 live websites on the free plan, and removing the Unicorn badge requires the Startup plan ($29/mo annual or $49/mo monthly).",
        compareHref: "/compare/shipsprint-vs-unicorn-platform",
        compareLabel: "ShipSprint vs Unicorn Platform",
      },
      {
        rank: 7,
        name: "Swipe Pages",
        bestFor: "Paid-ad marketing agencies needing AMP + A/B tests",
        freeTier: "None (14-day free trial only)",
        paidStartingPrice: "Around $29/mo annual (Startup, ~20k visitors)",
        appStoreReady: "Manual ad-campaign templates",
        summary:
          "Swipe Pages builds AMP-accelerated mobile landing pages aimed at paid-acquisition teams running Google and Meta ad campaigns.",
        pros: [
          "Native AMP mobile loading and A/B split testing (Marketer tier+)",
          "Client sub-account workflows for agencies",
        ],
        tradeOff:
          "No $0 free forever plan, visitor traffic caps (~20k/month on Startup), and $29–$99+/month cost structure.",
        compareHref: "/compare/shipsprint-vs-swipe-pages",
        compareLabel: "ShipSprint vs Swipe Pages",
      },
    ],
    faqs: [
      {
        id: "best-overall-indie",
        q: "What is the best landing page builder for an indie mobile app?",
        a: "For solo iOS and Android makers who want to ship fast without coding, ShipSprint starts free forever on shipsprint.site and adds custom domains, store tap tracking plus hosted /privacy and /support routes for $3.99/month.",
      },
      {
        id: "best-aasa-hosting",
        q: "Which app landing page builder supports AASA Universal Links?",
        a: "Framer Pro (~$30/month) and Webflow paid Site plans ($15–$25/month annual) support hosting apple-app-site-association files directly. ShipSprint does not host AASA files on customer landing domains yet.",
      },
      {
        id: "best-budget-custom-domain",
        q: "Which builder has the cheapest custom domain for a mobile app?",
        a: "Carrd Pro Standard costs $19/year for blank single-page HTML sites where you wire store assets yourself. ShipSprint Basic costs $3.99/month ($35.99/year) for 3 app sites with native store badges, tap analytics plus legal routes included.",
      },
    ],
    relatedLinks: [
      { label: "Best Free App Page Builders", href: "/best/free-app-landing-page-builders" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "How to Create an App Landing Page", href: "/blog/how-to-create-app-landing-page" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "free-app-landing-page-builders": {
    slug: "free-app-landing-page-builders",
    path: "/best/free-app-landing-page-builders",
    eyebrow: "Free Tier Guide",
    titleTag: "Best Free App Landing Page Builders ($0 Forever) — 2026",
    metaDescription:
      "Compare builders that let you publish a live iOS or Android app landing page at $0 forever: subdomain limits, store links, legal pages, plus email capture.",
    h1: "Best free app landing page builders that actually stay $0",
    lead: "Many tools advertise a free tier that expires after 14 days or blocks publishing completely. Here is how five real $0 forever options compare for launching your mobile app.",
    disclosureNote:
      "Published by ShipSprint Operations. Every free-tier limit below reflects publicly documented plan caps, including ShipSprint's own 100-subscriber Free tier cap.",
    quickPickHeading: "Quick answer: best $0 forever mobile app builders",
    quickPickBody:
      "ShipSprint Free ($0 forever on yourapp.shipsprint.site) is the only free-forever plan built specifically around iOS and Android apps with native store badges, phone previews, 100 waitlist signups plus App Review links. Carrd Free ($0 on carrd.co), Framer Free ($0 on framer.website), AppLaunchFlow Free (applaun.ch), and Webflow Starter (2 pages on webflow.io) also stay free on subdomains.",
    items: [
      {
        rank: 1,
        name: "ShipSprint Free",
        bestFor: "Complete $0 indie iOS & Android app launch on a subdomain",
        freeTier: "$0 forever · 1 live landing page on yourapp.shipsprint.site",
        paidStartingPrice: "$3.99/mo Basic to add custom domain + SSL",
        appStoreReady: "Official App Store, Google Play + TestFlight + waitlist (100 cap)",
        summary:
          "Publish a real mobile app landing page immediately with zero credit card, dual-store buttons alongside phone screenshots and up to 100 email waitlist signups.",
        pros: [
          "Built around App Store and Google Play conversion from minute one",
          "Includes up to 100 waitlist email signups on the $0 tier",
          "Standalone free App Privacy Policy Generator works even without signup",
        ],
        tradeOff:
          "Shows a small ShipSprint footer badge on Free and uses yourapp.shipsprint.site until you upgrade to Basic ($3.99/month) for a custom domain.",
        compareHref: "/signup",
        compareLabel: "Start free on ShipSprint",
      },
      {
        rank: 2,
        name: "Carrd Free",
        bestFor: "Up to 3 minimalist single-page hobby links",
        freeTier: "$0 forever · 3 sites on carrd.co subdomain",
        paidStartingPrice: "$19/yr Pro Standard for custom domains",
        appStoreReady: "Basic link/image blocks (custom domains & forms require Pro)",
        summary:
          "Great for quick link pages at $0, though app developers will miss native device framing, waitlist forms (Pro Standard+), and separate privacy paths.",
        pros: [
          "Allows up to 3 free sites under carrd.co",
          "Very fast static page loads",
        ],
        tradeOff:
          "Email signup forms, custom domains plus Google Analytics all require upgrading to Pro.",
        compareHref: "/alternatives/carrd-alternative-for-apps",
        compareLabel: "Carrd Alternative for Apps",
      },
      {
        rank: 3,
        name: "Framer Free",
        bestFor: "Interactive portfolio prototypes before custom domains",
        freeTier: "$0 on framer.website with Made in Framer badge",
        paidStartingPrice: "Paid site plans for custom domains (~$30/mo Pro)",
        appStoreReady: "Design canvas requiring manual mobile app components",
        summary:
          "Lets designers publish animated concepts at $0 on framer.website while saving custom domains and AASA hosting for paid tiers.",
        pros: [
          "Full visual canvas and interactive animations on free tier",
          "Great for Figma designers prototyping custom marketing sites",
        ],
        tradeOff:
          "Steeper setup time and high jump in monthly cost once you attach a custom domain.",
        compareHref: "/alternatives/framer-alternative-for-apps",
        compareLabel: "Framer Alternative for Apps",
      },
      {
        rank: 4,
        name: "AppLaunchFlow Free",
        bestFor: "Hosting a simple store launch card on applaun.ch",
        freeTier: "$0 hosted page on applaun.ch subdomain",
        paidStartingPrice: "€15/mo (€99/yr Unlimited) for custom domains",
        appStoreReady: "App Store, Google Play + basic legal links",
        summary:
          "Provides a free mobile-app-focused launch page hosted on an applaun.ch subdomain before requiring Unlimited (€15/month) or Launch Pass (€9).",
        pros: [
          "Tailored to mobile app launch workflows",
          "Includes Privacy and Terms link support",
        ],
        tradeOff:
          "Upgrading to a custom domain costs €15/month (€99/year) vs $3.99/month ($35.99/year) on ShipSprint Basic.",
        compareHref: "/alternatives/applaunchflow-alternative",
        compareLabel: "AppLaunchFlow Alternative",
      },
      {
        rank: 5,
        name: "Webflow Starter",
        bestFor: "Testing custom CSS layouts on a 2-page prototype",
        freeTier: "$0 on webflow.io (max 2 static pages, 50 form submits)",
        paidStartingPrice: "$15/mo annual (Basic) · $25/mo annual (Premium)",
        appStoreReady: "Visual HTML/CSS box editor; manual store setup",
        summary:
          "Good sandbox to build 2 static pages for free on webflow.io if you already enjoy working in Webflow's visual CSS designer.",
        pros: [
          "Full visual CSS styling even on the $0 Starter tier",
          "Upgrades cleanly to paid CMS + AASA hosting later",
        ],
        tradeOff:
          "2-page cap on Starter leaves almost zero room for separate /privacy, /terms plus /support routes.",
        compareHref: "/compare/shipsprint-vs-webflow",
        compareLabel: "ShipSprint vs Webflow",
      },
    ],
    faqs: [
      {
        id: "free-builders-caught",
        q: "Which builders advertise free plans that do NOT let you publish live?",
        a: "Unicorn Platform's free Lurker tier allows 0 live published websites (drafting only), and Swipe Pages offers only a 14-day trial before requiring paid plans around $29/month.",
      },
      {
        id: "free-custom-domain",
        q: "Does any free app landing page builder include a free custom domain?",
        a: "Almost every hosted website builder reserves custom domains and automated TLS for paid plans — typically $19/year on Carrd, $3.99/month ($35.99/year) on ShipSprint Basic, or $15–$30/month on Webflow and Framer.",
      },
      {
        id: "free-waitlist",
        q: "Can I collect pre-launch emails on ShipSprint's $0 Free plan?",
        a: "Yes. ShipSprint includes built-in email waitlist capture on the $0 Free plan for up to 100 subscribers, so you can collect early testers before paying anything.",
      },
    ],
    relatedLinks: [
      { label: "7 Best App Landing Page Builders", href: "/best/app-landing-page-builders" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "For Indie Developers", href: "/for/indie-makers" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
};
