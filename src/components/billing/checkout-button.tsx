"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { PaidPlanId } from "@/config/plans";
import { api, errorMessage } from "@/lib/api-client";

interface StartResponse {
  reference: string;
  keyId: string;
  description: string;
  plan: PaidPlanId;
}

interface CheckoutResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_signature: string;
}

interface CheckoutOptions {
  key: string;
  subscription_id?: string;
  order_id?: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  handler: (response: CheckoutResponse) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => { open(): void };
  }
}

let checkoutScript: Promise<void> | null = null;

/** Razorpay's payment window. Loaded only when someone actually presses the button. */
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  checkoutScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      checkoutScript = null;
      reject(new Error("The payment window could not load. Check your connection and try again."));
    };
    document.head.append(script);
  });
  return checkoutScript;
}

interface CheckoutButtonProps {
  plan: PaidPlanId;
  name: string;
  email: string;
  children: ReactNode;
  className?: string;
}

export function CheckoutButton({ plan, name, email, children, className }: CheckoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function start() {
    setPending(true);
    try {
      const started = await api<StartResponse>("/api/billing/checkout", { body: { plan } });
      await loadCheckout();
      const checkout = new window.Razorpay!({
        key: started.keyId,
        ...(started.reference.startsWith("sub_")
          ? { subscription_id: started.reference }
          : { order_id: started.reference }),
        name: "Resumio",
        description: started.description,
        prefill: { name, email },
        theme: { color: "#3157D5" },
        handler: (response) => {
          void (async () => {
            try {
              await api("/api/billing/confirm", { body: response });
              toast(
                plan === "pro"
                  ? "Pro is active. Your limits have been raised."
                  : "Lifetime is active. Thank you!",
              );
              router.refresh();
            } catch (error) {
              toast(errorMessage(error), "danger");
            } finally {
              setPending(false);
            }
          })();
        },
        modal: { ondismiss: () => setPending(false) },
      });
      checkout.open();
    } catch (error) {
      setPending(false);
      toast(errorMessage(error), "danger");
    }
  }

  return (
    <Button onClick={() => void start()} pending={pending} className={className}>
      {children}
    </Button>
  );
}
