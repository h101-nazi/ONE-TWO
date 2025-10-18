import React from "react";
import { Card } from "./UI/Card";

export function PayoutCard({
  nextDate,
  amountCents,
  feeCents,
  netCents,
}: {
  nextDate: string;
  amountCents: number;
  feeCents: number;
  netCents: number;
}) {
  const format = (c: number) => `$${(c / 100).toFixed(2)}`;
  const date = new Date(nextDate);

  return (
    <Card>
      <div className="flex flex-col gap-2">
        <div className="text-sm text-gray-500">Next payout</div>
        <div className="text-xl font-semibold">{date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} – {format(amountCents)}</div>
        <div className="h-2 w-full rounded bg-gray-100">
          <div className="h-2 rounded bg-indigo-600" style={{ width: "70%" }} />
        </div>
        <div className="text-sm text-gray-600">
          Fees: <span className="font-medium">{format(feeCents)}</span> · Net: <span className="font-medium">{format(netCents)}</span>
        </div>
      </div>
    </Card>
  );
}
