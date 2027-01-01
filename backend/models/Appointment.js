import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    doctorName: { type: String, default: "", trim: true },
    speciality: { type: String, default: "", trim: true },
    doctorImageUrl: { type: String, default: "" },
    doctorImagePublicId: { type: String, default: "" },
    owner: { type: String, default: "" },

    createdBy: { type: String, default: null, index: true },

    patientName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    age: { type: Number },
    gender: { type: String, default: "" },
    email: { type: String, default: "", trim: true, lowercase: true },

    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    fees: { type: Number, default: 0, min: 0 },

    payment: {
      method: {
        type: String,
        enum: ["Cash", "Online"],
        default: "Cash",
      },
      status: {
        type: String,
        enum: ["Pending", "Paid", "Failed", "Canceled"],
        default: "Pending",
      },
      sessionId: { type: String, default: null },
      paymentIntentId: { type: String, default: null },
    },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Completed", "Canceled", "Rescheduled"],
      default: "Pending",
      index: true,
    },

    rescheduledTo: {
      date: { type: String, default: null },
      time: { type: String, default: null },
    },
  },
  {
    timestamps: true,
    collection: "appointments",
  }
);

appointmentSchema.index(
  { doctorId: 1, date: 1, time: 1 },
  {
    unique: true,
    name: "unique_active_doctor_slot",
    partialFilterExpression: {
      status: { $in: ["Pending", "Confirmed", "Completed", "Rescheduled"] },
    },
  }
);

const Appointment =
  mongoose.models.Appointment || mongoose.model("Appointment", appointmentSchema);

export default Appointment;
