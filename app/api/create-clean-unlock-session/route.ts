import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2024-06-20",
});

export async function POST(req: Request) {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Stripe secret key not configured." },
        { status: 500 }
      );
    }

    const priceId = process.env.STRIPE_PRICE_CLEAN_UNLOCK;
    if (!priceId) {
      return NextResponse.json(
        { error: "Stripe price for clean unlock not configured." },
        { status: 500 }
      );
    }

    const { resumeId } = await req.json();

    if (!resumeId || typeof resumeId !== "string") {
      return NextResponse.json(
        { error: "resumeId is required." },
        { status: 400 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/app?cleanUnlock=success&resumeId=${encodeURIComponent(
        resumeId
      )}`,
      cancel_url: `${baseUrl}/app?cleanUnlock=cancel`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe clean unlock session error:", err);
    return NextResponse.json(
      { error: "Failed to create clean unlock session." },
      { status: 500 }
    );
  }
}
