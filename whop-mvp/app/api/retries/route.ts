import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

function scheduleNextRetry(currentCount: number): Date {
  const now = new Date();
  const scheduleDays = [2, 4, 7];
  const offset = scheduleDays[Math.min(currentCount, scheduleDays.length - 1)];
  now.setDate(now.getDate() + offset);
  return now;
}

export async function POST() {
  // This endpoint simulates a cron/job to retry failed payments.
  try {
    const due = await prisma.transaction.findMany({
      where: {
        status: "failed",
        OR: [
          { nextRetryAt: { lte: new Date() } },
          { nextRetryAt: null },
        ],
        retryCount: { lt: 3 },
      },
      take: 10,
    });

    let recovered = 0;

    for (const tx of due) {
      try {
        // Attempt to re-confirm the PaymentIntent
        const pi = await stripe.paymentIntents.retrieve(tx.stripeId);
        if (pi.status === "requires_payment_method") {
          // Unable to auto-retry without a payment method; schedule next retry
          await prisma.transaction.update({
            where: { id: tx.id },
            data: { retryCount: { increment: 1 }, nextRetryAt: scheduleNextRetry(tx.retryCount) },
          });
          continue;
        }

        // If Stripe already retried and succeeded, mark recovered
        if (pi.status === "succeeded") {
          await prisma.transaction.update({ where: { id: tx.id }, data: { status: "recovered" } });
          recovered += pi.amount_received ?? pi.amount ?? 0;
          continue;
        }

        // Otherwise, schedule next retry window
        await prisma.transaction.update({
          where: { id: tx.id },
          data: { retryCount: { increment: 1 }, nextRetryAt: scheduleNextRetry(tx.retryCount) },
        });
      } catch {
        await prisma.transaction.update({
          where: { id: tx.id },
          data: { retryCount: { increment: 1 }, nextRetryAt: scheduleNextRetry(tx.retryCount) },
        });
      }
    }

    return Response.json({ recovered });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Retry executor failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
