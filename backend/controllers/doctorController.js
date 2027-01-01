import mongoose from "mongoose";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import { deleteFromCloudinary, uploadToCloudinary } from "../utils/cloudinary.js";
import escapeRegex from "../utils/escapeRegex.js";
import jwt from "jsonwebtoken";

// Convert 12-hour time string (e.g. "02:30 PM") to minutes since midnight
const parseTimeToMinutes = (t = "") => {
  const [time = "0:00", ampm = ""] = (t || "").split(" ");
  const [hh = 0, mm = 0] = time.split(":").map(Number);
  let h = hh % 12;
  if ((ampm || "").toUpperCase() === "PM") h += 12;
  return h * 60 + (mm || 0);
};

function dedupeAndSortSchedule(schedule = {}) {
  const out = {};
  Object.entries(schedule).forEach(([date, slots]) => {
    if (!Array.isArray(slots)) return;
    const uniq = Array.from(new Set(slots));
    uniq.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));
    out[date] = uniq;
  });
  return out;
}

function parseScheduleInput(s) {
  if (!s) return {};
  if (typeof s === "string") {
    try {
      s = JSON.parse(s);
    } catch {
      return {};
    }
  }
  return dedupeAndSortSchedule(s || {});
}

function normalizeDocForClient(raw = {}) {
  const doc = { ...raw };

  // convert Mongoose Map to plain object
  if (doc.schedule && typeof doc.schedule.forEach === "function") {
    const obj = {};
    doc.schedule.forEach((val, key) => {
      obj[key] = Array.isArray(val) ? val : [];
    });
    doc.schedule = obj;
  } else if (!doc.schedule || typeof doc.schedule !== "object") {
    doc.schedule = {};
  }

  doc.availability = doc.availability === undefined ? "Available" : doc.availability;
  doc.patients = doc.patients ?? "";
  doc.rating = doc.rating ?? 0;
  doc.fee = doc.fee ?? doc.fees ?? 0;

  return doc;
}

function ensureValidDoctorOwnership(req, res, id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: "Invalid doctor ID." });
    return false;
  }
  if (req.doctorId !== id) {
    res.status(403).json({
      success: false,
      message: "Forbidden. You can only access or modify your own doctor record.",
    });
    return false;
  }
  return true;
}

// Create a Doctor (Admin only)
export async function createDoctor(req, res, next) {
  try {
    const body = req.body || {};
    if (!body.email || !body.password || !body.name) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    const emailLC = String(body.email || "").trim().toLowerCase();
    if (await Doctor.findOne({ email: emailLC })) {
      return res.status(409).json({
        success: false,
        message: "Email already in use.",
      });
    }

    let imageUrl = body.imageUrl || null;
    let imagePublicId = body.imagePublicId || null;
    if (req.file?.path) {
      const uploaded = await uploadToCloudinary(req.file.path, "doctor");
      imageUrl = uploaded?.secure_url || uploaded?.url || imageUrl;
      imagePublicId = uploaded?.public_id || uploaded?.publicId || imagePublicId;
    }

    const schedule = parseScheduleInput(body.schedule);
    const doc = new Doctor({
      email: emailLC,
      password: body.password,
      name: body.name,
      specialization: body.specialization || "",
      imageUrl,
      imagePublicId,
      availability: body.availability || "Available",
      experience: body.experience || "",
      qualifications: body.qualifications || "",
      location: body.location || "",
      about: body.about || "",
      fee: body.fee !== undefined ? Number(body.fee) : 0,
      schedule,
      success: body.success || "",
      patients: body.patients || "",
      rating: body.rating !== undefined ? Number(body.rating) : 0,
    });

    await doc.save();
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.warn("JWT Secret is not defined");
      return res.status(500).json({
        success: false,
        message: "Server Misconfigured",
      });
    }

    const token = jwt.sign(
      { id: doc._id.toString(), email: doc.email, role: "doctor" },
      secret,
      { expiresIn: "7d" }
    );

    const out = normalizeDocForClient(doc.toObject());
    delete out.password;

    return res.status(201).json({
      success: true,
      data: out,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

// Get public list of Doctors (must not expose email, password, or earnings)
export const getDoctors = async (req, res, next) => {
  try {
    const { q = "", limit: limitRaw = 200, page: pageRaw = 1 } = req.query;
    const limit = Math.min(500, Math.max(1, parseInt(limitRaw, 10) || 200));
    const page = Math.max(1, parseInt(pageRaw, 10) || 1);
    const skip = (page - 1) * limit;

    const match = {};
    if (q && typeof q === "string" && q.trim()) {
      const re = new RegExp(escapeRegex(q.trim()), "i");
      match.$or = [{ name: re }, { specialization: re }, { speciality: re }];
    }

    const docs = await Doctor.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "appointments",
          localField: "_id",
          foreignField: "doctorId",
          as: "appointments",
        },
      },
      {
        $addFields: {
          appointmentsTotal: { $size: "$appointments" },
          appointmentsCompleted: {
            $size: {
              $filter: {
                input: "$appointments",
                as: "a",
                cond: { $in: ["$$a.status", ["Confirmed", "Completed"]] },
              },
            },
          },
          appointmentsCanceled: {
            $size: {
              $filter: {
                input: "$appointments",
                as: "a",
                cond: { $eq: ["$$a.status", "Canceled"] },
              },
            },
          },
        },
      },
      { $project: { appointments: 0, password: 0, email: 0 } },
      { $sort: { name: 1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    const normalized = docs.map((d) => ({
      _id: d._id,
      id: d._id,
      name: d.name || "",
      specialization: d.specialization || d.speciality || "",
      fee: d.fee ?? d.fees ?? d.consultationFee ?? 0,
      imageUrl: d.imageUrl || d.image || d.avatar || null,
      appointmentsTotal: d.appointmentsTotal || 0,
      appointmentsCompleted: d.appointmentsCompleted || 0,
      appointmentsCanceled: d.appointmentsCanceled || 0,
      availability: d.availability ?? "Available",
      schedule: d.schedule && typeof d.schedule === "object" ? d.schedule : {},
      patients: d.patients ?? "",
      rating: d.rating ?? 0,
      about: d.about ?? "",
      experience: d.experience ?? "",
      qualifications: d.qualifications ?? "",
      location: d.location ?? "",
      success: d.success ?? "",
      raw: d,
    }));

    const total = await Doctor.countDocuments(match);
    return res.json({
      success: true,
      data: normalized,
      doctors: normalized,
      meta: { page, limit, total },
    });
  } catch (err) {
    return next(err);
  }
};

// Doctor login
export async function loginDoctor(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const emailLC = String(email).trim().toLowerCase();
    const doctor = await Doctor.findOne({ email: emailLC }).select("+password");
    if (!doctor) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await doctor.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: "Server Misconfigured",
      });
    }

    const token = jwt.sign(
      { id: doctor._id.toString(), email: doctor.email, role: "doctor" },
      secret,
      { expiresIn: "7d" }
    );

    const out = normalizeDocForClient(doctor.toObject());
    delete out.password;

    return res.json({
      success: true,
      token,
      data: out,
    });
  } catch (err) {
    return next(err);
  }
}

// Get public Doctor detail by ID (must not expose email, password, or earnings)
export async function getDoctorById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    const doc = await Doctor.findById(id).select("-password -email").lean();
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    const out = normalizeDocForClient(doc);
    delete out.password;
    delete out.email;
    delete out.earnings;

    return res.json({
      success: true,
      data: out,
    });
  } catch (err) {
    return next(err);
  }
}

// Update Doctor profile and/or schedule (protected, own record only)
export async function updateDoctor(req, res, next) {
  try {
    const { id } = req.params;
    if (!ensureValidDoctorOwnership(req, res, id)) return;

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    const body = req.body || {};

    if (body.email !== undefined) {
      const nextEmail = String(body.email).trim().toLowerCase();
      if (nextEmail && nextEmail !== doctor.email) {
        const existing = await Doctor.findOne({ email: nextEmail, _id: { $ne: doctor._id } });
        if (existing) {
          return res.status(409).json({
            success: false,
            message: "Email already in use.",
          });
        }
        doctor.email = nextEmail;
      }
    }

    const stringFields = [
      "name",
      "specialization",
      "experience",
      "qualifications",
      "location",
      "about",
      "availability",
      "success",
      "patients",
    ];
    stringFields.forEach((field) => {
      if (body[field] !== undefined) {
        doctor[field] = String(body[field]);
      }
    });

    if (body.fee !== undefined) {
      const feeNum = Number(body.fee);
      if (!Number.isNaN(feeNum) && feeNum >= 0) doctor.fee = feeNum;
    }

    if (body.rating !== undefined) {
      const ratingNum = Number(body.rating);
      if (!Number.isNaN(ratingNum) && ratingNum >= 0 && ratingNum <= 5) {
        doctor.rating = ratingNum;
      }
    }

    if (body.schedule !== undefined) {
      doctor.schedule = parseScheduleInput(body.schedule);
    }

    if (req.file?.path) {
      const oldPublicId = doctor.imagePublicId;
      const uploaded = await uploadToCloudinary(req.file.path, "doctor");
      doctor.imageUrl = uploaded?.secure_url || uploaded?.url || doctor.imageUrl;
      doctor.imagePublicId = uploaded?.public_id || uploaded?.publicId || doctor.imagePublicId;
      if (oldPublicId && oldPublicId !== doctor.imagePublicId) {
        await deleteFromCloudinary(oldPublicId).catch((delErr) =>
          console.warn("Previous Cloudinary image delete failed:", delErr?.message)
        );
      }
    } else if (body.imageUrl !== undefined && !String(body.imageUrl).startsWith("blob:")) {
      doctor.imageUrl = body.imageUrl || null;
    }

    await doctor.save();
    const out = normalizeDocForClient(doctor.toObject());
    delete out.password;

    return res.json({
      success: true,
      data: out,
    });
  } catch (err) {
    return next(err);
  }
}

// Update only Doctor schedule (protected, own record only)
export async function updateDoctorSchedule(req, res, next) {
  try {
    const { id } = req.params;
    if (!ensureValidDoctorOwnership(req, res, id)) return;

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    doctor.schedule = parseScheduleInput(req.body?.schedule);
    await doctor.save();

    const out = normalizeDocForClient(doctor.toObject());
    delete out.password;

    return res.json({
      success: true,
      data: out,
    });
  } catch (err) {
    return next(err);
  }
}

// Dashboard stats + latest appointments for a Doctor (protected, own record only)
export async function getDoctorDashboardStats(req, res, next) {
  try {
    const { id } = req.params;
    if (!ensureValidDoctorOwnership(req, res, id)) return;

    const doctor = await Doctor.findById(id).select("-password").lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    const doctorObjectId = new mongoose.Types.ObjectId(id);
    const [agg] = await Appointment.aggregate([
      { $match: { doctorId: doctorObjectId } },
      {
        $group: {
          _id: null,
          totalAppointments: { $sum: 1 },
          completedAppointments: {
            $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
          },
          confirmedAppointments: {
            $sum: { $cond: [{ $eq: ["$status", "Confirmed"] }, 1, 0] },
          },
          pendingAppointments: {
            $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] },
          },
          cancelledAppointments: {
            $sum: { $cond: [{ $eq: ["$status", "Canceled"] }, 1, 0] },
          },
          rescheduledAppointments: {
            $sum: { $cond: [{ $eq: ["$status", "Rescheduled"] }, 1, 0] },
          },
          totalEarnings: {
            $sum: {
              $cond: [{ $eq: ["$status", "Completed"] }, { $ifNull: ["$fees", 0] }, 0],
            },
          },
        },
      },
    ]);

    const latestAppointments = await Appointment.find({ doctorId: doctorObjectId })
      .populate("doctorId", "name imageUrl specialization")
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    return res.json({
      success: true,
      stats: {
        totalAppointments: agg?.totalAppointments || 0,
        completedAppointments: agg?.completedAppointments || 0,
        confirmedAppointments: agg?.confirmedAppointments || 0,
        pendingAppointments: agg?.pendingAppointments || 0,
        cancelledAppointments: agg?.cancelledAppointments || 0,
        rescheduledAppointments: agg?.rescheduledAppointments || 0,
        totalEarnings: agg?.totalEarnings || 0,
      },
      latestAppointments,
    });
  } catch (err) {
    return next(err);
  }
}

// Delete a Doctor (Admin only)
export async function deleteDoctor(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    const doctor = await Doctor.findByIdAndDelete(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    if (doctor.imagePublicId) {
      await deleteFromCloudinary(doctor.imagePublicId).catch((delErr) =>
        console.warn("Cloudinary doctor image delete failed:", delErr?.message)
      );
    }

    return res.json({
      success: true,
      message: "Doctor deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
}
