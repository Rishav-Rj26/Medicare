import mongoose from "mongoose";
import Service from "../models/Service.js";
import { deleteFromCloudinary, uploadToCloudinary } from "../utils/cloudinary.js";
import escapeRegex from "../utils/escapeRegex.js";

function parseStringArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(String).filter(Boolean);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function parseSlotsInput(val) {
  if (!val) return {};
  if (typeof val === "string") {
    try {
      val = JSON.parse(val);
    } catch {
      return {};
    }
  }
  if (!val || typeof val !== "object" || Array.isArray(val)) return {};
  const out = {};
  Object.entries(val).forEach(([date, slots]) => {
    if (Array.isArray(slots)) {
      out[date] = Array.from(new Set(slots.map(String)));
    }
  });
  return out;
}

function normalizeServiceForClient(raw = {}) {
  const svc = { ...raw };
  if (svc.slots && typeof svc.slots.forEach === "function") {
    const obj = {};
    svc.slots.forEach((val, key) => {
      obj[key] = Array.isArray(val) ? val : [];
    });
    svc.slots = obj;
  } else if (!svc.slots || typeof svc.slots !== "object") {
    svc.slots = {};
  }
  if ((!svc.dates || svc.dates.length === 0) && Object.keys(svc.slots).length > 0) {
    svc.dates = Object.keys(svc.slots).sort();
  }
  svc.id = svc._id;
  return svc;
}

export async function getServices(req, res, next) {
  try {
    const { q = "" } = req.query;
    const match = {};
    if (q && typeof q === "string" && q.trim()) {
      const re = new RegExp(escapeRegex(q.trim()), "i");
      match.$or = [{ name: re }, { shortDescription: re }, { about: re }];
    }

    const docs = await Service.find(match).sort({ createdAt: 1 }).lean();
    const data = docs.map(normalizeServiceForClient);

    return res.json({
      success: true,
      data,
      services: data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getServiceById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const doc = await Service.findById(id).lean();
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    const data = normalizeServiceForClient(doc);
    return res.json({
      success: true,
      data,
      service: data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createService(req, res, next) {
  try {
    const body = req.body || {};
    if (!body.name || !String(body.name).trim()) {
      return res.status(400).json({
        success: false,
        message: "Service name is required.",
      });
    }

    let imageUrl = body.imageUrl || body.image || null;
    let imagePublicId = body.imagePublicId || null;
    if (req.file?.path) {
      const uploaded = await uploadToCloudinary(req.file.path, "service");
      imageUrl = uploaded?.secure_url || uploaded?.url || imageUrl;
      imagePublicId = uploaded?.public_id || uploaded?.publicId || imagePublicId;
    }

    const slots = parseSlotsInput(body.slots);
    const dates = parseStringArray(body.dates);
    const instructions = parseStringArray(body.instructions);
    const available =
      body.available !== undefined
        ? body.available === true || body.available === "true"
        : body.availability !== "Unavailable";

    const doc = await Service.create({
      name: String(body.name).trim(),
      shortDescription: body.shortDescription || "",
      about: body.about || body.description || "",
      price: body.price !== undefined ? Number(body.price) : 0,
      available,
      availability: available ? "Available" : "Unavailable",
      imageUrl,
      imagePublicId,
      imageSmall: body.imageSmall || null,
      imageMedium: body.imageMedium || null,
      imageLarge: body.imageLarge || null,
      imageSrcSet: body.imageSrcSet || null,
      imageWebp: body.imageWebp || null,
      instructions,
      dates: dates.length ? dates : Object.keys(slots).sort(),
      slots,
    });

    const data = normalizeServiceForClient(doc.toObject());
    return res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateService(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    const body = req.body || {};
    if (body.name !== undefined) service.name = String(body.name).trim();
    if (body.shortDescription !== undefined) service.shortDescription = String(body.shortDescription);
    if (body.about !== undefined) service.about = String(body.about);
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isNaN(p) && p >= 0) service.price = p;
    }

    if (body.available !== undefined || body.availability !== undefined) {
      const nextAvail =
        body.available !== undefined
          ? body.available === true || body.available === "true"
          : body.availability === "Available";
      service.available = nextAvail;
      service.availability = nextAvail ? "Available" : "Unavailable";
    }

    if (body.instructions !== undefined) service.instructions = parseStringArray(body.instructions);
    if (body.slots !== undefined) service.slots = parseSlotsInput(body.slots);
    if (body.dates !== undefined) service.dates = parseStringArray(body.dates);

    if (req.file?.path) {
      const oldPublicId = service.imagePublicId;
      const uploaded = await uploadToCloudinary(req.file.path, "service");
      service.imageUrl = uploaded?.secure_url || uploaded?.url || service.imageUrl;
      service.imagePublicId = uploaded?.public_id || uploaded?.publicId || service.imagePublicId;
      if (oldPublicId && oldPublicId !== service.imagePublicId) {
        await deleteFromCloudinary(oldPublicId).catch((delErr) =>
          console.warn("Previous Cloudinary service image delete failed:", delErr?.message)
        );
      }
    } else if (body.imageUrl !== undefined) {
      service.imageUrl = body.imageUrl || null;
    }

    await service.save();
    const data = normalizeServiceForClient(service.toObject());
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteService(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const service = await Service.findByIdAndDelete(id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    if (service.imagePublicId) {
      await deleteFromCloudinary(service.imagePublicId).catch((delErr) =>
        console.warn("Cloudinary service image delete failed:", delErr?.message)
      );
    }

    return res.json({
      success: true,
      message: "Service deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
}
