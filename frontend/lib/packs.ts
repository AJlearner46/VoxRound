/** Credit packs. Prices are PLACEHOLDERS until a PaymentProvider is wired (see lib/payments.ts). */
export type Pack = { id: "starter" | "pro" | "power"; name: string; credits: number; priceInr: number; blurb: string; popular?: boolean };

export const PACKS: Pack[] = [
  { id: "starter", name: "Starter", credits: 60, priceInr: 499, blurb: "A few focused sessions to find your gaps." },
  { id: "pro", name: "Pro", credits: 200, priceInr: 1499, blurb: "Regular practice for an active job search.", popular: true },
  { id: "power", name: "Power", credits: 500, priceInr: 3299, blurb: "Daily drills across roles and interview types." },
];

export const CREDIT_RULE = "1 credit = 1 interview minute. Analysis is included. Unused minutes are never charged, and a session that fails on our side is free.";
