/**
 * Payments sit behind a PaymentProvider so the checkout UI never changes when a real gateway is plugged in.
 *
 * To go live: implement the interface, register it in `getPaymentProvider()`. The UI handles every
 * CheckoutResult already (redirect to a hosted page, instant success, an error message, or "unavailable").
 * Crediting the account must happen server-side from the gateway webhook (ledger reason `purchase:<pack>`),
 * never from the client.
 */
import type { Pack } from "./packs";
import type { User } from "./types";

export type CheckoutResult =
  /** No gateway configured yet: the modal shows "Payments coming soon". */
  | { status: "unavailable" }
  /** Send the browser to a hosted checkout page (Stripe Checkout, Razorpay payment link). */
  | { status: "redirect"; url: string }
  /** Paid inline (e.g. Razorpay modal handler). The UI refreshes the balance. */
  | { status: "success"; credits: number }
  | { status: "error"; message: string };

export interface PaymentProvider {
  id: string;
  label: string;
  createCheckout(pack: Pack, user: User): Promise<CheckoutResult>;
}

/** Placeholder until a gateway is wired. */
export class ComingSoonProvider implements PaymentProvider {
  id = "coming-soon";
  label = "Payments";
  async createCheckout(): Promise<CheckoutResult> {
    return { status: "unavailable" };
  }
}

// TODO(razorpay): class RazorpayProvider implements PaymentProvider
//   createCheckout -> POST /payments/razorpay/order {pack_id} (new backend endpoint, creates an order and
//   returns {order_id, key_id}); open Razorpay Checkout with it; on handler success return {status:"success"}.
//   Credits are granted by the webhook (ledger reason `purchase:<pack.id>`), then CreditsProvider.refresh().
// TODO(stripe): class StripeProvider implements PaymentProvider
//   createCheckout -> POST /payments/stripe/session {pack_id} -> {url}; return {status:"redirect", url}.

/** Registry. Swap the return value (or key off an env flag) when a real provider exists. */
export function getPaymentProvider(): PaymentProvider {
  // TODO(razorpay) / TODO(stripe): return the configured provider here, e.g. via NEXT_PUBLIC_PAYMENT_PROVIDER.
  return new ComingSoonProvider();
}
