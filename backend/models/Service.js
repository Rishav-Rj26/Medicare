import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortDescription: { type: String, default: "" },
    about: { type: String, default: "" },
    price: { type: Number, required: true, default: 0, min: 0 },
    available: { type: Boolean, default: true },
    availability: {
      type: String,
      enum: ["Available", "Unavailable"],
      default: "Available",
    },

    imageUrl: { type: String, default: null },
    imagePublicId: { type: String, default: null },
    imageSmall: { type: String, default: null },
    imageMedium: { type: String, default: null },
    imageLarge: { type: String, default: null },
    imageSrcSet: { type: String, default: null },
    imageWebp: { type: String, default: null },

    instructions: { type: [String], default: [] },
    dates: { type: [String], default: [] },
    slots: { type: Map, of: [String], default: {} },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ name: "text", shortDescription: "text", about: "text" });

const Service = mongoose.models.Service || mongoose.model("Service", serviceSchema);

export default Service;
