import type { FaqItem } from "@/lib/faq-data";

export interface CompareRow {
  dimension: string;
  shipsprint: string;
  competitor: string;
}

export interface ComparePageData {
  slug: string;
  path: string;
  competitorName: string;
  eyebrow: string;
  titleTag: string;
  metaDescription: string;
  h1: string;
  lead: string;
  verdictTitle: string;
  verdictBody: string;
  rows: CompareRow[];
  chooseShipSprint: string[];
  chooseCompetitor: string[];
  faqs: FaqItem[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const COMPARE_PAGES: Record<string, ComparePageData> = {
  "shipsprint-vs-carrd": {
    slug: "shipsprint-vs-carrd",
    path: "/compare/shipsprint-vs-carrd",
    competitorName: "Carrd",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs Carrd for App Landing Pages — Comparison",
    metaDescription:
      "Compare ShipSprint and Carrd for mobile app landing pages: store badges, iPhone frames, privacy policy pages, cookieless tap tracking, and pricing.",
    h1: "ShipSprint vs Carrd for mobile app landing pages",
    lead: "Carrd is a general one-page builder used for link-in-bio cards and simple profiles. ShipSprint is built specifically for indie iOS and Android apps.",
    verdictTitle: "The practical difference for app developers",
    verdictBody:
      "Carrd starts cheap at $19/year for Pro Standard custom domains, but you build phone frames, store badges, plus legal pages yourself. ShipSprint costs $0 free forever on a subdomain or $3.99/month ($35.99/year) for custom domains, and includes the app landing layout, store tap tracking, plus hosted legal pages out of the box.",
    rows: [
      {
        dimension: "Primary focus",
        shipsprint: "Dedicated iOS and Android app landing pages",
        competitor: "General one-page sites and link-in-bio profiles",
      },
      {
        dimension: "Free plan",
        shipsprint: "Yes ($0 forever, 1 app page on shipsprint.site)",
        competitor: "Yes (up to 3 basic sites on carrd.co with branding)",
      },
      {
        dimension: "Custom domain pricing",
        shipsprint: "$3.99/month or $35.99/year (Basic, up to 3 pages)",
        competitor: "$19/year (Pro Standard)",
      },
      {
        dimension: "App Store & Google Play blocks",
        shipsprint: "Native store badges, TestFlight links, plus QR codes",
        competitor: "Manual image/button blocks you wire yourself",
      },
      {
        dimension: "Hosted Privacy, Terms & Support pages",
        shipsprint: "Built-in /privacy, /terms, plus /support routes",
        competitor: "Single-page anchor sections or manual links",
      },
      {
        dimension: "Store tap analytics",
        shipsprint: "First-party cookieless tap tracking included",
        competitor: "Requires third-party Google Analytics ID on Pro",
      },
      {
        dimension: "Blog pages on same domain",
        shipsprint: "10 posts on Basic, unlimited on Pro",
        competitor: "No native multi-page blog engine",
      },
    ],
    chooseShipSprint: [
      "You want an App Store and Google Play landing page live in minutes without designing layout blocks.",
      "You need separate /privacy, /terms, plus /support URLs on your custom domain for App Store Connect or Play Console.",
      "You want cookieless store-button tap tracking and optional release blog posts.",
    ],
    chooseCompetitor: [
      "You are building a personal link-in-bio page or simple portfolio rather than a mobile app page.",
      "You want the lowest possible custom-domain price ($19/year) and do not mind assembling sections manually.",
    ],
    faqs: [
      {
        id: "carrd-app-page",
        q: "Can I use Carrd for an app landing page?",
        a: "Yes, many makers build basic app pages on Carrd, though you have to upload your own store badges, mockups, plus legal text blocks. ShipSprint handles store buttons, phone previews, plus legal subpages natively so you only fill in your app details.",
      },
      {
        id: "carrd-free",
        q: "Is a Carrd website free?",
        a: "Carrd offers a free tier with up to 3 single-page sites on a carrd.co subdomain, while custom domains require a paid Pro plan. ShipSprint also offers a $0 free forever plan for 1 app landing page on shipsprint.site.",
      },
      {
        id: "carrd-privacy-url",
        q: "Which handles Apple and Google privacy policy URLs better?",
        a: "Because Carrd sites are single-page documents, hosting clean /privacy and /terms paths usually means creating separate sites or modal sections. ShipSprint generates dedicated /privacy, /terms, plus /support routes on your app domain automatically.",
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs Framer", href: "/compare/shipsprint-vs-framer" },
      { label: "ShipSprint vs AppLaunchFlow", href: "/compare/shipsprint-vs-applaunchflow" },
      { label: "Free Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "shipsprint-vs-framer": {
    slug: "shipsprint-vs-framer",
    path: "/compare/shipsprint-vs-framer",
    competitorName: "Framer",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs Framer for App Landing Pages — Comparison",
    metaDescription:
      "Compare ShipSprint and Framer for launching mobile app landing pages: setup speed, pricing ($3.99/mo vs ~$30/mo Pro), layout control, and app store tools.",
    h1: "ShipSprint vs Framer for app landing pages",
    lead: "Framer is a full visual design canvas for custom marketing sites. ShipSprint gives indie developers one flagship app layout that ships in minutes at a fraction of the price.",
    verdictTitle: "Design canvas vs fast app launch workflow",
    verdictBody:
      "If your priority is custom multi-page animations and pixel-level layout control, Framer is built for that. If you want a fast, readable iOS and Android product page with App Store links, legal subpages, plus cookieless tap analytics without spending a weekend in a design tool, ShipSprint gets you live faster and cheaper.",
    rows: [
      {
        dimension: "Builder model",
        shipsprint: "One structured flagship layout tuned for mobile apps",
        competitor: "Freeform visual canvas requiring design layout work",
      },
      {
        dimension: "Entry paid pricing",
        shipsprint: "$3.99/month or $35.99/year (Basic)",
        competitor: "Higher monthly site plans (Pro ~$30/month for advanced features)",
      },
      {
        dimension: "App Store / Google Play setup",
        shipsprint: "Built-in store buttons, TestFlight, plus QR codes",
        competitor: "Manual components or third-party templates",
      },
      {
        dimension: "Universal Links (AASA file)",
        shipsprint: "Not currently hosted on customer domains",
        competitor: "Supported on Framer Pro (~$30/month)",
      },
      {
        dimension: "Hosted Privacy, Terms & Support",
        shipsprint: "Included generators mapped to /privacy, /terms, /support",
        competitor: "Must author and wire custom CMS/static pages manually",
      },
      {
        dimension: "Setup time",
        shipsprint: "Under 3 minutes from app name to published URL",
        competitor: "Hours to days depending on template customization",
      },
    ],
    chooseShipSprint: [
      "You want to ship a clean iOS and Android page today without tuning responsive breakpoints.",
      "You prefer paying $0 free or $3.99/month instead of $20–$30/month for a single app site.",
      "You want store-tap analytics and App Store legal pages ready out of the box.",
    ],
    chooseCompetitor: [
      "You have a dedicated designer building custom animations or multi-page brand layouts.",
      "You specifically need hosted apple-app-site-association (AASA) files on Framer Pro today.",
    ],
    faqs: [
      {
        id: "framer-overkill",
        q: "Is Framer overkill for an indie mobile app landing page?",
        a: "Often yes. If you are a solo mobile developer who wants visitors to see screenshots and tap the App Store or Google Play button, a full visual canvas adds layout complexity and higher monthly cost.",
      },
      {
        id: "framer-aasa",
        q: "Does ShipSprint host apple-app-site-association (AASA) files like Framer Pro?",
        a: "Not today. If Universal Links hosted directly on your landing domain are a hard requirement right now, Framer Pro or Webflow Premium supports custom AASA hosting.",
      },
      {
        id: "framer-free-tier",
        q: "Can I start for free on ShipSprint like Framer?",
        a: "Yes. ShipSprint's Free tier lets you publish 1 mobile app landing page on a shipsprint.site subdomain at $0 forever before deciding whether to add a custom domain.",
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs Carrd", href: "/compare/shipsprint-vs-carrd" },
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "See Flagship Layout Details", href: "/examples" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
  "shipsprint-vs-applaunchflow": {
    slug: "shipsprint-vs-applaunchflow",
    path: "/compare/shipsprint-vs-applaunchflow",
    competitorName: "AppLaunchFlow",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs AppLaunchFlow — Indie App Builder Comparison",
    metaDescription:
      "Compare ShipSprint vs AppLaunchFlow for mobile apps: custom domain pricing ($3.99/mo vs €15/mo), hosted legal pages, plus analytics.",
    h1: "ShipSprint vs AppLaunchFlow for app launches",
    lead: "Both ShipSprint and AppLaunchFlow focus specifically on mobile app landing pages. Here is how their pricing, custom domains, plus included features compare.",
    verdictTitle: "Lower custom-domain entry cost vs project-asset reuse",
    verdictBody:
      "AppLaunchFlow combines ASO launch project assets with a landing page builder starting at €15/month (or €99/year) for Unlimited custom domains, plus a €9 one-time Launch Pass. ShipSprint gives you custom domains with automatic SSL starting on Basic at $3.99/month ($35.99/year), along with email capture on every tier and cookieless store tap analytics.",
    rows: [
      {
        dimension: "Free tier",
        shipsprint: "Yes ($0 forever, 1 page on shipsprint.site)",
        competitor: "Yes (hosted on applaun.ch subdomain)",
      },
      {
        dimension: "Custom domain entry price",
        shipsprint: "$3.99/month or $35.99/year (Basic, 3 landing pages)",
        competitor: "€15/month or €99/year (Unlimited plan); €9 Launch Pass",
      },
      {
        dimension: "Store support",
        shipsprint: "Apple App Store, Google Play, plus TestFlight links",
        competitor: "Apple App Store and Google Play launch assets",
      },
      {
        dimension: "Hosted Privacy & Terms pages",
        shipsprint: "Included /privacy, /terms, plus /support routes",
        competitor: "Included Privacy, Terms, plus Support pages",
      },
      {
        dimension: "Email waitlist capture",
        shipsprint: "Included on Free (100 signups) and Unlimited on paid plans",
        competitor: "Launch-page focused",
      },
      {
        dimension: "Blog pages per app site",
        shipsprint: "10 pages on Basic, unlimited on Pro ($9.99/mo)",
        competitor: "Single launch page per app project",
      },
    ],
    chooseShipSprint: [
      "You want custom domains with automatic SSL at $3.99/month ($35.99/year) across up to 3 app pages.",
      "You need built-in email waitlist capture on the Free plan and cookieless tap analytics.",
      "You want to publish release notes or blog posts under your app's own domain.",
    ],
    chooseCompetitor: [
      "You already manage App Store Optimization (ASO) assets inside AppLaunchFlow and want a one-time €9 Launch Pass.",
      "You prefer keeping ASO screenshot tools and launch pages inside one AppLaunchFlow account.",
    ],
    faqs: [
      {
        id: "alf-price",
        q: "Which is cheaper for a custom domain app page?",
        a: "ShipSprint Basic includes custom domains with automatic SSL for $3.99/month ($35.99/year) across up to 3 sites, compared to AppLaunchFlow's €15/month (€99/year) Unlimited tier.",
      },
      {
        id: "alf-legal",
        q: "Do both include privacy and support pages for App Review?",
        a: "Yes. Both ShipSprint and AppLaunchFlow generate Privacy Policy, Terms, plus Support URLs so you can submit your app to App Store Connect and Google Play Console.",
      },
      {
        id: "alf-multipage",
        q: "Can I add blog posts on ShipSprint?",
        a: "Yes. ShipSprint Basic includes up to 10 blog pages per app site, and Pro includes unlimited blog pages plus /llms.txt and JSON-LD structured data.",
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs Superapp", href: "/compare/shipsprint-vs-superapp" },
      { label: "ShipSprint vs Carrd", href: "/compare/shipsprint-vs-carrd" },
      { label: "App Launch Checklist", href: "/use-cases/app-launch" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "shipsprint-vs-superapp": {
    slug: "shipsprint-vs-superapp",
    path: "/compare/shipsprint-vs-superapp",
    competitorName: "Superapp",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs Superapp for Mobile App Sites — Comparison",
    metaDescription:
      "Compare ShipSprint vs Superapp for app websites: $0 free plan vs $25/month entry pricing, dual-store badges, custom domains, plus legal pages.",
    h1: "ShipSprint vs Superapp for mobile app websites",
    lead: "Both tools target mobile app developers who need a product site without coding. Here is how pricing, free availability, plus features stack up.",
    verdictTitle: "Affordable $0–$3.99/mo indie pricing vs $25/mo+ suites",
    verdictBody:
      "Superapp generates multi-page sites from your app project starting from $25/month (per its published blog). ShipSprint lets solo developers start completely free at $0 forever, upgrade to custom domains at $3.99/month, or move to Pro for $9.99/month for 90-day analytics and AI search discovery.",
    rows: [
      {
        dimension: "Free plan",
        shipsprint: "Yes ($0 forever, 1 page on shipsprint.site)",
        competitor: "No public free tier documented",
      },
      {
        dimension: "Paid entry price",
        shipsprint: "$3.99/month (Basic) / $9.99/month (Pro)",
        competitor: "From $25/month (per Superapp blog)",
      },
      {
        dimension: "Dual-store support",
        shipsprint: "Apple App Store, Google Play, plus TestFlight badges",
        competitor: "Dual-store app website generation",
      },
      {
        dimension: "Hosted Privacy, Terms & Support",
        shipsprint: "Included /privacy, /terms, plus /support subpages",
        competitor: "Drafted privacy and support pages from app data",
      },
      {
        dimension: "Custom domain & automatic TLS",
        shipsprint: "Included on Basic ($3.99/mo) and Pro ($9.99/mo)",
        competitor: "Included on paid plans",
      },
      {
        dimension: "Cookieless tap tracking",
        shipsprint: "Built in with 7-day (Basic) or 7/30/90-day (Pro) analytics",
        competitor: "Analytics depends on plan tier",
      },
    ],
    chooseShipSprint: [
      "You want a $0 free forever option to validate your app before paying anything.",
      "You want custom domains, legal pages, plus store tap tracking for $3.99–$9.99/month instead of $25/month+.",
      "You prefer editing one clean flagship layout directly in your browser.",
    ],
    chooseCompetitor: [
      "You specifically want an automated site generated straight from an existing Superapp project workflow.",
    ],
    faqs: [
      {
        id: "superapp-cost",
        q: "How much can I save with ShipSprint compared to Superapp?",
        a: "ShipSprint Basic costs $3.99/month ($35.99/year) and Pro costs $9.99/month ($97.99/year), compared to $25/month+ on Superapp — and ShipSprint also has a $0 free forever plan.",
      },
      {
        id: "superapp-android",
        q: "Does ShipSprint support Google Play Android apps equally like Superapp?",
        a: "Yes. Every ShipSprint landing page supports Google Play Store links, Apple App Store links, plus TestFlight links with equal visibility.",
      },
      {
        id: "superapp-legal",
        q: "Does ShipSprint draft my app privacy policy too?",
        a: "Yes. Every site includes Privacy Policy, Terms of Service, plus Support pages ready for App Store Connect and Google Play Console, plus you can try our free standalone Privacy Policy Generator.",
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs AppLaunchFlow", href: "/compare/shipsprint-vs-applaunchflow" },
      { label: "ShipSprint vs Carrd", href: "/compare/shipsprint-vs-carrd" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
  "shipsprint-vs-unicorn-platform": {
    slug: "shipsprint-vs-unicorn-platform",
    path: "/compare/shipsprint-vs-unicorn-platform",
    competitorName: "Unicorn Platform",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs Unicorn Platform for App Pages — Comparison",
    metaDescription:
      "Compare ShipSprint and Unicorn Platform for mobile app landing pages: $0 live free tier vs 0 free live sites, custom domains ($3.99/mo vs $9–$14/mo).",
    h1: "ShipSprint vs Unicorn Platform for mobile app pages",
    lead: "Unicorn Platform is an AI landing page builder for general SaaS and startups. ShipSprint is built specifically for iOS and Android apps with a $0 live free tier.",
    verdictTitle: "Free live subdomain vs general SaaS website blocks",
    verdictBody:
      "Unicorn Platform's Free (Lurker) plan works only as a drafting workspace with 0 live published websites, and custom domains start on Maker at $14/month ($9/month billed annually) while branding removal requires Startup ($49/month or $29/month annual). ShipSprint lets you publish 1 mobile app page live at $0 forever and adds custom domains plus branding removal on Basic at $3.99/month ($35.99/year).",
    rows: [
      {
        dimension: "Free live website",
        shipsprint: "Yes ($0 forever, 1 live page on shipsprint.site)",
        competitor: "No (Lurker plan allows 0 published websites)",
      },
      {
        dimension: "Custom domain entry price",
        shipsprint: "$3.99/month or $35.99/year (Basic, 3 app sites)",
        competitor: "$14/month monthly or $9/month annual (Maker, 1 site)",
      },
      {
        dimension: "Remove platform badge",
        shipsprint: "Included on Basic ($3.99/month)",
        competitor: "Requires Startup ($49/month or $29/month annual)",
      },
      {
        dimension: "App Store & Google Play blocks",
        shipsprint: "Native store badges, TestFlight links plus QR codes",
        competitor: "Generic SaaS sections you adapt manually",
      },
      {
        dimension: "Hosted Privacy, Terms & Support",
        shipsprint: "Built-in /privacy, /terms plus /support routes",
        competitor: "Custom pages written manually",
      },
      {
        dimension: "Store tap analytics",
        shipsprint: "First-party cookieless tap tracking included",
        competitor: "Requires adding external scripts or GA",
      },
    ],
    chooseShipSprint: [
      "You want a live mobile app landing page at $0 forever on a subdomain before upgrading.",
      "You want custom domains plus branding removal at $3.99/month instead of $29–$49/month.",
      "You want App Store badges, Google Play buttons plus hosted /privacy and /support routes wired in.",
    ],
    chooseCompetitor: [
      "You are building a multi-page B2B SaaS marketing site rather than a mobile app page.",
      "You prefer Unicorn Platform's AI section generator and unlimited pages per SaaS site.",
    ],
    faqs: [
      {
        id: "unicorn-free-publish",
        q: "Can you publish a live app site on Unicorn Platform for free?",
        a: "No. Unicorn Platform's Lurker plan lets you test the editor, but allows 0 live published websites. ShipSprint's Free plan publishes 1 app page live at $0 forever.",
      },
      {
        id: "unicorn-cost",
        q: "How much cheaper is ShipSprint for removing branding on a custom domain?",
        a: "ShipSprint Basic removes branding and includes a custom domain for $3.99/month ($35.99/year). Removing Unicorn Platform's badge requires the Startup tier ($29/month annual or $49/month monthly).",
      },
      {
        id: "unicorn-blog",
        q: "Does ShipSprint also include blog posts like Unicorn Platform?",
        a: "Yes. Basic ($3.99/month) includes up to 10 blog pages per app site, and Pro ($9.99/month) includes unlimited blog pages plus structured SEO schema.",
      },
    ],
    relatedLinks: [
      { label: "Free App Landing Page Builders", href: "/best/free-app-landing-page-builders" },
      { label: "ShipSprint vs Carrd", href: "/compare/shipsprint-vs-carrd" },
      { label: "Free Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "shipsprint-vs-swipe-pages": {
    slug: "shipsprint-vs-swipe-pages",
    path: "/compare/shipsprint-vs-swipe-pages",
    competitorName: "Swipe Pages",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs Swipe Pages for Mobile Apps — Comparison",
    metaDescription:
      "Compare ShipSprint and Swipe Pages for mobile app sites: $0 free forever tier vs $29+/mo paid-ad plans, store buttons, legal pages, and pricing.",
    h1: "ShipSprint vs Swipe Pages for mobile app pages",
    lead: "Swipe Pages is an AMP campaign landing page builder priced for marketing teams running paid ads. ShipSprint is built for indie iOS and Android developers starting at $0.",
    verdictTitle: "Paid-ad AMP agency tool vs $0–$3.99/mo indie app builder",
    verdictBody:
      "Swipe Pages offers only a 14-day trial with paid plans starting around $29/month (Startup, annual, capped around 20,000 monthly visitors) and $59–$99+/month for A/B testing. ShipSprint lets indie app makers stay free forever on a subdomain or connect a custom domain for $3.99/month with no monthly visitor caps.",
    rows: [
      {
        dimension: "Free forever plan",
        shipsprint: "Yes ($0 forever, 1 page on shipsprint.site)",
        competitor: "No (14-day free trial only)",
      },
      {
        dimension: "Entry paid pricing",
        shipsprint: "$3.99/month or $35.99/year (Basic)",
        competitor: "Around $29/month (Startup, billed annually)",
      },
      {
        dimension: "Monthly visitor limits",
        shipsprint: "No strict visitor cap on platform pages",
        competitor: "Traffic tiers (~20k Startup, ~50k Marketer)",
      },
      {
        dimension: "Store buttons & App Review legal links",
        shipsprint: "Built-in App Store, Google Play plus /privacy routes",
        competitor: "General ad-funnel templates requiring manual setup",
      },
      {
        dimension: "A/B split testing & AMP",
        shipsprint: "Focused single flagship layout (fast HTML + inline CSS)",
        competitor: "Native AMP pages and A/B testing (Marketer tier+)",
      },
    ],
    chooseShipSprint: [
      "You want an evergreen iOS and Android app home at $0 free or $3.99/month without ad-agency pricing.",
      "You need App Store Connect and Google Play privacy policy pages hosted on the same domain.",
      "You want predictable pricing with zero monthly visitor cap upgrades.",
    ],
    chooseCompetitor: [
      "You run high-spend paid ad campaigns requiring AMP pages and A/B split testing across client sub-accounts.",
      "You manage landing pages for ad-agency clients at $59–$199/month.",
    ],
    faqs: [
      {
        id: "swipe-free",
        q: "Does Swipe Pages have a free plan for indie apps?",
        a: "No. Swipe Pages offers a 14-day trial before requiring a paid Startup subscription around $29/month. ShipSprint keeps 1 published app page free forever.",
      },
      {
        id: "swipe-speed",
        q: "Are ShipSprint pages fast on phones without AMP?",
        a: "Yes. ShipSprint serves static/ISR cached HTML with inline CSS alongside preloaded local fonts and optimized AVIF/WebP phone screenshots so pages paint cleanly on mobile.",
      },
      {
        id: "swipe-store",
        q: "Which handles App Store and Google Play badges out of the box?",
        a: "ShipSprint builds native App Store, Google Play plus TestFlight badges directly into its flagship layout alongside QR codes and cookieless tap tracking.",
      },
    ],
    relatedLinks: [
      { label: "Best App Landing Page Builders", href: "/best/app-landing-page-builders" },
      { label: "ShipSprint vs Framer", href: "/compare/shipsprint-vs-framer" },
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "shipsprint-vs-webflow": {
    slug: "shipsprint-vs-webflow",
    path: "/compare/shipsprint-vs-webflow",
    competitorName: "Webflow",
    eyebrow: "Comparison",
    titleTag: "ShipSprint vs Webflow for App Landing Pages — Comparison",
    metaDescription:
      "Compare ShipSprint and Webflow for mobile app sites: $3.99/mo custom domain + blog vs $15–$25/mo annual Webflow Site plans, setup speed, and AASA.",
    h1: "ShipSprint vs Webflow for mobile app landing pages",
    lead: "Webflow is a visual CSS design and CMS studio for custom websites. ShipSprint gives mobile developers one app-focused layout that goes live in minutes.",
    verdictTitle: "Structured 3-minute app builder vs visual CSS studio",
    verdictBody:
      "Webflow's Starter plan ($0) caps you at 2 static pages on a webflow.io subdomain, Basic ($15/month annual) adds a custom domain without CMS/blog support, and Premium ($25/month annual) adds CMS collections plus Well-Known file hosting (including AASA). ShipSprint starts at $0 forever and gives you custom domains plus 10 blog posts on Basic for $3.99/month.",
    rows: [
      {
        dimension: "Free plan limits",
        shipsprint: "$0 forever, 1 full app page + legal subpages",
        competitor: "Starter $0 on webflow.io (max 2 static pages, 50 form submits)",
      },
      {
        dimension: "Custom domain entry price",
        shipsprint: "$3.99/month or $35.99/year (Basic, includes 10 blog posts)",
        competitor: "$15/month billed annually ($25/mo monthly, Basic without CMS)",
      },
      {
        dimension: "Custom domain + blog/CMS",
        shipsprint: "$3.99/month (10 posts) or $9.99/month (unlimited posts)",
        competitor: "$25/month annual ($39/mo monthly, Premium CMS)",
      },
      {
        dimension: "Learning curve",
        shipsprint: "Zero CSS or box-model knowledge needed",
        competitor: "Visual HTML/CSS box model with steeper learning curve",
      },
      {
        dimension: "Apple Universal Links (AASA)",
        shipsprint: "Not currently hosted on customer landing domains",
        competitor: "Supported via Well-Known files on paid site plans",
      },
    ],
    chooseShipSprint: [
      "You want an iOS and Android app page live today without designing CSS grids or responsive breakpoints.",
      "You want a custom domain plus release blog for $3.99/month instead of $25/month annual on Webflow Premium.",
      "You want App Store legal pages (/privacy, /terms, /support) and cookieless tap tracking ready right away.",
    ],
    chooseCompetitor: [
      "You want full HTML/CSS class-level design control and a large custom marketing CMS.",
      "You specifically need Well-Known AASA files hosted on your primary landing domain today.",
    ],
    faqs: [
      {
        id: "webflow-overkill",
        q: "When is Webflow overkill for a mobile app?",
        a: "If you just need store badges, iPhone screenshots, an email waitlist plus App Review privacy links, spending days inside Webflow's visual CSS editor and paying $15–$25/month annual slows down your actual app release.",
      },
      {
        id: "webflow-aasa",
        q: "Does Webflow support AASA Universal Links better than ShipSprint?",
        a: "Yes. Webflow lets paid site plans host Well-Known apple-app-site-association files directly, whereas ShipSprint focuses purely on landing pages, store badges, tap analytics plus privacy/support hosting today.",
      },
      {
        id: "webflow-switch",
        q: "Can I launch on ShipSprint first and move later if my startup grows?",
        a: "Yes. Every ShipSprint domain uses standard DNS CNAME/A records, and your subscriber list can be exported as CSV from the dashboard anytime.",
      },
    ],
    relatedLinks: [
      { label: "ShipSprint vs Framer", href: "/compare/shipsprint-vs-framer" },
      { label: "Framer Alternative for Apps", href: "/alternatives/framer-alternative-for-apps" },
      { label: "Universal Links (AASA) Guide", href: "/blog/universal-links-app-landing-page" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
};
