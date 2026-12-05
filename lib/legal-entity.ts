/**
 * Single source of truth for ShipSprint's own legal identity.
 *
 * The imprint, privacy policy, terms, footer, and signup links all render from
 * these values so a contact address or governing-law change cannot drift
 * between pages. Customer-site legal templates are separate (lib/legal-pages.ts):
 * those describe the *customer's* app, never ShipSprint.
 *
 * Facts recorded here, and why:
 * - Operator is an individual developer (sole proprietor). There is no
 *   registered company, so no company number is claimed.
 * - No VAT/GST number is published: registration is not held.
 * - Postal address is country-only by the operator's choice. A full address is
 *   added here (and appears on every page) once one is registered for
 *   publication; the email contacts below are the legal contact point.
 * - Governing law is India, the operator's jurisdiction. EU/UK consumer rights
 *   are expressly preserved in the terms and are not affected by that choice.
 */

export const LEGAL_ENTITY = {
  brand: "ShipSprint",
  operatorName: "Jatin Chaurasiya",
  tradingName: "ShipSprint Operations",
  entityDescription:
    "an independent developer (sole proprietor) trading as ShipSprint Operations",
  country: "India",
  postalAddress: "India",
  website: "https://shipsprint.site",
  supportEmail: "support@shipsprint.site",
  legalEmail: "legal@shipsprint.site",
  privacyEmail: "legal@shipsprint.site",
  dmcaAgentEmail: "legal@shipsprint.site",
  merchantOfRecord: "Dodo Payments Inc.",
  governingCountry: "India",
  effectiveDate: "1 October 2026",
  lastUpdated: "5 December 2026",
} as const;

export const CONTACT_MAILTO = {
  support: `mailto:${LEGAL_ENTITY.supportEmail}`,
  legal: `mailto:${LEGAL_ENTITY.legalEmail}`,
  privacy: `mailto:${LEGAL_ENTITY.privacyEmail}`,
  dmca: `mailto:${LEGAL_ENTITY.dmcaAgentEmail}`,
} as const;
