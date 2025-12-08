import Stripe from "stripe";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export async function POST() {
  try {
    const userSession = await getServerSession(authOptions);
    if (
      !userSession ||
      !(userSession as any).dbUser?.id ||
      !userSession.user?.email
    ) {
      return NextResponse.json(
        { error: "Please sign in before starting checkout." },
        { status: 401 }
      );
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Stripe secret key not configured." },
        { status: 500 }
      );
    }

    const userId = (userSession as any).dbUser.id as string;
    const customerEmail = userSession.user.email;

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          price: process.env.STRIPE_PRICE_UNLIMITED!,
          quantity: 1,
        },
      ],
      customer_email: customerEmail,
      metadata: {
        upgradeType: "unlimited",
        userId,
      },
      success_url: `${baseUrl}/app?checkout=success&upgrade=unlimited`,
      cancel_url: `${baseUrl}/app?checkout=cancel`,
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (err) {
    console.error("Stripe checkout session error:", err);
    return NextResponse.json(
      { error: "Failed to create checkout session." },
      { status: 500 }
    );
  }
}
