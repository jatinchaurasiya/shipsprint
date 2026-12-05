import { FREE_EMAIL_CAP } from "@/lib/plans";

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface FaqCategory {
  id: string;
  title: string;
  description: string;
  items: FaqItem[];
}

export const HOME_FAQS: FaqItem[] = [
  {
    id: "what-is-shipsprint",
    q: "What is ShipSprint?",
    a: "ShipSprint is a no-code app landing page builder for indie iOS and Android developers. You enter your app name, paste your App Store and Google Play links, upload screenshots and your app icon, and publish on a shipsprint.site subdomain or your own domain without writing frontend code.",
  },
  {
    id: "cost",
    q: "How much does an app landing page cost on ShipSprint?",
    a: "The Free plan is $0 forever for 1 published landing page on a shipsprint.site subdomain. Paid plans start with Basic at $3.99/month (or $35.99/year) for 3 landing pages, a custom domain with automatic SSL, and 7-day analytics, or Pro for up to 10 pages and unlimited blog pages. All prices are in USD.",
  },
  {
    id: "ios-and-android",
    q: "Does ShipSprint work for both iOS (App Store) and Android (Google Play)?",
    a: "Yes. Every ShipSprint landing page supports Apple App Store links, Google Play Store links, and TestFlight beta links with official badges and QR codes. You can publish with one store link today and add the second store later without changing the layout.",
  },
  {
    id: "custom-domain",
    q: "Can I connect my own custom domain with automatic SSL?",
    a: "Yes. On Basic and Pro plans, you can connect any domain such as myapp.com. ShipSprint provisions and renews Let's Encrypt TLS certificates automatically at the Caddy edge so visitors reach your page over HTTPS with zero manual server setup.",
  },
  {
    id: "privacy-policy-requirement",
    q: "Do Apple and Google require a privacy policy URL for mobile apps?",
    a: "Yes. Both Apple App Store Connect and Google Play Console require a publicly reachable privacy policy URL before you can submit or update an app. Paid ShipSprint plans include built-in privacy policy and terms generators hosted on your app domain so your store compliance links live alongside your product page.",
  },
  {
    id: "vs-carrd-framer",
    q: "How is ShipSprint different from Carrd or Framer for app landing pages?",
    a: "General site builders start from a blank canvas where you assemble device frames, store badges, legal pages, and tracking yourself. ShipSprint uses one flagship layout built around mobile app installs, with native store buttons, cookieless tap tracking, and automatic SSL already wired in.",
  },
];

export const PRICING_FAQS: FaqItem[] = [
  {
    id: "pricing-free-forever",
    q: "What is included in the Free plan?",
    a: `The Free plan costs $0 forever and gives you 1 published landing page on a yourapp.shipsprint.site subdomain. It includes App Store and Google Play store links, screenshots, and an email waitlist capped at ${FREE_EMAIL_CAP} signups, with a small ShipSprint footer badge and no credit card required.`,
  },
  {
    id: "pricing-basic-vs-pro",
    q: "What is the difference between Basic and Pro?",
    a: "Basic ($3.99/month or $35.99/year) removes ShipSprint branding and includes up to 3 landing pages, custom domains with automatic SSL, 10 blog pages per site, unlimited email subscribers, and 7-day analytics. Pro ($9.99/month or $97.99/year) raises the limit to 10 landing pages, unlimited blog pages, full 7/30/90-day analytics with referrer and device breakdowns, and AI search discoverability (/llms.txt and Schema.org markup).",
  },
  {
    id: "pricing-billing-mor",
    q: "Who processes payments and handles taxes?",
    a: "Payments and invoices are handled by our Merchant of Record, Dodo Payments Inc., which also collects applicable sales tax or VAT. ShipSprint never receives or stores your payment card details. All subscription prices are billed in USD.",
  },
  {
    id: "pricing-yearly-savings",
    q: "Can I switch between monthly and yearly billing or cancel anytime?",
    a: "Yes. Annual billing saves you money compared to paying monthly on both Basic and Pro. You can upgrade, switch billing periods, or cancel your subscription anytime from the Billing section inside your dashboard.",
  },
];

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "pricing",
    title: "Pricing, Free Plan & Billing",
    description:
      "Clear USD pricing, what stays free forever, and how subscriptions are billed.",
    items: [HOME_FAQS[1]!, ...PRICING_FAQS],
  },
  {
    id: "layout",
    title: "The Flagship Layout & Customization",
    description:
      "How ShipSprint's single conversion-focused layout works and what you can customize.",
    items: [
      HOME_FAQS[0]!,
      {
        id: "why-one-template",
        q: "Does ShipSprint have multiple templates or one flagship layout?",
        a: "ShipSprint intentionally gives every app the same flagship landing page layout — the same structure used on shipsprint.site. Rather than spending hours picking between generic themes, you customize your app icon, hero copy, accent colors, screenshots, features, store links, and optional blog or legal pages inside a layout already tuned for mobile conversions.",
      },
      {
        id: "what-should-include",
        q: "What should a mobile app landing page include?",
        a: "A strong app landing page puts four items above the fold: a clear headline stating what the app does, a short supporting sentence, direct App Store and Google Play buttons, and real app screenshots inside a phone frame. Below the fold, include core features, an email waitlist or newsletter box if needed, and links to your privacy policy and support pages.",
      },
      HOME_FAQS[5]!,
    ],
  },
  {
    id: "stores-and-legal",
    title: "App Store, Google Play & Legal Links",
    description:
      "Everything needed for App Store Connect and Google Play Console submissions.",
    items: [
      HOME_FAQS[2]!,
      {
        id: "separate-ios-android",
        q: "Do I need separate landing pages for iOS and Android?",
        a: "No. One ShipSprint page handles both iOS and Android visitors cleanly by showing both the Apple App Store and Google Play badges side by side, plus optional TestFlight links. You only need one URL to share on social posts, Product Hunt, and QR codes.",
      },
      HOME_FAQS[4]!,
      {
        id: "support-and-terms-urls",
        q: "Can ShipSprint host my support and terms pages too?",
        a: "Yes. Alongside your main product page, ShipSprint includes built-in Privacy Policy, Terms of Service, and Support pages mapped to /privacy, /terms, and /support on your subdomain or custom domain. You can edit the generated text anytime in the dashboard.",
      },
    ],
  },
  {
    id: "domains-and-analytics",
    title: "Domains, SSL & Cookieless Analytics",
    description:
      "How custom domains, HTTPS certificates, and store tap analytics work.",
    items: [
      HOME_FAQS[3]!,
      {
        id: "cookieless-tracking",
        q: "How does store tap tracking work without cookies?",
        a: "When a visitor loads your published ShipSprint page or clicks your App Store or Google Play button, ShipSprint records aggregate page views and outbound store taps first-party without setting tracking cookies or requiring an intrusive cookie banner on your app landing page.",
      },
      {
        id: "ai-search-discovery",
        q: "What does AI Search & LLM Discoverability include on Pro?",
        a: "Pro plans let you publish a custom /llms.txt file and Schema.org SoftwareApplication JSON-LD structured data on your app domain, alongside XML image sitemaps plus separate allow or disallow rules for AI search crawlers (OAI-SearchBot, PerplexityBot) and training bots (GPTBot).",
      },
    ],
  },
];
