import { NextRequest } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { amount, customerEmail, productName } = await req.json();

    if (!amount || !customerEmail) {
      return Response.json({ error: "Missing amount or customerEmail" }, { status: 400 });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      metadata: {
        customerEmail,
        productName: productName || "Product",
      },
    });

    await prisma.transaction.create({
      data: {
        stripeId: paymentIntent.id,
        amount,
        status: "pending",
        customerEmail,
      },
    });

    return Response.json({ clientSecret: paymentIntent.client_secret });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Stripe error";
    return Response.json({ error: message }, { status: 500 });
  }
}
