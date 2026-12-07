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
  "waitlist-landing-page": {
    slug: "waitlist-landing-page",
    path: "/use-cases/waitlist-landing-page",
    eyebrow: "Waitlist Use Case",
    titleTag: "Waitlist Landing Page for Mobile Apps — ShipSprint",
    metaDescription:
      "Build a waitlist landing page for your iOS or Android app. Collect 100 early-access emails free, show phone previews, and switch to store links on launch.",
    h1: "A waitlist landing page for your mobile app before v1.0.",
    lead: "Validate demand while you finish your iOS or Android build. Show real phone screenshots plus clear value copy, and capture early-access emails from $0.",
    answerHeading: "Built-in app waitlist capture without third-party form embeds",
    answerBody:
      "Most general landing page tools require upgrading to paid tiers or wiring external form widgets just to collect emails. ShipSprint includes native email waitlist capture on the $0 Free tier for up to 100 early-access subscribers, and unlimited subscribers on Basic ($3.99/month) and Pro ($9.99/month), with one-click CSV export.",
    highlights: [
      {
        title: "Email capture included on the $0 Free plan",
        body: "Start collecting beta testers right away at $0 forever (up to 100 signups on Free, or unlimited signups once you upgrade to Basic or Pro).",
      },
      {
        title: "One URL from waitlist to live App Store release",
        body: "Keep the same subdomain or custom domain as you move from email waitlist to TestFlight invites and public App Store or Google Play badges.",
      },
      {
        title: "Preview your app interface early",
        body: "Upload work-in-progress UI screenshots inside the iPhone frame so visitors immediately picture what they are signing up to try.",
      },
    ],
    checklistTitle: "Waitlist setup included in minutes",
    checklistItems: [
      "Native email signup block with dashboard CSV subscriber export",
      "Toggleable waitlist and store buttons inside one editor",
      "Hosted /privacy and /support routes ready ahead of store review",
      "Zero third-party tracking cookies required on your waitlist page",
    ],
    faqs: [
      {
        id: "waitlist-free-limit",
        q: "How many waitlist emails can I collect for free on ShipSprint?",
        a: "The $0 Free plan captures up to 100 waitlist subscribers per site. Upgrading to Basic ($3.99/month) or Pro ($9.99/month) removes the 100-subscriber limit.",
      },
      {
        id: "waitlist-export",
        q: "Can I export my waitlist emails when launching?",
        a: "Yes. Every waitlist signup appears inside your ShipSprint dashboard and exports cleanly as a CSV file anytime.",
      },
      {
        id: "waitlist-switch",
        q: "What happens to the waitlist page once Apple and Google approve my app?",
        a: "Paste your App Store and Google Play links inside the editor and click publish. Your waitlist URL immediately switches to displaying live download buttons.",
      },
    ],
    relatedLinks: [
      { label: "Pre-Launch Landing Pages", href: "/use-cases/pre-launch-landing-page" },
      { label: "Beta Testing Landing Pages", href: "/use-cases/beta-testing-landing-page" },
      { label: "Free App Page Builders", href: "/best/free-app-landing-page-builders" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
  "pre-launch-landing-page": {
    slug: "pre-launch-landing-page",
    path: "/use-cases/pre-launch-landing-page",
    eyebrow: "Pre-Launch Use Case",
    titleTag: "Pre-Launch App Landing Page Builder — ShipSprint",
    metaDescription:
      "Launch a pre-launch landing page while building your mobile app. Capture beta signups, host your Privacy Policy URL early, and add store badges later.",
    h1: "Put your pre-launch app page live while you still build.",
    lead: "Do not wait until App Review to claim your app domain. Publish one focused pre-launch page today to test positioning while collecting early users and preparing store legal links.",
    answerHeading: "Why indie developers launch a page weeks before shipping",
    answerBody:
      "Google, indie directories, and beta testers need several days to discover and trust a new domain. Putting a pre-launch page live on your custom domain early gives search crawlers clean HTML, builds an email list of initial reviewers, and gives Apple and Google verified /privacy and /support URLs before your first binary upload.",
    highlights: [
      {
        title: "Verify your domain and SSL ahead of launch week",
        body: "Connect your custom domain on Basic ($3.99/month) early so DNS and Let's Encrypt HTTPS certificates settle cleanly before launch-day traffic arrives.",
      },
      {
        title: "Generate store compliance routes early",
        body: "Have /privacy, /terms plus /support live before opening App Store Connect or Google Play Console submission forms.",
      },
      {
        title: "Publish devlogs or early updates",
        body: "Use the built-in /blog route on Basic (up to 10 posts) or Pro (unlimited) to share build progress and index key product terms early.",
      },
    ],
    checklistTitle: "Pre-launch readiness checklist",
    checklistItems: [
      "Clear H1 headline paired with early UI preview shots",
      "Email waitlist active for pre-release announcements",
      "Privacy Policy covering data safety declarations at /privacy",
      "Custom domain + automatic HTTPS active ahead of announcement day",
    ],
    faqs: [
      {
        id: "prelaunch-when",
        q: "When should I put a pre-launch page live for my mobile app?",
        a: "As soon as you have your app name, core value statement, and 2–3 prototype screenshots. Getting your URL indexed early helps Google and testers find you on launch day.",
      },
      {
        id: "prelaunch-no-store-link",
        q: "Can I publish a ShipSprint page before I have an App Store URL?",
        a: "Yes. Leave store links empty during pre-launch and keep email waitlist capture or a TestFlight invite link active until your public store listing is live.",
      },
      {
        id: "prelaunch-privacy",
        q: "Can I draft my privacy policy before finishing the app?",
        a: "Yes. Generate one in minutes inside the dashboard or try our free standalone App Privacy Policy Generator anytime.",
      },
    ],
    relatedLinks: [
      { label: "Waitlist Landing Pages", href: "/use-cases/waitlist-landing-page" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "Does My App Need a Website?", href: "/blog/does-my-app-need-a-website" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
  "product-hunt-launch": {
    slug: "product-hunt-launch",
    path: "/use-cases/product-hunt-launch",
    eyebrow: "Product Hunt Launch",
    titleTag: "Product Hunt Landing Page for Mobile Apps — ShipSprint",
    metaDescription:
      "Ship a fast Product Hunt landing page for your iOS or Android app. Put App Store badges, Google Play links, and QR codes above the fold on launch day.",
    h1: "A fast Product Hunt landing page built for app installs.",
    lead: "Product Hunt traffic arrives mostly on desktop browsers during the workday, while your app runs on phones. ShipSprint puts store badges alongside screenshots and scan-to-install QR codes right above the fold.",
    answerHeading: "Bridge Product Hunt desktop visitors to phone installs",
    answerBody:
      "Many makers link Product Hunt straight to apps.apple.com, locking out Android users and showing a sparse App Store web page. Sending visitors to your ShipSprint page displays iPhone previews alongside both App Store and Google Play buttons, desktop QR codes so readers can scan straight from their screen, plus cookieless tap tracking.",
    highlights: [
      {
        title: "Desktop QR code scan-to-install",
        body: "Product Hunt readers browsing on laptops can point their phone camera directly at your page's QR code to open the App Store or Google Play.",
      },
      {
        title: "Dual-store visibility for every visitor",
        body: "Show Apple App Store, Google Play plus TestFlight links clearly so iOS and Android makers from the Product Hunt feed both have a path.",
      },
      {
        title: "ISR edge caching handles launch spikes",
        body: "Published landing pages serve clean cached HTML behind Caddy edge routing with zero bulky third-party ad bloat slowing down initial render.",
      },
    ],
    checklistTitle: "Product Hunt launch-day setup",
    checklistItems: [
      "Outcome-focused H1 matching your Product Hunt tagline",
      "Real screenshots framed cleanly inside the hero preview",
      "Live App Store, Google Play plus QR code buttons active",
      "Cookieless tap attribution measuring Product Hunt store clicks",
    ],
    faqs: [
      {
        id: "ph-link-site-vs-store",
        q: "Should my Product Hunt launch link to my landing page or App Store directly?",
        a: "Link to your app landing page when you support both iOS and Android, run a desktop-friendly preview, or want to capture email signups alongside tracking clicks.",
      },
      {
        id: "ph-traffic-spike",
        q: "Will my ShipSprint page stay fast during a Product Hunt traffic spike?",
        a: "Yes. Pages serve lightweight HTML and compressed Next.js image variants behind Caddy edge TLS with zero ad trackers.",
      },
      {
        id: "ph-qr",
        q: "Why do QR codes matter for a Product Hunt mobile app launch?",
        a: "Most Product Hunt visitors browse on desktop computers. A scannable QR code lets them jump straight to your App Store or Google Play listing on their phone.",
      },
    ],
    relatedLinks: [
      { label: "App Launch Checklist Page", href: "/use-cases/app-launch" },
      { label: "App Downloads Landing Page", href: "/use-cases/app-downloads" },
      { label: "For Indie Developers", href: "/for/indie-makers" },
      { label: "See Flagship Layout", href: "/examples" },
    ],
  },
  "beta-testing-landing-page": {
    slug: "beta-testing-landing-page",
    path: "/use-cases/beta-testing-landing-page",
    eyebrow: "Beta Testing",
    titleTag: "Beta Testing Landing Page (TestFlight & Play) — ShipSprint",
    metaDescription:
      "Create a beta testing landing page for iOS TestFlight invites and Google Play closed testing tracks. Collect tester emails and share one stable URL.",
    h1: "Recruit iOS TestFlight and Android beta testers on one link.",
    lead: "Google Play now requires 12–20 closed-test opt-ins on new personal developer accounts, and TestFlight links need clear context. Collect testers cleanly on one beta page.",
    answerHeading: "One clean page for TestFlight public links and Android closed tests",
    answerBody:
      "Dropping a bare TestFlight URL in a forum gives potential testers zero context about what your app does or why they should install it. ShipSprint pairs your app screenshots and short feature guide with a dedicated TestFlight button, Google Play closed-testing email waitlist (to collect tester Gmail addresses in one CSV), plus required /support contact info.",
    highlights: [
      {
        title: "Collect tester Gmail addresses for Play Console",
        body: "Use ShipSprint's built-in email waitlist to gather early Android tester emails and export them directly as a CSV for your closed testing list.",
      },
      {
        title: "Native TestFlight link support",
        body: "Enable the TestFlight badge directly inside your editor alongside mobile screenshots so iOS beta testers join with one tap.",
      },
      {
        title: "Instant switch when production approves",
        body: "Once testing completes, replace the beta link with your live App Store and Google Play URLs while keeping all shared links working.",
      },
    ],
    checklistTitle: "Beta recruitment checklist",
    checklistItems: [
      "Clear explanation of what testers will test and what device OS is needed",
      "TestFlight public invite link enabled for iOS testers",
      "Email waitlist active for Google Play closed-testing Gmail invites",
      "Direct contact link on /support for crash reports and tester feedback",
    ],
    faqs: [
      {
        id: "beta-google-play-testers",
        q: "How does a landing page help with Google Play closed testing requirements?",
        a: "New personal Google Play accounts need opt-in testers before production release. A clean beta page explains your app clearly and collects tester Gmail addresses into one exportable list.",
      },
      {
        id: "beta-testflight-support",
        q: "Does ShipSprint support Apple TestFlight beta links natively?",
        a: "Yes. You can enable a TestFlight CTA button directly in the dashboard and turn it off or swap to the App Store link anytime.",
      },
      {
        id: "beta-cost",
        q: "Do I need a paid plan while running a beta test?",
        a: "No. ShipSprint Free ($0 forever) supports 1 published page on shipsprint.site, TestFlight links, and up to 100 tester email signups.",
      },
    ],
    relatedLinks: [
      { label: "Waitlist Landing Pages", href: "/use-cases/waitlist-landing-page" },
      { label: "Google Play Landing Page", href: "/google-play-landing-page" },
      { label: "iOS App Landing Page Builder", href: "/ios-app-landing-page" },
      { label: "Start Beta Page Free", href: "/signup" },
    ],
  },
  "app-downloads": {
    slug: "app-downloads",
    path: "/use-cases/app-downloads",
    eyebrow: "Conversion & Downloads",
    titleTag: "App Landing Page Built for Store Downloads — ShipSprint",
    metaDescription:
      "Drive more iOS App Store and Google Play downloads with one clean mobile landing page. Add store badges, desktop QR codes, and cookieless tap tracking.",
    h1: "One focused page built to drive app store downloads.",
    lead: "Every section on ShipSprint exists for one goal: helping visitors verify your mobile app quickly and tap through to the Apple App Store or Google Play.",
    answerHeading: "Structured around mobile download conversion",
    answerBody:
      "Multi-purpose websites scatter attention across top navigation dropdowns alongside heavy animations and slow font bundles. ShipSprint uses one flagship layout built around download intent: concise outcome headline, real phone UI framing above the fold, dual-store buttons with QR codes, plus first-party cookieless store tap analytics so you can see which referrals generate button clicks.",
    highlights: [
      {
        title: "No template distraction above the fold",
        body: "Store download buttons sit right below your core promise and alongside your live iPhone preview so mobile users do not have to hunt.",
      },
      {
        title: "First-party cookieless tap attribution",
        body: "Track every store-button tap and referrer breakdown (7-day Basic, 7/30/90-day Pro) without throwing a consent popup over your hero.",
      },
      {
        title: "Fast mobile HTML & compressed screenshots",
        body: "Server-rendered HTML alongside inline CSS, preloaded local fonts, and Next.js AVIF/WebP image resizing keep mobile paint times snappy.",
      },
    ],
    checklistTitle: "Built for mobile traffic conversion",
    checklistItems: [
      "Primary App Store and Google Play CTAs visible on first screen",
      "Real app screenshots resized cleanly for mobile viewports",
      "Desktop QR codes turning laptop visitors into mobile installs",
      "Cookieless store tap tracking with zero third-party ad bloat",
    ],
    faqs: [
      {
        id: "downloads-qr",
        q: "How do desktop visitors download my mobile app from a ShipSprint page?",
        a: "Visitors on desktop browsers see scannable QR codes alongside your App Store and Google Play links, letting them open the store straight on their phone.",
      },
      {
        id: "downloads-analytics",
        q: "Can ShipSprint measure how many visitors click my App Store or Google Play buttons?",
        a: "Yes. Paid plans track store button taps with cookieless first-party attribution (7 days on Basic at $3.99/month; 7/30/90 days with referrer and device views on Pro at $9.99/month).",
      },
      {
        id: "downloads-free",
        q: "Can I launch a download page for free first?",
        a: "Yes. ShipSprint Free is $0 forever for 1 published app page on a shipsprint.site subdomain.",
      },
    ],
    relatedLinks: [
      { label: "App Store Landing Page Builder", href: "/app-store-landing-page" },
      { label: "Google Play Landing Page Builder", href: "/google-play-landing-page" },
      { label: "Product Hunt Launch Pages", href: "/use-cases/product-hunt-launch" },
      { label: "Compare Plans & Pricing", href: "/pricing" },
    ],
  },
  "google-play-landing-page": {
    slug: "google-play-landing-page",
    path: "/google-play-landing-page",
    eyebrow: "Google Play Landing Page",
    titleTag: "Google Play Landing Page Builder for Android — ShipSprint",
    metaDescription:
      "Build a Google Play landing page for your Android app in minutes. Add Play Store download buttons, screenshots, QR codes, plus Data Safety privacy URLs.",
    h1: "Turn your Google Play link into a fast Android landing page.",
    lead: "Give your Google Play Store listing a dedicated web home with official Play badges alongside phone screenshots, desktop QR codes, and hosted Data Safety privacy links.",
    answerHeading: "Everything Google Play Console asks for on your app domain",
    answerBody:
      "Publishing or updating an app on Google Play Console requires a valid public Privacy Policy URL matching your Data Safety form plus reachable developer support details. ShipSprint maps your Google Play Store CTA and screenshot preview alongside dedicated /privacy, /terms plus /support pages on your subdomain or custom domain.",
    highlights: [
      {
        title: "Prominent Google Play Store CTA + QR code",
        body: "Paste your play.google.com store URL once to render a clear Google Play download button on phones and a scan-to-install QR code on desktop.",
      },
      {
        title: "Play Console Data Safety privacy hosting",
        body: "Generate and host a dedicated /privacy page covering Android telemetry, device permissions plus account deletion rules on your own domain.",
      },
      {
        title: "Ready for closed testing and v1.0",
        body: "Capture closed-testing Gmail signups via the built-in waitlist while testing, then flip on your public Play Store link when approved.",
      },
    ],
    checklistTitle: "Google Play Store checklist covered",
    checklistItems: [
      "Direct play.google.com badge and desktop QR code",
      "Dedicated /privacy URL for Play Console Store Listing & Data Safety",
      "Email waitlist for Google Play closed-testing tester signups",
      "Optional App Store badge side by side when iOS ships",
    ],
    faqs: [
      {
        id: "play-privacy-url",
        q: "Does Google Play Console require a website Privacy Policy URL?",
        a: "Yes. Google Play Console requires an active, publicly accessible privacy policy URL in both Store Listing and Data Safety settings. ShipSprint hosts /privacy automatically on your app domain.",
      },
      {
        id: "play-android-only",
        q: "Can I show only the Google Play badge without an Apple App Store link?",
        a: "Yes. If your app ships on Android first, add only your Google Play URL in the dashboard and no App Store link will appear until you add one.",
      },
      {
        id: "play-price",
        q: "How much does a Google Play landing page cost on ShipSprint?",
        a: "You can publish 1 Google Play app page free forever ($0) on yourapp.shipsprint.site, or attach a custom domain on Basic for $3.99/month ($35.99/year).",
      },
    ],
    relatedLinks: [
      { label: "Android App Landing Page Builder", href: "/android-app-landing-page" },
      { label: "Beta Testing Landing Pages", href: "/use-cases/beta-testing-landing-page" },
      { label: "Free App Privacy Policy Generator", href: "/tools/privacy-policy-generator" },
      { label: "App Store Landing Page Builder", href: "/app-store-landing-page" },
    ],
  },
};
