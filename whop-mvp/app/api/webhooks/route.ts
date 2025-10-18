import { headers } from "next/headers";
import { NextRequest } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const sig = (await headers()).get("stripe-signature");
  if (!sig) return new Response("Missing stripe-signature header", { status: 400 });

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return new Response("Webhook secret not configured", { status: 500 });

  let event: Stripe.Event;
  try {
    const body = await req.text();
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Invalid payload";
    return new Response(`Webhook Error: ${message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await prisma.transaction.upsert({
          where: { stripeId: pi.id },
          create: {
            stripeId: pi.id,
            amount: pi.amount_received ?? pi.amount,
            status: "success",
            customerEmail: (pi.metadata?.customerEmail as string) || "unknown@example.com",
          },
          update: {
            status: "success",
            amount: pi.amount_received ?? pi.amount,
          },
        });
        break;
      }

      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const email = (pi.metadata?.customerEmail as string) || "unknown@example.com";

        const existing = await prisma.transaction.findUnique({ where: { stripeId: pi.id } });
        const nextRetryDate = (() => {
          const base = new Date();
          base.setDate(base.getDate() + 2);
          return base;
        })();

        if (!existing) {
          await prisma.transaction.create({
            data: {
              stripeId: pi.id,
              amount: pi.amount,
              status: "failed",
              customerEmail: email,
              retryCount: 0,
              nextRetryAt: nextRetryDate,
            },
          });
        } else {
          await prisma.transaction.update({
            where: { id: existing.id },
            data: { status: "failed", nextRetryAt: nextRetryDate },
          });
        }

        break;
      }

      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute;
        const transactionStripeId = dispute.payment_intent as string | null;

        // Try to map to our Transaction
        let transactionId: string | null = null;
        if (transactionStripeId) {
          const t = await prisma.transaction.findUnique({ where: { stripeId: transactionStripeId } });
          if (t) transactionId = t.id;
        }

        await prisma.chargeback.create({
          data: {
            stripeDisputeId: dispute.id,
            transactionId: transactionId ?? transactionStripeId ?? "unknown",
            amount: dispute.amount,
            status: "open",
          },
        });
        break;
      }

      case "payout.created": {
        const payout = event.data.object as Stripe.Payout;
        await prisma.payout.create({
          data: {
            amount: payout.amount,
            expectedDate: new Date((payout.arrival_date ?? payout.created) * 1000),
            status: payout.status === "paid" ? "paid" : "pending",
          },
        });
        break;
      }

      default:
        // ignore other events
        break;
    }

    return new Response("ok", { status: 200 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return new Response(`Webhook handler failed: ${message}`, { status: 500 });
  }
}
