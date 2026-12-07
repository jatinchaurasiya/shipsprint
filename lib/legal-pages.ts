/* Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V5 */
import type { SitePage } from "@/types/database";

export interface PrivacyPolicyOptions {
  platform?: "both" | "ios" | "android";
  collectAccount?: boolean;
  collectAnalytics?: boolean;
  pushNotifications?: boolean;
  mediaAccess?: boolean;
  inAppPurchases?: boolean;
  gdprCompliant?: boolean;
  supportUrl?: string;
}

function sanitizeHttpUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function generatePrivacyPolicy(
  appName: string,
  contactEmail: string = "support@example.com",
  options: PrivacyPolicyOptions = {}
): string {
  const {
    platform = "both",
    collectAccount = true,
    collectAnalytics = true,
    pushNotifications = true,
    mediaAccess = true,
    inAppPurchases = true,
    gdprCompliant = true,
    supportUrl,
  } = options;

  const cleanSupportUrl = sanitizeHttpUrl(supportUrl);
  const date = new Date().toISOString().split("T")[0];
  const storeText =
    platform === "ios"
      ? "Apple App Store"
      : platform === "android"
        ? "Google Play Store"
        : "Apple App Store and Google Play";

  const infoBullets: string[] = [];
  if (collectAccount) {
    infoBullets.push(
      "- **Account Information:** If you create an account, we may collect your email address, display name, and authentication credentials."
    );
  }
  if (collectAnalytics) {
    infoBullets.push(
      `- **Usage & Diagnostics Data:** In accordance with ${storeText} guidelines, we collect anonymized telemetry data (such as app launch times, crash logs, and session durations) to identify bugs and fix performance issues.`
    );
  }
  if (pushNotifications) {
    infoBullets.push(
      "- **Device Information:** Device model, operating system version, and device tokens needed to deliver push notifications."
    );
  }
  if (infoBullets.length === 0) {
    infoBullets.push(
      "- **Minimal Local Storage:** This application is designed to run on-device without collecting personal user accounts or behavioral analytics."
    );
  }

  const permissionBullets: string[] = [];
  if (pushNotifications) {
    permissionBullets.push(
      "- **Notifications:** To deliver transactional updates and service alerts. You can turn off notifications at any time in device settings."
    );
  }
  if (mediaAccess) {
    permissionBullets.push(
      "- **Photos / Storage:** Only requested when you explicitly choose to upload images or export content within the app."
    );
  }

  const providerBullets: string[] = [];
  if (collectAccount) {
    providerBullets.push("- Cloud storage and backend authentication");
  }
  if (collectAnalytics) {
    providerBullets.push("- Crash reporting and performance monitoring");
  }
  if (inAppPurchases) {
    providerBullets.push(`- In-App Purchase and subscription management via ${storeText}`);
  }
  if (providerBullets.length === 0) {
    providerBullets.push("- Platform hosting and store distribution infrastructure");
  }

  const deletionSection = collectAccount
    ? `In accordance with ${
        platform === "android"
          ? "Google Play policy"
          : platform === "ios"
            ? "Apple App Store Review Guideline 5.1.1(v)"
            : "Apple App Store Review Guideline 5.1.1(v) and Google Play policy"
      }:
- You have the right to request the deletion of your account and all associated personal data at any time.
- To initiate account deletion, open the in-app account settings${cleanSupportUrl ? `, visit our support page at [${cleanSupportUrl}](${cleanSupportUrl}),` : ""} or email [${contactEmail}](mailto:${contactEmail}). Verified deletion requests are completed within 30 days.`
    : `Because ${appName} does not require user accounts, you can clear local app data directly by deleting the application from your device.${cleanSupportUrl ? ` For support, visit [${cleanSupportUrl}](${cleanSupportUrl}) or email` : " For any privacy questions, email"} [${contactEmail}](mailto:${contactEmail}).`;

  let sectionNum = 0;
  const heading = (title: string) => `### ${++sectionNum}. ${title}`;

  const sections: string[] = [
    `${heading("Information We Collect")}

We only collect information needed to run and maintain ${appName}:

${infoBullets.join("\n")}`,
  ];

  if (permissionBullets.length > 0) {
    sections.push(`${heading("Device Permissions")}

Depending on how you use ${appName}, the app may request access to:
${permissionBullets.join("\n")}`);
  }

  sections.push(`${heading("Third-Party Service Providers")}

We may rely on trusted service providers to operate core app features:
${providerBullets.join("\n")}

These providers access data only to perform tasks on our behalf and may not sell or repurpose it.`);

  sections.push(`${heading("Data Retention & Account Deletion")}

${deletionSection}`);

  if (gdprCompliant) {
    sections.push(`${heading("GDPR & Regional Privacy Rights (EEA / UK)")}

If you live in the European Economic Area (EEA) or the United Kingdom, we process personal data only under valid legal bases:
- **Contract performance:** Delivering the app features, account access, or subscriptions you request.
- **Consent:** Optional features such as push notifications or media access, which you may revoke at any time in device settings.
- **Legitimate interests:** Keeping ${appName} secure, preventing abuse, and fixing crash reports.

Under GDPR and UK GDPR, you can request access to, correction of, export (portability) of, restriction of, or erasure of your personal data by emailing [${contactEmail}](mailto:${contactEmail}). We respond to verified requests within 30 days.`);
  }

  sections.push(`${heading("Children's Privacy")}

${appName} does not knowingly collect personally identifiable information from children under the age of 13 (or the minimum digital consent age in your jurisdiction). If you believe a child has submitted personal data, contact us so we can remove it.`);

  sections.push(`${heading("Contact Us")}

If you have questions about this Privacy Policy or your data rights, contact us at:  
- **Email:** [${contactEmail}](mailto:${contactEmail})${cleanSupportUrl ? `\n- **App Support URL:** [${cleanSupportUrl}](${cleanSupportUrl})` : ""}`);

  return `# Privacy Policy for ${appName}

**Effective Date:** ${date}  
**Last Updated:** ${date}

This Privacy Policy explains how **${appName}** collects and protects information when you download or use our mobile application and related support pages.

---

${sections.join("\n\n")}
`;
}

export function generateTermsOfService(
  appName: string,
  contactEmail: string = "support@example.com"
): string {
  const date = new Date().toISOString().split("T")[0];
  return `# Terms of Service for ${appName}

**Effective Date:** ${date}

Please read these Terms of Service ("Terms") carefully before using the **${appName}** mobile application operated by our team.

---

### 1. Agreement to Terms

By downloading, installing, or accessing ${appName}, you agree to be bound by these Terms. If you disagree with any part of the terms, you must not access the application.

### 2. End User License Agreement (EULA)

We grant you a non-exclusive, non-transferable, revocable license to use ${appName} strictly in accordance with these Terms and applicable App Store or Google Play Terms of Service. This license is for your personal, non-commercial use unless explicitly agreed otherwise.

### 3. Subscriptions and In-App Purchases

- **Billing:** If you choose to purchase an optional subscription or in-app purchase within ${appName}, payment is charged to your Apple ID or Google Play Account at confirmation of purchase.
- **Auto-Renewal:** Subscriptions automatically renew unless auto-renew is turned off at least 24 hours before the end of the current billing cycle.
- **Management:** You can manage or cancel your subscription at any time through your Apple ID Account Settings or Google Play Subscriptions center. Refunds are handled directly in accordance with Apple and Google standard refund policies.

### 4. Acceptable Use

You agree not to:
- Reverse engineer, decompile, or disassemble the application.
- Use the service for any illegal purpose or in violation of any local, state, national, or international law.
- Interfere with or disrupt the security features or integrity of our servers and networks.

### 5. Disclaimer of Warranties & Limitation of Liability

${appName} is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind. In no event shall the developers or contributors of ${appName} be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of the application.

### 6. Contact Information

For questions regarding these Terms of Service, please reach out to:  
📧 **[${contactEmail}](mailto:${contactEmail})**
`;
}

export function generateSupportPage(
  appName: string,
  contactEmail: string = "support@example.com"
): string {
  return `# Support & Help Center for ${appName}

Need help with **${appName}**? We're here to assist you.

---

### Quick Assistance

- 📧 **Direct Email Support:** [${contactEmail}](mailto:${contactEmail})
- ⏱️ **Average Response Time:** Under 24 hours on business days
- 📱 **App Store Support Guideline §1.5:** Functional contact link for all active users

---

### Frequently Asked Questions

#### How do I restore my purchase or subscription?
Open ${appName} on your mobile device, navigate to **Settings > Subscription**, and tap **"Restore Purchases"**. Ensure you are signed in with the same Apple ID or Google Account used for the original purchase.

#### How do I cancel my subscription?
Subscriptions are managed directly by Apple or Google:
- **iOS:** Open device **Settings > [Your Name] > Subscriptions > ${appName} > Cancel Subscription**.
- **Android:** Open **Google Play Store > Profile > Payments & Subscriptions > Subscriptions > ${appName} > Cancel**.

#### How do I request account deletion?
We respect your privacy. You can initiate account and data deletion directly within the app under **Settings > Privacy > Delete Account**, or email us at [${contactEmail}](mailto:${contactEmail}) with the subject line *"Account Deletion Request"*.

#### The app crashed or isn't behaving as expected. What should I do?
1. Ensure you have updated to the latest version of ${appName} from the App Store or Google Play.
2. Force quit the application and relaunch it.
3. If the problem persists, please email [${contactEmail}](mailto:${contactEmail}) with your device model, OS version, and a brief description of the issue.

---

### Submit a Support Ticket

Send your inquiries, bug reports, and feature requests directly to:  
📧 **[${contactEmail}](mailto:${contactEmail})**
`;
}

export function getDefaultSitePages(
  appName: string,
  contactEmail: string = "support@example.com"
): SitePage[] {
  const now = new Date().toISOString();
  return [
    {
      id: "page-home",
      slug: "",
      title: "Home",
      nav_label: "Home",
      show_in_nav: false,
      show_in_footer: false,
      page_type: "home",
      is_system: true,
      is_published: true,
      content_markdown: "",
      updated_at: now,
    },
    {
      id: "page-privacy",
      slug: "privacy",
      title: "Privacy Policy",
      nav_label: "Privacy",
      show_in_nav: true,
      show_in_footer: true,
      page_type: "privacy",
      is_system: true,
      is_published: true,
      content_markdown: generatePrivacyPolicy(appName, contactEmail),
      meta_title: `Privacy Policy - ${appName}`,
      meta_description: `Official Privacy Policy and data safety disclosures for the ${appName} mobile application.`,
      updated_at: now,
    },
    {
      id: "page-terms",
      slug: "terms",
      title: "Terms of Service",
      nav_label: "Terms",
      show_in_nav: true,
      show_in_footer: true,
      page_type: "terms",
      is_system: true,
      is_published: true,
      content_markdown: generateTermsOfService(appName, contactEmail),
      meta_title: `Terms of Service - ${appName}`,
      meta_description: `End User License Agreement (EULA) and Terms of Service for ${appName}.`,
      updated_at: now,
    },
    {
      id: "page-support",
      slug: "support",
      title: "Support & Contact",
      nav_label: "Support",
      show_in_nav: true,
      show_in_footer: true,
      page_type: "support",
      is_system: true,
      is_published: true,
      content_markdown: generateSupportPage(appName, contactEmail),
      meta_title: `Support & Help Center - ${appName}`,
      meta_description: `Get assistance, read troubleshooting FAQs, or contact support for ${appName}.`,
      updated_at: now,
    },
  ];
}
