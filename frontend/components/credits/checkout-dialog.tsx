"use client";
import * as React from "react";
import { Bell, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MonoNumber } from "@/components/primitives/mono-number";
import { VoiceOrb } from "@/components/primitives/voice-orb";
import { useAuth } from "@/lib/auth";
import { useCredits } from "@/lib/credits";
import { getPaymentProvider } from "@/lib/payments";
import type { Pack } from "@/lib/packs";

type Phase = { kind: "review" } | { kind: "busy" } | { kind: "unavailable" } | { kind: "error"; message: string };

/** Checkout modal. It only talks to the PaymentProvider interface, so a real gateway needs no UI change. */
export function CheckoutDialog({ pack, onOpenChange }: { pack: Pack | null; onOpenChange: (open: boolean) => void }) {
  const { user } = useAuth();
  const { refresh } = useCredits();
  const [phase, setPhase] = React.useState<Phase>({ kind: "review" });

  function close(open: boolean) {
    onOpenChange(open);
    if (!open) setPhase({ kind: "review" });
  }

  async function pay() {
    if (!pack || !user) return;
    setPhase({ kind: "busy" });
    try {
      const res = await getPaymentProvider().createCheckout(pack, user);
      switch (res.status) {
        case "unavailable":
          setPhase({ kind: "unavailable" });
          break;
        case "redirect":
          window.location.assign(res.url);
          break;
        case "success":
          await refresh();
          toast.success(`${res.credits} credits added`);
          close(false);
          break;
        case "error":
          setPhase({ kind: "error", message: res.message });
          break;
      }
    } catch (e) {
      setPhase({ kind: "error", message: e instanceof Error ? e.message : "Checkout failed. Try again." });
    }
  }

  return (
    <Dialog open={pack !== null} onOpenChange={close}>
      <DialogContent>
        {pack && phase.kind === "unavailable" ? (
          <>
            <div className="flex flex-col items-center gap-5 pt-2 text-center">
              <VoiceOrb state="idle" size={80} label="" />
              <DialogHeader className="items-center pr-0">
                <DialogTitle>Payments coming soon</DialogTitle>
                <DialogDescription>
                  We&apos;re finishing checkout. Your {pack.name} pack will be available shortly, and your free credits keep working in the meantime.
                </DialogDescription>
              </DialogHeader>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => close(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  toast.success("Noted. We'll let you know when payments open.");
                  close(false);
                }}
              >
                <Bell aria-hidden />
                Notify me
              </Button>
            </DialogFooter>
          </>
        ) : (
          pack && (
            <>
              <DialogHeader>
                <DialogTitle>Buy {pack.name} pack</DialogTitle>
                <DialogDescription>Credits never expire. 1 credit = 1 interview minute.</DialogDescription>
              </DialogHeader>
              <dl className="flex flex-col gap-3 rounded-control border border-border bg-white/[0.02] p-4 text-[14px]">
                <div className="flex items-center justify-between">
                  <dt className="text-fg-2">Credits</dt>
                  <dd>
                    <MonoNumber value={pack.credits} className="text-fg" />
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="text-fg-2">Total</dt>
                  <dd>
                    <MonoNumber value={pack.priceInr} prefix="₹" className="text-[18px] text-fg" />
                  </dd>
                </div>
              </dl>
              {phase.kind === "error" && (
                <p role="alert" className="text-[13px] text-danger">
                  {phase.message}
                </p>
              )}
              <DialogFooter>
                <Button variant="ghost" onClick={() => close(false)}>
                  Cancel
                </Button>
                <Button onClick={pay} loading={phase.kind === "busy"}>
                  <CreditCard aria-hidden />
                  Continue to payment
                </Button>
              </DialogFooter>
            </>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
