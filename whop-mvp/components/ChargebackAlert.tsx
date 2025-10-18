import React from "react";
import { Card } from "./UI/Card";
import { Button } from "./UI/Button";

export function ChargebackAlert({ disputeId }: { disputeId: string }) {
  const url = `https://dashboard.stripe.com/${process.env.NODE_ENV === "production" ? "" : "test/"}disputes/${disputeId}`;
  return (
    <Card className="bg-red-50 border-red-200">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-red-800 font-semibold">Chargeback alert</div>
          <div className="text-red-700 text-sm">A dispute was created. Review and submit evidence.</div>
        </div>
        <a href={url} target="_blank" rel="noreferrer">
          <Button fullWidth={false} className="bg-red-600 hover:bg-red-500">Dispute now</Button>
        </a>
      </div>
    </Card>
  );
}
