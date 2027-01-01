import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import {
  createCheckoutSession,
  getFrontendBaseUrl,
  retrieveCheckoutSession,
} from "../utils/stripeHelper.js";

const VALID_STATUSES = new Set([
  "Pending",
  "Confirmed",
  "Completed",
  "Canceled",
  "Rescheduled",
]);

function normalizeStatusInput(statusRaw) {
  if (!statusRaw) return null;
  const lower = String(statusRaw).trim().toLowerCase();
  if (lower === "pending") return "Pending";
  if (lower === "confirmed") return "Confirmed";
  if (lower === "completed" || lower === "complete") return "Completed";
  if (lower === "canceled" || lower === "cancelled") return "Canceled";
  if (lower === "rescheduled") return "Rescheduled";
  return null;
}

async function applyAppointmentMutation(id, { status, date, time }) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid appointment ID.");
    err.statusCode = 400;
    throw err;
  }

  const appt = await Appointment.findById(id);
  if (!appt) {
    const err = new Error("Appointment not found.");
    err.statusCode = 404;
    throw err;
  }

  if (appt.status === "Completed" || appt.status === "Canceled") {
    const err = new Error("Completed or canceled appointments cannot be modified.");
    err.statusCode = 400;
    throw err;
  }

  if (date || time) {
    const nextDate = date ? String(date).trim() : appt.date;
    const nextTime = time ? String(time).trim() : appt.time;
    appt.date = nextDate;
    appt.time = nextTime;
    appt.status = "Rescheduled";
    appt.rescheduledTo = { date: nextDate, time: nextTime };
  } else if (status) {
    const normalized = normalizeStatusInput(status);
    if (!normalized || !VALID_STATUSES.has(normalized)) {
      const err = new Error(`Invalid appointment status: ${status}`);
      err.statusCode = 400;
      throw err;
    }
    appt.status = normalized;
  }

  await appt.save();
  return Appointment.findById(appt._id).populate("doctorId", "name imageUrl specialization");
}

// POST /api/appointments
export async function createAppointment(req, res, next) {
  try {
    const body = req.body || {};
    const { doctorId, patientName, mobile, date, time } = body;

    if (!doctorId || !patientName || !mobile || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "doctorId, patientName, mobile, date, and time are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctorId.",
      });
    }

    const mobileDigits = String(mobile).replace(/\D/g, "");
    if (mobileDigits.length !== 10) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be exactly 10 digits.",
      });
    }

    const doctor = await Doctor.findById(doctorId).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    if (doctor.availability === "Unavailable") {
      return res.status(400).json({
        success: false,
        message: "Selected doctor is currently unavailable.",
      });
    }

    const conflict = await Appointment.findOne({
      doctorId,
      date: String(date).trim(),
      time: String(time).trim(),
      status: { $ne: "Canceled" },
    });
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked.",
      });
    }

    const paymentMethod = body.paymentMethod === "Online" ? "Online" : "Cash";
    const fees = Number(doctor.fee ?? body.fees ?? body.fee ?? 0) || 0;

    const appt = new Appointment({
      doctorId: doctor._id,
      doctorName: doctor.name || body.doctorName || "",
      speciality: doctor.specialization || body.speciality || "",
      doctorImageUrl: doctor.imageUrl || body.doctorImageUrl || "",
      doctorImagePublicId: doctor.imagePublicId || body.doctorImagePublicId || "",
      owner: body.owner || "",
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
    });

    if (paymentMethod === "Online" && fees > 0) {
      const frontendBase = getFrontendBaseUrl();
      const session = await createCheckoutSession({
        amountInr: fees,
        productName: `Consultation with ${doctor.name}`,
        description: `${String(date).trim()} at ${String(time).trim()}`,
        customerEmail: body.email || undefined,
        metadata: {
          type: "doctor",
          appointmentId: appt._id.toString(),
          doctorId: doctor._id.toString(),
          createdBy: req.clerkUserId,
        },
        successUrl: `${frontendBase}/appointments?payment_status=Paid&session_id={CHECKOUT_SESSION_ID}&type=doctor`,
        cancelUrl: `${frontendBase}/appointments?payment_status=Canceled&appointment_id=${appt._id.toString()}&type=doctor`,
      });

      appt.payment.sessionId = session.id;
      await appt.save();

      return res.status(201).json({
        success: true,
        appointment: appt,
        data: appt,
        checkoutUrl: session.url,
      });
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

// GET /api/appointments/me
export async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ createdBy: req.clerkUserId })
      .populate("doctorId", "name imageUrl specialization experience")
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

// GET /api/appointments/doctor/:doctorId
export async function getDoctorAppointments(req, res, next) {
  try {
    const { doctorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctorId.",
      });
    }

    const appointments = await Appointment.find({ doctorId })
      .populate("doctorId", "name imageUrl specialization")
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

// PUT /api/appointments/:id
export async function updateAppointment(req, res, next) {
  try {
    const updated = await applyAppointmentMutation(req.params.id, req.body || {});
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/appointments/:id/cancel
export async function cancelAppointment(req, res, next) {
  try {
    const updated = await applyAppointmentMutation(req.params.id, { status: "Canceled" });
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/appointments/:id/complete
export async function completeAppointment(req, res, next) {
  try {
    const updated = await applyAppointmentMutation(req.params.id, { status: "Completed" });
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/appointments/:id/reschedule
export async function rescheduleAppointment(req, res, next) {
  try {
    const { date, time } = req.body || {};
    if (!date || !time) {
      return res.status(400).json({
        success: false,
        message: "Both date and time are required to reschedule.",
      });
    }

    const updated = await applyAppointmentMutation(req.params.id, { date, time });
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/appointments/confirm?session_id=...
export async function confirmAppointmentPayment(req, res, next) {
  try {
    const sessionId = req.query.session_id || req.body?.session_id;
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "session_id is required.",
      });
    }

    const session = await retrieveCheckoutSession(String(sessionId));
    const appt = await Appointment.findOne({ "payment.sessionId": session.id });
    if (!appt) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found for this payment session.",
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
