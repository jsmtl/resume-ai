import { NextRequest } from "next/server";
import Stripe from "stripe";
import { supabaseAdmin } from "@/lib/supabase";
import { unlockResume } from "@/lib/db/unlocks";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return new Response("Missing Stripe signature", { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log("✅ Checkout completed:", session.id);

        const metadata = session.metadata || {};
        const upgradeType = metadata.upgradeType;

        if (upgradeType === "unlimited") {
          const userId = metadata.userId;
          if (userId) {
            const { error } = await supabaseAdmin
              .from("users")
              .update({
                plan: "unlimited",
                unlimited_active: true,
                pro_lifetime: false,
              })
              .eq("id", userId);
            if (error) {
              console.error("Failed to update user to unlimited:", error);
            }
          }
        } else if (upgradeType === "clean_unlock") {
          const userId = metadata.userId;
          const resumeHash = metadata.resumeHash;
          if (userId && resumeHash) {
            try {
              await unlockResume(userId, resumeHash);
            } catch (err) {
              console.error("Failed to unlock resume:", err);
            }
          }
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        console.log("❌ Subscription canceled:", subscription.id);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        console.log("⚠️ Payment failed:", invoice.id);
        break;
      }

      default:
        console.log("Unhandled event type:", event.type);
    }

    return new Response("Webhook received", { status: 200 });
  } catch (err) {
    console.error("Webhook handler error:", err);
    return new Response("Webhook handler failed", { status: 500 });
  }
}
