import { prisma } from "@/lib/db";
import { PayoutCard } from "@/components/PayoutCard";
import { ChargebackAlert } from "@/components/ChargebackAlert";
import { headers } from "next/headers";

export const metadata = { title: "Dashboard" };

async function getPayouts() {
  const hdrs = await headers();
  const host = hdrs.get("host") || "localhost:3000";
  const protocol = process.env.VERCEL ? "https" : "http";
  const base = `${protocol}://${host}`;
  const res = await fetch(`${base}/api/payouts`, { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

export default async function DashboardPage() {
  const [recoveries, disputes, payoutData] = await Promise.all([
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { status: "recovered" } }),
    prisma.chargeback.findMany({ where: { status: "open" }, orderBy: { createdAt: "desc" }, take: 3 }),
    getPayouts(),
  ]);

  const recoveredAmount = recoveries._sum.amount || 0;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl flex flex-col gap-6">
        <div className="text-2xl font-semibold">Creator Dashboard</div>

        {disputes.length > 0 && <ChargebackAlert disputeId={disputes[0].stripeDisputeId} />}

        {payoutData && (
          <PayoutCard
            nextDate={payoutData.nextPayoutDate}
            amountCents={(payoutData.available || 0) + (payoutData.pending || 0)}
            feeCents={payoutData.feeEstimate || 0}
            netCents={payoutData.netEstimate || 0}
          />
        )}

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="text-sm text-gray-500">Recovered this week</div>
          <div className="text-3xl font-bold">${(recoveredAmount / 100).toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
}
