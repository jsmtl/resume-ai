import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2024-06-20",
});

type CleanUnlockBody = {
  resumeHash: string;
};

export async function POST(req: NextRequest) {
  try {
    const userSession = await getServerSession(authOptions);
    if (
      !userSession ||
      !(userSession as any).dbUser?.id ||
      !userSession.user?.email
    ) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Please sign in before starting checkout." },
        { status: 401 }
      );
    }

    const priceId = process.env.STRIPE_PRICE_CLEAN_UNLOCK;
    if (!priceId) {
      console.error(
        "[clean-unlock] Missing STRIPE_PRICE_CLEAN_UNLOCK environment variable"
      );
      return NextResponse.json(
        {
          error: "ConfigError",
          message:
            "Clean Unlock price is not configured. Please set STRIPE_PRICE_CLEAN_UNLOCK.",
        },
        { status: 500 }
      );
    }

    let body: CleanUnlockBody;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "BadRequest", message: "Invalid JSON body" },
        { status: 400 }
      );
    }

    if (!body.resumeHash) {
      return NextResponse.json(
        { error: "BadRequest", message: "Missing resumeHash" },
        { status: 400 }
      );
    }

    const resumeHash = body.resumeHash;

    const userId = (userSession as any).dbUser.id as string;
    const customerEmail = userSession.user.email;

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      customer_email: customerEmail,
      metadata: {
        upgradeType: "clean_unlock",
        userId,
        resumeHash,
      },
      success_url: `${baseUrl}/app?checkout=success&upgrade=clean_unlock&resumeHash=${encodeURIComponent(
        resumeHash
      )}`,
      cancel_url: `${baseUrl}/app?checkout=cancel`,
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("[clean-unlock] Unexpected error", error);
    return NextResponse.json(
      {
        error: "InternalError",
        message:
          "Something went wrong starting the Clean Unlock checkout. Please check your Stripe price and try again.",
      },
      { status: 500 }
    );
  }
}
