import type { ComparePageData } from "@/lib/compare-pages";

export const ALTERNATIVE_PAGES: Record<string, ComparePageData> = {
  "carrd-alternative-for-apps": {
    slug: "carrd-alternative-for-apps",
    path: "/alternatives/carrd-alternative-for-apps",
    competitorName: "Carrd",
    eyebrow: "Carrd Alternative",
    titleTag: "Best Carrd Alternative for Mobile App Pages — ShipSprint",
    metaDescription:
      "Looking for a Carrd alternative built for iOS and Android apps? ShipSprint gives you store badges, iPhone frames, legal routes, plus tap analytics.",
    h1: "A Carrd alternative built for iOS and Android app launches",
    lead: "Carrd works fine for link-in-bio profiles, but app developers end up manually sourcing store badges, cropping phone frames, and juggling separate privacy links. ShipSprint gives you one ready app layout from $0.",
    verdictTitle: "Why app makers switch from Carrd to ShipSprint",
    verdictBody:
      "Carrd Pro Standard is cheap ($19/year) for custom domains, yet lacks native App Store / Google Play badges or device frames, real /privacy + /terms sub-routes plus cookieless store tap tracking. ShipSprint starts free forever ($0) and adds custom domains, 10 blog posts plus unlimited waitlist emails for $3.99/month ($35.99/year).",
    rows: [
      {
        dimension: "Purpose-built app layout",
        shipsprint: "One flagship layout built specifically for mobile downloads",
        competitor: "Blank single-page canvas built for profiles and link pages",
      },
      {
        dimension: "App Store, Play & TestFlight links",
        shipsprint: "Native store badges plus desktop QR codes",
        competitor: "Manual image/button uploads you style yourself",
      },
      {
        dimension: "Dedicated /privacy, /terms & /support",
        shipsprint: "Generated and hosted on separate clean paths",
        competitor: "Anchor sections on one HTML file unless you buy extra sites",
      },
      {
        dimension: "Store tap analytics",
        shipsprint: "First-party cookieless tap tracking included",
        competitor: "Requires pasting a third-party Google Analytics ID",
      },
      {
        dimension: "Pricing",
        shipsprint: "$0 free subdomain · $3.99/mo ($35.99/yr) custom domain",
        competitor: "$0 carrd.co free · $19/yr Pro Standard custom domain",
      },
    ],
    chooseShipSprint: [
      "You want official store badges, iPhone framing plus hosted /privacy and /support URLs without assembling blocks.",
      "You want cookieless store-button tap tracking instead of adding third-party cookie banners.",
      "You want built-in /blog release notes under your app domain.",
    ],
    chooseCompetitor: [
      "You want a personal bio link page or simple resume rather than a mobile product site.",
      "You want the absolute lowest annual custom-domain bill ($19/year) and prefer manual layouts.",
    ],
    faqs: [
      {
        id: "alt-carrd-why",
        q: "What makes ShipSprint better than Carrd for an app landing page?",
        a: "Instead of wiring store badge SVGs, device frames, and separate anchor sections by hand, ShipSprint builds mobile screenshots, App Store and Google Play buttons, QR codes plus /privacy and /support routes right into one flagship layout.",
      },
      {
        id: "alt-carrd-free",
        q: "Can I use this Carrd alternative for free?",
        a: "Yes. ShipSprint Free costs $0 forever for 1 published app page on a shipsprint.site subdomain, including both store badges and up to 100 email waitlist subscribers.",
      },
      {
        id: "alt-carrd-privacy",
        q: "Why do separate /privacy and /support paths matter for App Review?",
        a: "Apple App Store Connect and Google Play Console expect clean public URLs for your Privacy Policy and Support contact. Dedicated subpaths avoid cramped modal popups or broken single-page hash links.",
      },
    ],
    relatedLinks: [
      { label: "Side-by-Side: ShipSprint vs Carrd", href: "/compare/shipsprint-vs-carrd" },
      { label: "Best Free App Page Builders", href: "/best/free-app-landing-page-builders" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "See Flagship Layout", href: "/examples" },
    ],
  },
  "framer-alternative-for-apps": {
    slug: "framer-alternative-for-apps",
    path: "/alternatives/framer-alternative-for-apps",
    competitorName: "Framer",
    eyebrow: "Framer Alternative",
    titleTag: "Framer Alternative for Indie App Landing Pages — ShipSprint",
    metaDescription:
      "Need a simpler, lower-cost Framer alternative for your mobile app? ShipSprint starts at $0 free forever and $3.99/mo with store links plus legal pages.",
    h1: "A simpler Framer alternative built for mobile app launches",
    lead: "Framer is great for interactive agency design work, but paying ~$30/month on Framer Pro or spending days tuning breakpoints slows down solo app releases. ShipSprint gets your iOS and Android page live in under 3 minutes.",
    verdictTitle: "Zero layout tinkering at a fraction of Framer's monthly cost",
    verdictBody:
      "Framer gives you pixel-level canvas freedom and AASA hosting on Pro (~$30/month), whereas ShipSprint trades custom freeform animations for one tested flagship layout that goes live in minutes at $0 free or $3.99/month ($35.99/year) with legal routes and tap tracking already included.",
    rows: [
      {
        dimension: "Time to live landing page",
        shipsprint: "Under 3 minutes using one structured app layout",
        competitor: "Hours to days designing breakpoints and CMS sections",
      },
      {
        dimension: "Custom domain pricing",
        shipsprint: "$3.99/month or $35.99/year (Basic)",
        competitor: "Higher monthly site plans (~$30/month for Pro)",
      },
      {
        dimension: "Store buttons & phone previews",
        shipsprint: "Built-in App Store, Google Play plus TestFlight stages",
        competitor: "Manual components or paid third-party templates",
      },
      {
        dimension: "Legal pages for App Review",
        shipsprint: "Generated /privacy, /terms plus /support included",
        competitor: "Written and wired manually in CMS",
      },
      {
        dimension: "Universal Links (AASA hosting)",
        shipsprint: "Not currently hosted on landing domains",
        competitor: "Supported on Framer Pro (~$30/month)",
      },
    ],
    chooseShipSprint: [
      "You want to ship a clean iOS and Android product page today without becoming a web designer.",
      "You prefer $0 free or $3.99/month over ~$30/month recurring site overhead.",
      "You want built-in store tap tracking and hosted App Review compliance pages.",
    ],
    chooseCompetitor: [
      "You want scroll-driven motion choreography and completely custom grid layouts.",
      "You must host an apple-app-site-association file directly on Framer Pro right now.",
    ],
    faqs: [
      {
        id: "alt-framer-save",
        q: "How much does switching from Framer to ShipSprint save?",
        a: "ShipSprint Basic runs $3.99/month ($35.99/year) for up to 3 custom-domain app landing pages, saving hundreds per year compared to ~$30/month Framer Pro plans.",
      },
      {
        id: "alt-framer-aasa",
        q: "What should I know about AASA files before leaving Framer?",
        a: "ShipSprint does not host apple-app-site-association files today. If you rely on Universal Links on your marketing root domain, keep AASA on a subdomain like link.yourapp.com or stay on Framer Pro until supported.",
      },
      {
        id: "alt-framer-templates",
        q: "Does ShipSprint have multiple templates like Framer?",
        a: "No. ShipSprint intentionally offers one flagship layout tuned for mobile app conversions so every page loads quickly and reads cleanly on small phones.",
      },
    ],
    relatedLinks: [
      { label: "Side-by-Side: ShipSprint vs Framer", href: "/compare/shipsprint-vs-framer" },
      { label: "Framer vs Carrd vs ShipSprint", href: "/blog/framer-vs-carrd-app-landing-page" },
      { label: "For Indie Developers", href: "/for/indie-makers" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "applaunchflow-alternative": {
    slug: "applaunchflow-alternative",
    path: "/alternatives/applaunchflow-alternative",
    competitorName: "AppLaunchFlow",
    eyebrow: "AppLaunchFlow Alternative",
    titleTag: "AppLaunchFlow Alternative Starting Free — ShipSprint",
    metaDescription:
      "Compare ShipSprint as an AppLaunchFlow alternative: $3.99/mo custom domains with SSL (vs €15/mo), free email waitlist, plus built-in release blog pages.",
    h1: "An AppLaunchFlow alternative with $3.99/mo custom domains",
    lead: "AppLaunchFlow bundles ASO screenshot projects with landing pages starting at €15/month Unlimited. If you want lower custom-domain pricing, free email waitlists, and release blog posts on your domain, ShipSprint is built for that.",
    verdictTitle: "Lower custom-domain price plus email capture and blog posts",
    verdictBody:
      "AppLaunchFlow Unlimited runs €15/month (or €99/year) alongside a €9 Launch Pass. ShipSprint gives you custom domains with automatic SSL for $3.99/month ($35.99/year) across up to 3 app pages, free waitlist capture (100 signups on Free, unlimited on paid), and up to 10–unlimited blog posts.",
    rows: [
      {
        dimension: "Custom domain price",
        shipsprint: "$3.99/month ($35.99/year, 3 pages on Basic)",
        competitor: "€15/month (€99/year Unlimited); €9 Launch Pass",
      },
      {
        dimension: "Free tier",
        shipsprint: "$0 forever on shipsprint.site + 100 email waitlist cap",
        competitor: "Free hosted page on applaun.ch subdomain",
      },
      {
        dimension: "Built-in blog per app domain",
        shipsprint: "10 posts on Basic, unlimited on Pro ($9.99/mo)",
        competitor: "Single launch page focus",
      },
      {
        dimension: "Cookieless store tap tracking",
        shipsprint: "Included (7-day Basic, 7/30/90-day Pro)",
        competitor: "Basic page focus",
      },
      {
        dimension: "Hosted Privacy, Terms & Support",
        shipsprint: "Included /privacy, /terms plus /support routes",
        competitor: "Included legal links",
      },
    ],
    chooseShipSprint: [
      "You want custom domains with SSL at $3.99/month ($35.99/year) instead of €15/month.",
      "You want built-in email waitlist capture on Free and release blog pages on your custom domain.",
      "You already handle App Store screenshots in Figma or Xcode and only want a fast landing page.",
    ],
    chooseCompetitor: [
      "You specifically want AppLaunchFlow's bundled ASO screenshot editor and €9 one-time Launch Pass.",
    ],
    faqs: [
      {
        id: "alt-alf-price",
        q: "How does ShipSprint compare on price to AppLaunchFlow?",
        a: "ShipSprint Basic costs $3.99/month ($35.99/year) for 3 custom-domain app pages, compared to AppLaunchFlow's €15/month (€99/year) Unlimited plan.",
      },
      {
        id: "alt-alf-waitlist",
        q: "Does ShipSprint include pre-launch email collection?",
        a: "Yes. Even the $0 Free plan captures up to 100 early-access subscribers, and Basic/Pro offer unlimited subscriber capture with CSV export.",
      },
      {
        id: "alt-alf-stores",
        q: "Are both iOS App Store and Google Play supported?",
        a: "Yes. Every ShipSprint site supports Apple App Store, Google Play Store plus TestFlight beta links.",
      },
    ],
    relatedLinks: [
      { label: "Side-by-Side: vs AppLaunchFlow", href: "/compare/shipsprint-vs-applaunchflow" },
      { label: "App Launch Landing Page", href: "/use-cases/app-launch" },
      { label: "Android App Landing Page Builder", href: "/android-app-landing-page" },
      { label: "See ShipSprint Pricing", href: "/pricing" },
    ],
  },
  "superapp-alternative": {
    slug: "superapp-alternative",
    path: "/alternatives/superapp-alternative",
    competitorName: "Superapp",
    eyebrow: "Superapp Alternative",
    titleTag: "Superapp Alternative ($0 Free Start, $3.99/mo) — ShipSprint",
    metaDescription:
      "Searching for a Superapp alternative for your mobile app site? ShipSprint starts at $0 free forever and $3.99/mo custom domains vs $25/mo+ plans.",
    h1: "An affordable Superapp alternative starting at $0 forever",
    lead: "Superapp builds multi-page mobile app sites starting from $25/month. ShipSprint lets indie developers validate on a $0 free forever subdomain or attach custom domains for $3.99/month.",
    verdictTitle: "$0 free validation vs $25/month+ entry cost",
    verdictBody:
      "While Superapp pricing starts from $25/month (per its published blog) with no documented free-forever tier, ShipSprint gives solo makers a $0 forever plan on shipsprint.site, $3.99/month Basic custom domains with 7-day tap tracking, and $9.99/month Pro with 90-day analytics and AI search discovery.",
    rows: [
      {
        dimension: "Free forever plan",
        shipsprint: "Yes ($0 forever, 1 page on shipsprint.site)",
        competitor: "No public free-forever tier documented",
      },
      {
        dimension: "Paid entry pricing",
        shipsprint: "$3.99/month Basic · $9.99/month Pro",
        competitor: "From $25/month (per Superapp blog)",
      },
      {
        dimension: "Dual-store App Store + Play badges",
        shipsprint: "Equal visibility for iOS, Android plus TestFlight",
        competitor: "Dual-store app websites",
      },
      {
        dimension: "Hosted Privacy & Support routes",
        shipsprint: "Built-in /privacy, /terms plus /support subpages",
        competitor: "Generated support and privacy pages",
      },
      {
        dimension: "Pre-launch email waitlist",
        shipsprint: "100 signups on Free, unlimited on paid plans",
        competitor: "Depends on tier",
      },
    ],
    chooseShipSprint: [
      "You want to launch for $0 free before your app makes its first dollar.",
      "You want custom domains, hosted App Review legal pages plus tap analytics for $3.99–$9.99/month instead of $25+/month.",
      "You prefer editing one live flagship layout directly in your browser.",
    ],
    chooseCompetitor: [
      "You already rely on Superapp's automated generation pipeline and have budget starting at $25/month.",
    ],
    faqs: [
      {
        id: "alt-superapp-free",
        q: "Is ShipSprint really free to start compared to Superapp?",
        a: "Yes. ShipSprint's Free plan costs $0 forever for 1 published mobile app page on shipsprint.site with no credit card required.",
      },
      {
        id: "alt-superapp-pro",
        q: "What do you get on ShipSprint Pro for $9.99/month?",
        a: "Pro includes up to 10 published app sites, unlimited blog posts, 7/30/90-day analytics with referrer and device breakdowns, plus /llms.txt and Schema.org AI discovery.",
      },
      {
        id: "alt-superapp-legal",
        q: "Does ShipSprint host my App Store privacy policy too?",
        a: "Yes. Every site generates /privacy, /terms plus /support on your domain, and anyone can also use our free standalone Privacy Policy Generator without signing up.",
      },
    ],
    relatedLinks: [
      { label: "Side-by-Side: ShipSprint vs Superapp", href: "/compare/shipsprint-vs-superapp" },
      { label: "Free App Landing Page Builders", href: "/best/free-app-landing-page-builders" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
};
