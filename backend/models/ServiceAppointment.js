import mongoose from "mongoose";

const serviceAppointmentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    serviceName: { type: String, default: "", trim: true },
    serviceImageUrl: { type: String, default: "" },
    serviceImagePublicId: { type: String, default: "" },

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

    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
  }
);

const ServiceAppointment =
  mongoose.models.ServiceAppointment ||
  mongoose.model("ServiceAppointment", serviceAppointmentSchema);

export default ServiceAppointment;
