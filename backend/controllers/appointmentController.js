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

async function applyDoctorAppointmentMutation(id, doctorId, { status, date, time }) {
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

  if (appt.doctorId.toString() !== doctorId) {
    const err = new Error("Forbidden. You can only manage your own appointments.");
    err.statusCode = 403;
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

// POST /api/appointments (Patient via Clerk)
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

    const dateTrimmed = String(date).trim();
    const timeTrimmed = String(time).trim();

    const conflict = await Appointment.findOne({
      doctorId,
      date: dateTrimmed,
      time: timeTrimmed,
      status: { $ne: "Canceled" },
    });
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked.",
      });
    }

    const paymentMethod = body.paymentMethod === "Online" ? "Online" : "Cash";
    // Authoritative price strictly from database, never from client
    const fees = Math.max(0, Number(doctor.fee ?? 0) || 0);

    const appt = new Appointment({
      doctorId: doctor._id,
      doctorName: doctor.name || "",
      speciality: doctor.specialization || "",
      doctorImageUrl: doctor.imageUrl || "",
      doctorImagePublicId: doctor.imagePublicId || "",
      owner: doctor._id.toString(),
      createdBy: req.clerkUserId,
      patientName: String(patientName).trim(),
      mobile: mobileDigits,
      age: body.age !== undefined && body.age !== "" ? Number(body.age) : undefined,
      gender: body.gender || "",
      email: body.email || "",
      date: dateTrimmed,
      time: timeTrimmed,
      fees,
      payment: {
        method: paymentMethod,
        status: "Pending",
      },
      status: "Pending",
    });

    if (paymentMethod === "Online" && fees > 0) {
      // Save first so unique slot index guards against concurrent double booking before Stripe call
      await appt.save();

      try {
        const frontendBase = getFrontendBaseUrl();
        const session = await createCheckoutSession({
          amountInr: fees,
          productName: `Consultation with ${doctor.name}`,
          description: `${dateTrimmed} at ${timeTrimmed}`,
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
      } catch (stripeErr) {
        await Appointment.deleteOne({ _id: appt._id }).catch(() => {});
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

// GET /api/appointments/me (Patient via Clerk)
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

// GET /api/appointments/doctor/:doctorId (Doctor JWT, own records only)
export async function getDoctorAppointments(req, res, next) {
  try {
    const { doctorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctorId.",
      });
    }

    if (req.doctorId !== doctorId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You can only view your own appointments.",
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

// PUT /api/appointments/:id (Doctor JWT, own records only)
export async function updateAppointment(req, res, next) {
  try {
    const updated = await applyDoctorAppointmentMutation(req.params.id, req.doctorId, req.body || {});
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/appointments/:id/cancel (Owning patient via Clerk OR owning doctor via JWT)
export async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID.",
      });
    }

    const appt = await Appointment.findById(id);
    if (!appt) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    const isOwningPatient = Boolean(req.clerkUserId && appt.createdBy === req.clerkUserId);
    const isOwningDoctor = Boolean(req.doctorId && appt.doctorId.toString() === req.doctorId);

    if (!isOwningPatient && !isOwningDoctor) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You can only cancel your own appointments.",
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

    const updated = await Appointment.findById(appt._id).populate(
      "doctorId",
      "name imageUrl specialization"
    );

    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/appointments/:id/complete (Doctor JWT, own records only)
export async function completeAppointment(req, res, next) {
  try {
    const updated = await applyDoctorAppointmentMutation(req.params.id, req.doctorId, {
      status: "Completed",
    });
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/appointments/:id/reschedule (Doctor JWT, own records only)
export async function rescheduleAppointment(req, res, next) {
  try {
    const { date, time } = req.body || {};
    if (!date || !time) {
      return res.status(400).json({
        success: false,
        message: "Both date and time are required to reschedule.",
      });
    }

    const updated = await applyDoctorAppointmentMutation(req.params.id, req.doctorId, {
      date,
      time,
    });
    return res.json({
      success: true,
      appointment: updated,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/appointments/confirm?session_id=... (Patient via Clerk, own record only)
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
