import jwt from "jsonwebtoken";
import Doctor from "../models/Doctor.js";

/**
 * Verifies a Doctor JWT Bearer token, checks `role === "doctor"`,
 * and ensures the referenced Doctor still exists in the database.
 */
export default async function doctorAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token missing or malformed.",
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authorization token missing.",
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error("JWT_SECRET is not configured in environment.");
      return res.status(500).json({
        success: false,
        message: "Server misconfigured.",
      });
    }

    const decoded = jwt.verify(token, secret);
    if (!decoded || typeof decoded !== "object" || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload.",
      });
    }

    if (decoded.role !== "doctor") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Doctor role required.",
      });
    }

    const doctor = await Doctor.findById(decoded.id).select("-password");
    if (!doctor) {
      return res.status(401).json({
        success: false,
        message: "Doctor account not found or unauthorized.",
      });
    }

    req.doctor = doctor;
    req.doctorId = doctor._id.toString();
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired. Please sign in again.",
      });
    }
    if (err.name === "JsonWebTokenError" || err.name === "NotBeforeError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }
    return next(err);
  }
}
