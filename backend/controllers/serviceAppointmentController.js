import mongoose from "mongoose";
import Service from "../models/Service.js";
import ServiceAppointment from "../models/ServiceAppointment.js";
import {
  createCheckoutSession,
  getFrontendBaseUrl,
  retrieveCheckoutSession,
} from "../utils/stripeHelper.js";

// POST /api/service-appointments (Patient via Clerk)
export async function createServiceAppointment(req, res, next) {
  try {
    const body = req.body || {};
    const { serviceId, patientName, mobile, date, time } = body;

    if (!serviceId || !patientName || !mobile || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "serviceId, patientName, mobile, date, and time are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid serviceId.",
      });
    }

    const mobileDigits = String(mobile).replace(/\D/g, "");
    if (mobileDigits.length !== 10) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be exactly 10 digits.",
      });
    }

    const service = await Service.findById(serviceId).lean();
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    if (service.available === false || service.availability === "Unavailable") {
      return res.status(400).json({
        success: false,
        message: "Selected service is currently unavailable.",
      });
    }

    const paymentMethod = body.paymentMethod === "Cash" ? "Cash" : "Online";
    // Authoritative price strictly from database, never from client
    const fees = Math.max(0, Number(service.price ?? 0) || 0);

    const appt = new ServiceAppointment({
      serviceId: service._id,
      serviceName: service.name || "",
      serviceImageUrl: service.imageUrl || "",
      serviceImagePublicId: service.imagePublicId || "",
      createdBy: req.clerkUserId,
      patientName: String(patientName).trim(),
      mobile: mobileDigits,
      age: body.age !== undefined && body.age !== "" ? Number(body.age) : undefined,
      gender: body.gender || "",
      email: body.email || "",
      date: String(date).trim(),
      time: String(time).trim(),
      fees,
      payment: {
        method: paymentMethod,
        status: "Pending",
      },
      status: "Pending",
      meta: body.meta || {},
    });

    if (paymentMethod === "Online" && fees > 0) {
      await appt.save();

      try {
        const frontendBase = getFrontendBaseUrl();
        const session = await createCheckoutSession({
          amountInr: fees,
          productName: service.name,
          description: `${String(date).trim()} at ${String(time).trim()}`,
          customerEmail: body.email || undefined,
          metadata: {
            type: "service",
            serviceAppointmentId: appt._id.toString(),
            serviceId: service._id.toString(),
            createdBy: req.clerkUserId,
          },
          successUrl: `${frontendBase}/appointments?payment_status=Paid&session_id={CHECKOUT_SESSION_ID}&type=service`,
          cancelUrl: `${frontendBase}/appointments?payment_status=Canceled&appointment_id=${appt._id.toString()}&type=service`,
        });

        appt.payment.sessionId = session.id;
        await appt.save();

        return res.status(201).json({
          success: true,
          appointment: appt,
          data: appt,
          checkoutUrl: session.url,
        });
      } catch (stripeErr) {
        await ServiceAppointment.deleteOne({ _id: appt._id }).catch(() => {});
        throw stripeErr;
      }
    }

    await appt.save();
    return res.status(201).json({
      success: true,
      appointment: appt,
      data: appt,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/service-appointments/me (Patient via Clerk)
export async function getMyServiceAppointments(req, res, next) {
  try {
    const appointments = await ServiceAppointment.find({ createdBy: req.clerkUserId })
      .populate("serviceId", "name imageUrl imageSmall price")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      appointments,
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/service-appointments/confirm?session_id=... (Patient via Clerk, own record only)
export async function confirmServiceAppointmentPayment(req, res, next) {
  try {
    const sessionId = req.query.session_id || req.body?.session_id;
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "session_id is required.",
      });
    }

    const session = await retrieveCheckoutSession(String(sessionId));
    const appt = await ServiceAppointment.findOne({ "payment.sessionId": session.id });
    if (!appt) {
      return res.status(404).json({
        success: false,
        message: "Service appointment not found for this payment session.",
      });
    }

    if (!appt.createdBy || appt.createdBy !== req.clerkUserId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden.",
      });
    }

    if (session.payment_status === "paid") {
      appt.payment.status = "Paid";
      appt.payment.paymentIntentId = session.payment_intent || appt.payment.paymentIntentId;
      if (appt.status === "Pending") {
        appt.status = "Confirmed";
      }
      await appt.save();
    }

    return res.json({
      success: true,
      appointment: appt,
      data: appt,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/service-appointments/:id/cancel (Patient via Clerk, own record only)
export async function cancelServiceAppointment(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service appointment ID.",
      });
    }

    const appt = await ServiceAppointment.findById(id);
    if (!appt) {
      return res.status(404).json({
        success: false,
        message: "Service appointment not found.",
      });
    }

    if (!appt.createdBy || appt.createdBy !== req.clerkUserId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden.",
      });
    }

    if (appt.status === "Completed" || appt.status === "Canceled") {
      return res.status(400).json({
        success: false,
        message: "Completed or canceled appointments cannot be modified.",
      });
    }

    appt.status = "Canceled";
    await appt.save();

    return res.json({
      success: true,
      appointment: appt,
      data: appt,
    });
  } catch (err) {
    return next(err);
  }
}
