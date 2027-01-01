import Stripe from "stripe";

function getStripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    const err = new Error("Stripe is not configured on the server (missing STRIPE_SECRET_KEY).");
    err.statusCode = 503;
    throw err;
  }
  return new Stripe(key);
}

export function getFrontendBaseUrl() {
  return (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
}

/**
 * Creates a Stripe Checkout session for an INR payment.
 */
export async function createCheckoutSession({
  amountInr,
  productName,
  description,
  customerEmail,
  metadata,
  successUrl,
  cancelUrl,
}) {
  const stripe = getStripeClient();
  const unitAmount = Math.round(Number(amountInr) * 100);
  if (!Number.isFinite(unitAmount) || unitAmount <= 0) {
    const err = new Error("Online checkout requires a positive payment amount.");
    err.statusCode = 400;
    throw err;
  }

  return stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: customerEmail || undefined,
    line_items: [
      {
        price_data: {
          currency: "inr",
          product_data: {
            name: productName,
            description: description || undefined,
          },
          unit_amount: unitAmount,
        },
        quantity: 1,
      },
    ],
    metadata,
    success_url: successUrl,
    cancel_url: cancelUrl,
  });
}

/**
 * Retrieves a Stripe Checkout session by ID to verify payment completion.
 */
export async function retrieveCheckoutSession(sessionId) {
  const stripe = getStripeClient();
  return stripe.checkout.sessions.retrieve(sessionId);
}

/**
 * Verifies Stripe webhook signature against the raw request body.
 */
export function constructWebhookEvent(rawBody, signature) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    const err = new Error("Stripe webhook secret is not configured (missing STRIPE_WEBHOOK_SECRET).");
    err.statusCode = 500;
    throw err;
  }

  const stripe = getStripeClient();
  try {
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const verifyErr = new Error(`Webhook signature verification failed: ${err.message}`);
    verifyErr.statusCode = 400;
    throw verifyErr;
  }
}
