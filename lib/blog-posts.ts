export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogPost {
  slug: string;
  path: string;
  category: string;
  titleTag: string;
  metaDescription: string;
  h1: string;
  publishedAt: string;
  updatedAt: string;
  readTimeMinutes: number;
  quickAnswer: string;
  sections: BlogSection[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-create-app-landing-page",
    path: "/blog/how-to-create-app-landing-page",
    category: "Launch Guide",
    titleTag: "How to Create an App Landing Page (2026 Guide)",
    metaDescription:
      "Step-by-step guide to build an iOS and Android app landing page: hero copy, phone screenshots, App Store and Play badges, plus hosted privacy URLs.",
    h1: "How to create a mobile app landing page that converts",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    readTimeMinutes: 5,
    quickAnswer:
      "To create an effective app landing page, put four items above the fold: a plain headline stating what your app solves, a concise subheadline, official App Store and Google Play download buttons, and real app screenshots inside a mobile frame. Finish with core workflow blocks, a waitlist form if pre-launch, plus hosted Privacy Policy and Support URLs.",
    sections: [
      {
        heading: "1. Start with a clear above-the-fold promise",
        paragraphs: [
          "Visitors coming from Product Hunt, X, or Google decide within seconds whether your app solves their problem. Replace clever slogans with a plain verb phrase describing the core outcome your app delivers.",
          "Pair the headline with one short sentence stating who uses the app and which mobile platforms it runs on. If your app ships on both iPhone and Android, state both early so Android users do not bounce assuming it is iOS-only.",
        ],
      },
      {
        heading: "2. Put store badges and real screenshots front and center",
        paragraphs: [
          "Place official Apple App Store and Google Play Store buttons high in the hero so mobile visitors tap straight into the store listing. On desktop browsers, a QR code next to your download links lets people scan with their phone camera right away.",
          "Skip abstract 3D blobs and show real App Store screenshots inside an iPhone or Android frame. Seeing your actual UI builds instant product credibility.",
        ],
        bullets: [
          "Show TestFlight or email waitlist capture while your build is still in beta",
          "Swap in live App Store and Google Play URLs on launch day without changing your shared link",
          "Keep screenshots under 200 KB compressed so mobile networks paint fast",
        ],
      },
      {
        heading: "3. Wire store-review legal URLs on the same domain",
        paragraphs: [
          "Before submitting a build, both Apple App Store Connect and Google Play Console ask for a publicly reachable Privacy Policy URL and Support URL. Putting them on /privacy, /terms plus /support under your app's own domain keeps trust high and avoids broken third-party Google Docs links.",
        ],
      },
      {
        heading: "4. Skip weeks of custom HTML and CSS",
        paragraphs: [
          "Instead of wiring responsive breakpoints from scratch or fighting multi-purpose website canvases, ShipSprint gives every indie app one focused landing page layout. You enter your app name, connect store links, upload screenshots, and publish free on a shipsprint.site subdomain or connect a custom domain on Basic ($3.99/month).",
        ],
      },
    ],
    relatedLinks: [
      { label: "Try Free Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "Android App Landing Page Builder", href: "/android-app-landing-page" },
      { label: "See Flagship Layout", href: "/examples" },
    ],
  },
  {
    slug: "does-my-app-need-a-website",
    path: "/blog/does-my-app-need-a-website",
    category: "App Store & SEO",
    titleTag: "Does My Mobile App Need a Website? Store Rules",
    metaDescription:
      "Apple App Store Connect and Google Play Console require privacy and support URLs. Learn what mobile app links are mandatory and when a site pays off.",
    h1: "Does my mobile app need its own website?",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    readTimeMinutes: 4,
    quickAnswer:
      "Yes. Both Apple App Store Connect and Google Play Console require public Support and Privacy Policy URLs before publishing an app. Beyond store compliance, a dedicated app landing page gives you one clean link to share on social media, capture pre-launch waitlist emails, and rank on Google when users search your app name.",
    sections: [
      {
        heading: "What Apple and Google actually require",
        paragraphs: [
          "App Store Connect includes mandatory fields for a Support URL and Privacy Policy URL on every submission, alongside an optional Marketing URL shown on your public App Store listing. Under App Review Guideline 5.1.1(v), apps supporting account creation must also explain how users delete their account and data.",
          "Google Play Console requires a valid Privacy Policy URL in Store Listing settings and Data Safety declarations, plus a working developer contact email.",
        ],
        bullets: [
          "Privacy Policy URL: mandatory on both Apple App Store Connect and Google Play Console",
          "Support URL / developer contact: mandatory so users and reviewers can reach you",
          "Marketing URL: optional in App Store Connect, visible right on your public listing",
        ],
      },
      {
        heading: "Why a real page beats linking straight to the App Store",
        paragraphs: [
          "Sharing a raw apps.apple.com link on social posts or Reddit sends Android users to a dead end, and sharing a play.google.com link leaves iOS users stuck. A single product page displays both store badges side by side, works cleanly on desktop browsers, and captures early-access emails before v1.0 ships.",
          "Search engines and AI assistants also rely on structured HTML, schema markup, and descriptive prose rather than thin app store snippets alone.",
        ],
      },
      {
        heading: "How fast you can put one live",
        paragraphs: [
          "You do not need a multi-page company site to satisfy store reviewers and search crawlers. ShipSprint lets you start free at $0 forever on a shipsprint.site subdomain with built-in /privacy, /terms plus /support routes already wired.",
        ],
      },
    ],
    relatedLinks: [
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "App Launch Landing Page", href: "/use-cases/app-launch" },
      { label: "For Indie Developers", href: "/for/indie-makers" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  {
    slug: "universal-links-app-landing-page",
    path: "/blog/universal-links-app-landing-page",
    category: "Mobile Deep Linking",
    titleTag: "Universal Links & App Links for App Landing Pages",
    metaDescription:
      "Learn how iOS Universal Links (AASA) and Android App Links connect your app domain to native screens, plus current hosting options for indie devs.",
    h1: "Universal Links and Android App Links on your app domain",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    readTimeMinutes: 5,
    quickAnswer:
      "iOS Universal Links and Android App Links verify domain ownership using two JSON files served over HTTPS: /.well-known/apple-app-site-association (AASA) on Apple devices and /.well-known/assetlinks.json on Android. Hosting them on your marketing domain lets shared web URLs open directly inside your installed mobile app while falling back to your landing page otherwise.",
    sections: [
      {
        heading: "How AASA and assetlinks.json work",
        paragraphs: [
          "When someone taps a link to your domain on iOS, the operating system checks https://yourdomain.com/.well-known/apple-app-site-association (served with application/json over valid HTTPS without redirects). If your App ID and URL path match, iOS opens your native app directly instead of Safari.",
          "Android performs the same verification via /.well-known/assetlinks.json matched against your APK signing certificate SHA-256 fingerprint.",
        ],
        bullets: [
          "Must be served over HTTPS with a valid TLS certificate and HTTP 200 status",
          "AASA must return application/json without requiring redirects on the JSON path",
          "Web fallback: users without the app installed land cleanly on your app landing page",
        ],
      },
      {
        heading: "Current ShipSprint support and honest trade-offs",
        paragraphs: [
          "Right now, ShipSprint focuses on fast marketing landing pages, store badges, QR codes, cookieless tap tracking, and hosted /privacy, /terms plus /support URLs with automated Let's Encrypt HTTPS. ShipSprint does not currently host custom AASA or assetlinks.json files on customer landing domains.",
          "If Universal Links hosted directly at your root marketing domain are a strict launch-day requirement today, Framer Pro (~$30/month) supports custom AASA uploads, or many indie teams host deep-link verification files on a dedicated subdomain like link.yourapp.com while keeping their fast marketing site on ShipSprint.",
        ],
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs Framer", href: "/compare/shipsprint-vs-framer" },
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "Android App Landing Page Builder", href: "/android-app-landing-page" },
      { label: "Read Full FAQ", href: "/faq" },
    ],
  },
  {
    slug: "app-landing-page-examples",
    path: "/blog/app-landing-page-examples",
    category: "Design & Conversion",
    titleTag: "App Landing Page Structure: 4 Real Layout Blocks",
    metaDescription:
      "See how focused iOS and Android landing pages structure the hero stage, store download badges, feature proof rows, and hosted App Review legal routes.",
    h1: "Anatomy of a high-converting app landing page",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    readTimeMinutes: 4,
    quickAnswer:
      "High-converting mobile app landing pages skip decorative bloat and stick to four repeatable sections: a crisp hero with app icon and store badges, visual phone screenshot proof, alternating feature explanations matched to real user workflows, plus hosted privacy and support pages. ShipSprint puts these four sections into one flagship layout.",
    sections: [
      {
        heading: "Why one focused layout beats template galleries",
        paragraphs: [
          "Most website builders show dozens of generic SaaS or agency templates where store buttons are buried or phone frames clip on mobile screens. Indie developers lose an entire weekend tweaking responsive grids before writing a single line of store-launch copy.",
          "ShipSprint uses one flagship landing page layout modeled around mobile app conversion. Rather than picking between disconnected themes, you customize your app icon and brand colors alongside your headline, screenshots, feature blocks plus download buttons inside one tested frame.",
        ],
      },
      {
        heading: "The 4 core blocks on every effective app site",
        paragraphs: [
          "Across habit trackers, fitness tools plus photo utilities, the same clean hierarchy drives downloads on both desktop and small 375px phone screens:",
        ],
        bullets: [
          "Block 1 (Hero stage): App icon, value headline, primary App Store / Google Play / TestFlight CTAs, plus live iPhone mockup",
          "Block 2 (Feature breakdown): Short, specific explanations paired with product screenshots rather than vague marketing buzzwords",
          "Block 3 (Pre-launch or release capture): Email waitlist form for beta testers when store approval is pending",
          "Block 4 (Store compliance footer): Clean links to /privacy, /terms plus /support on your own domain",
        ],
      },
    ],
    relatedLinks: [
      { label: "Inspect the Flagship Layout", href: "/examples" },
      { label: "App Store Landing Page Builder", href: "/app-store-landing-page" },
      { label: "See Checklist Guide", href: "/blog/what-an-app-landing-page-should-include" },
      { label: "Get Started Free", href: "/signup" },
    ],
  },
  {
    slug: "framer-vs-carrd-app-landing-page",
    path: "/blog/framer-vs-carrd-app-landing-page",
    category: "Comparisons",
    titleTag: "Framer vs Carrd vs ShipSprint for App Landing Pages",
    metaDescription:
      "Compare Framer and Carrd against ShipSprint for mobile app launches: cost ($0–$30/mo), phone previews, AASA hosting, plus privacy policy pages.",
    h1: "Framer vs Carrd vs ShipSprint for mobile app landing pages",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    readTimeMinutes: 5,
    quickAnswer:
      "Choose Carrd ($19/year Pro Standard) if you want the cheapest blank one-pager and do not mind wiring store badges and legal routes manually. Choose Framer (Pro ~$30/month) if you need custom animations or AASA Universal Links hosting. Choose ShipSprint ($0 free subdomain or $3.99/month custom domain) when you want an app-specific layout with store tap tracking and hosted legal subpages ready in under 3 minutes.",
    sections: [
      {
        heading: "Where Carrd shines and where it slows app launches down",
        paragraphs: [
          "Carrd is inexpensive ($19/year for custom domains on Pro Standard) and lightweight for general profiles. Because it is a generic single-page document builder, however, you assemble phone mockups, App Store and Google Play badges, separate /privacy and /support paths, and analytics IDs yourself.",
        ],
      },
      {
        heading: "Where Framer excels vs. overkill for solo launches",
        paragraphs: [
          "Framer offers full visual canvas freedom alongside complex scroll animations and native AASA file hosting on Framer Pro (~$30/month). For small solo apps, though, maintaining responsive breakpoints and paying ~$30/month for one marketing site can slow releases down and cut into indie margins.",
        ],
      },
      {
        heading: "Where ShipSprint fits best",
        paragraphs: [
          "ShipSprint sits directly in the middle for iOS and Android builders: one structured mobile-app layout you customize live in your browser, $0 free forever on a shipsprint.site subdomain, $3.99/month ($35.99/year) for custom domains with automatic TLS, cookieless store-button tap tracking, plus built-in /privacy, /terms and /support pages.",
        ],
      },
    ],
    relatedLinks: [
      { label: "Full ShipSprint vs Carrd Table", href: "/compare/shipsprint-vs-carrd" },
      { label: "Full ShipSprint vs Framer Table", href: "/compare/shipsprint-vs-framer" },
      { label: "Full ShipSprint vs AppLaunchFlow", href: "/compare/shipsprint-vs-applaunchflow" },
      { label: "See Pricing ($0 to Start)", href: "/pricing" },
    ],
  },
  {
    slug: "what-an-app-landing-page-should-include",
    path: "/blog/what-an-app-landing-page-should-include",
    category: "Checklists",
    titleTag: "What an App Landing Page Should Include (Checklist)",
    metaDescription:
      "The 7 practical elements every iOS and Android app landing page needs above and below the fold to convert visitors and pass App Store or Play review.",
    h1: "What an app landing page should include before launch",
    publishedAt: "2026-12-06",
    updatedAt: "2026-12-06",
    readTimeMinutes: 4,
    quickAnswer:
      "Every mobile app landing page should include seven practical elements: an outcome-driven headline, real app icon and phone screenshots, direct App Store and Google Play download buttons, three to four clear workflow highlights, a pre-launch email waitlist option, a public Privacy Policy URL, plus a reachable Support page.",
    sections: [
      {
        heading: "Above the fold (first screen on phone and desktop)",
        paragraphs: [
          "Most paid and social traffic hits your app landing page on a smartphone. Keep the first screen uncluttered so visitors understand what your app does and can tap Download without scrolling past giant hero illustrations.",
        ],
        bullets: [
          "1. Clear promise H1 stating what the app actually does",
          "2. App icon and real mobile screenshots inside a clean phone preview",
          "3. Direct Apple App Store, Google Play Store, or TestFlight CTA buttons",
        ],
      },
      {
        heading: "Below the fold (conversion and App Review essentials)",
        paragraphs: [
          "Once a visitor scrolls past the hero, answer practical questions and satisfy Apple and Google store submission rules cleanly:",
        ],
        bullets: [
          "4. Concrete workflow sections showing real screens instead of generic buzzwords",
          "5. Early-access waitlist email capture if your release is still in beta review",
          "6. Public Privacy Policy at /privacy covering telemetry and account deletion (Guideline 5.1.1(v))",
          "7. Working Support page at /support with a direct contact email plus Terms at /terms",
        ],
      },
      {
        heading: "Ready to check off all seven in minutes?",
        paragraphs: [
          "You can generate a free standalone policy right now with ShipSprint's App Privacy Policy Generator, or launch your entire landing page with all seven pieces wired on our flagship layout starting at $0.",
        ],
      },
    ],
    relatedLinks: [
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "App Launch Use Case", href: "/use-cases/app-launch" },
      { label: "For Indie Makers", href: "/for/indie-makers" },
      { label: "See Flagship Layout", href: "/examples" },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
