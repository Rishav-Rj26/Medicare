import Appointment from "../models/Appointment.js";
import ServiceAppointment from "../models/ServiceAppointment.js";
import { constructWebhookEvent } from "../utils/stripeHelper.js";

async function markAppointmentPaidFromSession(session) {
  if (!session || session.payment_status !== "paid") return;

  const type = session.metadata?.type;
  const paymentIntentId = session.payment_intent || null;

  if (type === "service") {
    const query = session.metadata?.serviceAppointmentId
      ? { _id: session.metadata.serviceAppointmentId }
      : { "payment.sessionId": session.id };

    const appt = await ServiceAppointment.findOne(query);
    if (!appt) return;

    appt.payment.status = "Paid";
    appt.payment.sessionId = appt.payment.sessionId || session.id;
    appt.payment.paymentIntentId = paymentIntentId || appt.payment.paymentIntentId;
    if (appt.status === "Pending") {
      appt.status = "Confirmed";
    }
    await appt.save();
    return;
  }

  const query = session.metadata?.appointmentId
    ? { _id: session.metadata.appointmentId }
    : { "payment.sessionId": session.id };

  const appt = await Appointment.findOne(query);
  if (!appt) return;

  appt.payment.status = "Paid";
  appt.payment.sessionId = appt.payment.sessionId || session.id;
  appt.payment.paymentIntentId = paymentIntentId || appt.payment.paymentIntentId;
  if (appt.status === "Pending") {
    appt.status = "Confirmed";
  }
  await appt.save();
}

async function markAppointmentFailedFromSession(session) {
  if (!session) return;
  const type = session.metadata?.type;
  const Model = type === "service" ? ServiceAppointment : Appointment;

  const appt = await Model.findOne({ "payment.sessionId": session.id });
  if (!appt || appt.payment.status === "Paid") return;

  appt.payment.status = "Failed";
  await appt.save();
}

/**
 * Stripe Webhook endpoint (mounted with raw body BEFORE express.json).
 * Verifies the Stripe signature and updates payment status only after verification.
 */
export async function handleStripeWebhook(req, res, next) {
  try {
    const signature = req.headers["stripe-signature"];
    if (!signature) {
      return res.status(400).json({
        success: false,
        message: "Missing stripe-signature header.",
      });
    }

    const event = constructWebhookEvent(req.body, signature);

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await markAppointmentPaidFromSession(event.data.object);
        break;
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed":
        await markAppointmentFailedFromSession(event.data.object);
        break;
      default:
        break;
    }

    return res.json({ received: true });
  } catch (err) {
    return next(err);
  }
}
