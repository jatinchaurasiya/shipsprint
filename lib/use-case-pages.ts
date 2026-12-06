import type { FaqItem } from "@/lib/faq-data";

export interface UseCaseHighlight {
  title: string;
  body: string;
}

export interface UseCasePageData {
  slug: string;
  path: string;
  eyebrow: string;
  titleTag: string;
  metaDescription: string;
  h1: string;
  lead: string;
  answerHeading: string;
  answerBody: string;
  highlights: UseCaseHighlight[];
  checklistTitle: string;
  checklistItems: string[];
  faqs: FaqItem[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const USE_CASE_PAGES: Record<string, UseCasePageData> = {
  "ios-app-landing-page": {
    slug: "ios-app-landing-page",
    path: "/ios-app-landing-page",
    eyebrow: "iOS App Landing Page Builder",
    titleTag: "iOS App Landing Page Builder for Indie Devs — ShipSprint",
    metaDescription:
      "Build a landing page for your iOS app in minutes. Add App Store badges, TestFlight links, iPhone previews, and hosted privacy URLs without code.",
    h1: "Build a landing page for your iOS app. Without frontend code.",
    lead: "ShipSprint turns your App Store link or TestFlight invite plus iPhone screenshots into a fast mobile product page on your own domain or a free shipsprint.site subdomain.",
    answerHeading: "What your iOS app page needs before App Store review",
    answerBody:
      "App Store Connect asks for a Marketing URL alongside Support and Privacy Policy URLs before your build goes live. ShipSprint gives you one flagship layout built around iPhone downloads, with dedicated /privacy, /terms, plus /support routes hosted on the same domain.",
    highlights: [
      {
        title: "Official App Store and TestFlight buttons",
        body: "Connect your live App Store URL or TestFlight beta link in the editor. Visitors on desktop can scan the generated QR code directly from their iPhone camera.",
      },
      {
        title: "Real iPhone preview framing",
        body: "Upload App Store screenshots and your app icon once. ShipSprint places them inside a clean mobile stage so visitors see your iOS interface immediately.",
      },
      {
        title: "Hosted Apple privacy and support URLs",
        body: "Generate App Store Connect compliant legal pages (Privacy Policy, Terms of Service, plus Support) mapped to /privacy, /terms, and /support on your domain.",
      },
    ],
    checklistTitle: "iOS launch checklist covered by ShipSprint",
    checklistItems: [
      "App Store download button and TestFlight beta link support",
      "Public Privacy Policy URL covering account deletion (Guideline 5.1.1(v))",
      "Support URL with contact email at /support",
      "Mobile-first page speed with zero cookie banners required on your app page",
    ],
    faqs: [
      {
        id: "ios-page-needed",
        q: "Do I need a landing page for my iOS app if I already have an App Store listing?",
        a: "Yes. App Store Connect requires a Support URL and Privacy Policy URL, and recommends a Marketing URL. A fast landing page also gives you one link to share on X or Product Hunt where people look up your app before opening the App Store.",
      },
      {
        id: "ios-and-android-together",
        q: "Can I add Google Play later if I launch on iOS first?",
        a: "Yes. Start with your iOS App Store or TestFlight link today. Whenever your Android build ships, paste your Google Play URL in the dashboard and the badge appears alongside your App Store button.",
      },
      {
        id: "ios-privacy-url",
        q: "Does ShipSprint include the privacy policy URL required by Apple?",
        a: "Yes. Every ShipSprint site includes hosted Privacy Policy and Terms of Service plus a Support page, and you can also generate a free standalone policy with our App Privacy Policy Generator.",
      },
    ],
    relatedLinks: [
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "Android App Landing Page Builder", href: "/android-app-landing-page" },
      { label: "ShipSprint vs Carrd for Apps", href: "/compare/shipsprint-vs-carrd" },
      { label: "See Pricing ($0 to start)", href: "/pricing" },
    ],
  },
  "android-app-landing-page": {
    slug: "android-app-landing-page",
    path: "/android-app-landing-page",
    eyebrow: "Android App Landing Page Builder",
    titleTag: "Android App Landing Page Builder for Devs — ShipSprint",
    metaDescription:
      "Launch an Android app landing page with Google Play badges, screenshots, Data Safety privacy links, and custom domains without writing HTML or CSS.",
    h1: "Launch your Android app page with Google Play built in.",
    lead: "Most app page tools treat Android as a footnote. ShipSprint gives your Google Play listing first-class placement with Play badges alongside screenshots and hosted policy pages.",
    answerHeading: "Built for Google Play Console submissions and indie launches",
    answerBody:
      "Google Play Console requires a working privacy policy URL and developer contact page before publishing or updating an app. ShipSprint pairs your Google Play Store button and phone screenshots with hosted /privacy, /terms, plus /support pages on your custom domain or subdomain.",
    highlights: [
      {
        title: "First-class Google Play badges and QR codes",
        body: "Link directly to your Google Play Store listing or pair Android alongside iOS. Desktop visitors get an instant QR code to install on their Android phone.",
      },
      {
        title: "Play Console privacy and support URLs",
        body: "Generate a privacy policy covering Android telemetry, account deletion rules, plus support contact links without spinning up a separate website.",
      },
      {
        title: "Cookieless Play tap tracking",
        body: "Measure which visitors tap your Google Play button first-party without adding third-party tracking cookies or consent popups to your app site.",
      },
    ],
    checklistTitle: "Android launch items handled in one workspace",
    checklistItems: [
      "Direct Google Play Store download CTA above the fold",
      "Hosted Privacy Policy at /privacy for Google Play Data Safety declarations",
      "Email waitlist capture for closed or open testing signups",
      "Automatic Let's Encrypt HTTPS on your subdomain or custom domain",
    ],
    faqs: [
      {
        id: "android-separate-page",
        q: "Should I build a separate landing page for Android and iOS?",
        a: "No. Keeping both stores on one URL splits zero backlinks and makes sharing simple. Set availability to Android-only at launch if needed, or display both Google Play and App Store badges side by side.",
      },
      {
        id: "android-play-privacy",
        q: "Does Google Play require a privacy policy URL even if my app collects minimal data?",
        a: "Yes. Google Play Console requires every developer to provide a valid privacy policy URL in Store Listing and Data Safety settings. ShipSprint hosts /privacy on your app domain automatically.",
      },
      {
        id: "android-cost",
        q: "Can I launch an Android app landing page for free?",
        a: "Yes. ShipSprint's Free plan costs $0 forever for 1 published landing page on a shipsprint.site subdomain, including Google Play store links and up to 100 email waitlist subscribers.",
      },
    ],
    relatedLinks: [
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "App Launch Checklist Page", href: "/use-cases/app-launch" },
      { label: "Compare Free & Paid Plans", href: "/pricing" },
    ],
  },
  "app-store-landing-page": {
    slug: "app-store-landing-page",
    path: "/app-store-landing-page",
    eyebrow: "App Store Landing Page Builder",
    titleTag: "App Store Landing Page Builder in Minutes — ShipSprint",
    metaDescription:
      "Turn your App Store and Google Play links into a clean mobile landing page. Add screenshots, waitlist capture, and custom domains without coding.",
    h1: "Turn your store links into a fast app landing page.",
    lead: "Paste your App Store and Google Play URLs, upload your icon alongside screenshots, and publish one focused product page ready for search and store review.",
    answerHeading: "One flagship layout tuned for mobile app downloads",
    answerBody:
      "Instead of forcing you to design grids from scratch, ShipSprint uses one flagship landing page layout built for mobile app launches. You customize your app icon, hero headline, accent color, feature blocks, plus screenshots and store links in a live browser preview.",
    highlights: [
      {
        title: "Zero-drift live editor",
        body: "Edit hero text alongside store links and sections on the left while viewing the mobile and desktop layout side by side. What you preview matches the published page.",
      },
      {
        title: "Dual-store badges plus email waitlist",
        body: "Show App Store, Google Play, or TestFlight buttons for live apps, or switch on early-access email capture while your build is still in review.",
      },
      {
        title: "Custom domains with automatic TLS",
        body: "Start free on yourapp.shipsprint.site, then point your own domain when ready. Caddy edge routing issues and renews HTTPS certificates automatically.",
      },
    ],
    checklistTitle: "Everything included in the flagship layout",
    checklistItems: [
      "Hero section with app icon paired with your value headline and primary store buttons",
      "Screenshots and feature breakdown tailored to mobile utilities and consumer apps",
      "Hosted /privacy, /terms, plus /support subpages on the same domain",
      "Optional built-in blog routes on Basic (10 posts) and Pro (unlimited)",
    ],
    faqs: [
      {
        id: "store-links-workflow",
        q: "How fast can I go from store links to a live page?",
        a: "Most indie developers finish setting up their app name, store links, screenshots, plus brand colors in under 3 minutes. Your subdomain goes live immediately after you click Publish.",
      },
      {
        id: "store-custom-domain",
        q: "Can I use my own domain instead of shipsprint.site?",
        a: "Yes. Basic ($3.99/month) and Pro ($9.99/month) plans let you attach custom domains with automated SSL certificates and zero server configuration.",
      },
      {
        id: "store-one-layout",
        q: "Why does ShipSprint use one flagship layout instead of dozens of templates?",
        a: "Generic template galleries add decision fatigue without improving conversion. One tested mobile-app layout keeps every page fast and readable on small phone screens.",
      },
    ],
    relatedLinks: [
      { label: "See the Flagship Layout", href: "/examples" },
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "Android App Landing Page Builder", href: "/android-app-landing-page" },
      { label: "Compare ShipSprint vs Framer", href: "/compare/shipsprint-vs-framer" },
    ],
  },
  "app-launch": {
    slug: "app-launch",
    path: "/use-cases/app-launch",
    eyebrow: "App Launch Use Case",
    titleTag: "Landing Page for App Launch — Waitlist & v1.0 | ShipSprint",
    metaDescription:
      "Ship a launch-day landing page for your mobile app. Capture pre-launch emails, swap in App Store and Google Play buttons, and host legal pages.",
    h1: "A single landing page from waitlist to launch day.",
    lead: "Capture early testers with an email waitlist before submission, then flip on your App Store and Google Play buttons the minute Apple and Google approve your build.",
    answerHeading: "Built for every stage of a solo app release",
    answerBody:
      "Launching an indie app usually means juggling TestFlight links, early-access signups, store compliance pages, and release announcements. ShipSprint keeps all of those pieces on one URL so your Product Hunt or X links never break between beta and v1.0.",
    highlights: [
      {
        title: "Pre-launch email capture included on Free",
        body: "Collect up to 100 early-access emails on the $0 Free tier, or unlimited subscribers on Basic and Pro, with CSV export from your dashboard.",
      },
      {
        title: "Instant switch from TestFlight to App Store",
        body: "Update your store URLs anytime without redeploying code or changing DNS. Visitors immediately see your live App Store and Google Play links.",
      },
      {
        title: "Release notes and launch posts",
        body: "Publish changelog articles or launch announcements on /blog directly from the dashboard on Basic and Pro plans.",
      },
    ],
    checklistTitle: "Launch-day readiness checklist",
    checklistItems: [
      "Pre-launch waitlist active while TestFlight or closed testing runs",
      "Privacy Policy, Terms, plus Support URLs ready before App Review",
      "Custom domain connected with HTTPS verified ahead of Product Hunt day",
      "Cookieless store tap tracking enabled to measure release traffic",
    ],
    faqs: [
      {
        id: "launch-waitlist",
        q: "Can I use ShipSprint before my app is approved in the App Store?",
        a: "Yes. Enable email capture or link your TestFlight beta URL during pre-launch, then add your final App Store and Google Play links once approved.",
      },
      {
        id: "launch-traffic-spikes",
        q: "Can ShipSprint handle a Product Hunt or Hacker News launch spike?",
        a: "Yes. Published app landing pages are server-rendered and served behind Caddy edge routing with static asset caching and zero third-party ad scripts.",
      },
      {
        id: "launch-compare",
        q: "How does ShipSprint compare to AppLaunchFlow or Superapp for launches?",
        a: "ShipSprint starts at $0 free forever and $3.99/month for custom domains, compared to €15/month+ or $25/month+ on alternatives. Read our direct comparison pages for a full breakdown.",
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs AppLaunchFlow", href: "/compare/shipsprint-vs-applaunchflow" },
      { label: "ShipSprint vs Superapp", href: "/compare/shipsprint-vs-superapp" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
  "indie-makers": {
    slug: "indie-makers",
    path: "/for/indie-makers",
    eyebrow: "Indie Developers",
    titleTag: "Landing Page Builder for Indie App Developers — ShipSprint",
    metaDescription:
      "Ship your mobile app landing page in minutes without React or CSS. Free forever tier, $3.99/mo custom domains, legal pages, and tap analytics.",
    h1: "Spend weekends shipping your app, not coding a website.",
    lead: "ShipSprint gives solo developers and indie studios one fast landing page layout built for iOS and Android downloads, starting at $0 forever.",
    answerHeading: "Why solo mobile developers use a single-layout builder",
    answerBody:
      "Generic website builders ask you to spend hours aligning breakpoints, sourcing store badges, and writing separate privacy routes before you can submit to Apple or Google. ShipSprint gives you one tested layout so you fill in your app details and publish in under 3 minutes.",
    highlights: [
      {
        title: "Free forever on a subdomain",
        body: "Launch 1 published mobile app page at $0 forever with up to 100 email waitlist signups while you validate demand before buying a custom domain.",
      },
      {
        title: "Low-cost custom domains ($3.99/mo)",
        body: "Attach your own domain for $3.99/month or $35.99/year on Basic (up to 3 app pages) with automated Let's Encrypt HTTPS and release blog routes.",
      },
      {
        title: "Store review links wired in",
        body: "Generate /privacy, /terms plus /support on the same domain so App Store Connect and Google Play Console review fields are handled on day one.",
      },
    ],
    checklistTitle: "Built for solo launches from v0.1 to v2.0",
    checklistItems: [
      "Direct App Store, Google Play plus TestFlight link support",
      "Email capture with CSV export in your dashboard",
      "Cookieless store-button tap tracking with zero cookie banner required on your app site",
      "Optional release notes on /blog (10 posts on Basic, unlimited on Pro)",
    ],
    faqs: [
      {
        id: "indie-free-start",
        q: "Can I launch on ShipSprint before making any revenue?",
        a: "Yes. The Free plan costs $0 forever for 1 published app page on yourapp.shipsprint.site, including App Store and Google Play buttons plus up to 100 waitlist subscribers.",
      },
      {
        id: "indie-multi-app",
        q: "What if I run multiple indie apps under one studio?",
        a: "Basic ($3.99/month) supports up to 3 published app landing pages, and Pro ($9.99/month) supports up to 10 app pages inside one account and dashboard.",
      },
      {
        id: "indie-code-control",
        q: "Do I have to touch HTML or server hosting to add custom domains?",
        a: "No. Point your DNS CNAME or A record inside the dashboard and Caddy handles TLS certificates and HTTPS renewals automatically.",
      },
    ],
    relatedLinks: [
      { label: "See Flagship Layout", href: "/examples" },
      { label: "App Launch Guide", href: "/blog/how-to-create-app-landing-page" },
      { label: "ShipSprint vs Carrd", href: "/compare/shipsprint-vs-carrd" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
};
