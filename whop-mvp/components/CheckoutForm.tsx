"use client";
import React from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Button } from "./UI/Button";
import { Card } from "./UI/Card";
import { Notification } from "./Notification";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "");

function InnerCheckout() {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = React.useState(false);
  const [toast, setToast] = React.useState<{open: boolean; message: string; type: "success"|"error"|"info"}>({open:false, message:"", type:"info"});
  const [success, setSuccess] = React.useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: "if_required",
    });

    if (error) {
      setToast({ open: true, message: "Card declined. No stress — we’ll retry automatically in 2 days.", type: "error" });
      setSubmitting(false);
    } else {
      setSuccess(true);
      setToast({ open: true, message: "Payment successful", type: "success" });
      setSubmitting(false);
      // fire confetti burst
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    }
  };

  return (
    <Card className="max-w-md w-full">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="text-lg font-semibold">Super Access Pass</div>
        <div className="text-sm text-gray-600">$29.00</div>
        <PaymentElement options={{ layout: "tabs" }} />
        <Button disabled={submitting}>{submitting ? "Processing..." : "Pay Now"}</Button>
      </form>

      <AnimatePresence>
        {success && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 p-4 rounded-md bg-green-50 text-green-800">
            Payment completed! 🎉
          </motion.div>
        )}
      </AnimatePresence>

      <Notification open={toast.open} message={toast.message} type={toast.type} onClose={() => setToast(t => ({...t, open:false}))} />
    </Card>
  );
}

export function CheckoutForm() {
  const [clientSecret, setClientSecret] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: 2900, customerEmail: "user@example.com", productName: "Super Access Pass" }),
        });
        const data = await res.json();
        setClientSecret(data.clientSecret);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  if (loading) return <Card className="max-w-md w-full">Setting things up…</Card>;
  if (!clientSecret) return <Card className="max-w-md w-full">Something went wrong. Try again.</Card>;

  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: "stripe" } }}>
      <InnerCheckout />
    </Elements>
  );
}
