import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function GET() {
  try {
    const balance = await stripe.balance.retrieve();
    const account = await stripe.accounts.retrieve();

    const available = (balance.available ?? []).reduce((sum, b) => sum + b.amount, 0);
    const pending = (balance.pending ?? []).reduce((sum, b) => sum + b.amount, 0);

    // Derive a simple next payout date from schedule (approximation for MVP)
    const schedule = account.settings?.payouts?.schedule;
    const nextPayoutDate = new Date();

    if (schedule) {
      if (schedule.interval === "daily") {
        nextPayoutDate.setDate(nextPayoutDate.getDate() + 1);
      } else if (schedule.interval === "weekly") {
        const weekday = schedule.weekly_anchor ?? "friday"; // default Friday
        const anchorMap: Record<string, number> = {
          monday: 1,
          tuesday: 2,
          wednesday: 3,
          thursday: 4,
          friday: 5,
          saturday: 6,
          sunday: 0,
        };
        const target = anchorMap[weekday] ?? 5;
        const diff = (target + 7 - nextPayoutDate.getDay()) % 7 || 7;
        nextPayoutDate.setDate(nextPayoutDate.getDate() + diff);
      } else if (schedule.interval === "monthly") {
        const day = schedule.monthly_anchor ?? 1;
        nextPayoutDate.setMonth(nextPayoutDate.getMonth() + 1);
        nextPayoutDate.setDate(day);
      }
    }

    return Response.json({
      available,
      pending,
      nextPayoutDate: nextPayoutDate.toISOString(),
      feeEstimate: Math.round((available + pending) * 0.029 + 30),
      netEstimate: available + pending - Math.round((available + pending) * 0.029 + 30),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load payouts";
    return Response.json({ error: message }, { status: 500 });
  }
}
