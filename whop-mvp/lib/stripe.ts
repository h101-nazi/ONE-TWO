import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  // Intentionally throw early to surface misconfiguration during dev
  throw new Error("STRIPE_SECRET_KEY is not set");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
