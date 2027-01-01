import multer from "multer";
import { cleanupTempFiles } from "./multer.js";

/**
 * Fallback 404 handler for unmatched API routes.
 */
export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Central Express error handler.
 * Cleans up any uploaded temp files and formats known validation, Multer,
 * Mongoose, and JWT errors into consistent JSON responses.
 */
export function errorHandler(err, req, res, _next) {
  cleanupTempFiles(req);

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file is too large. Maximum allowed size is 5MB."
        : err.message || "File upload error.";
    return res.status(400).json({ success: false, message });
  }

  if (err?.name === "ValidationError") {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: details.join(", ") || "Validation failed.",
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || "identifier"}: ${err.value}`,
    });
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    return res.status(409).json({
      success: false,
      message: fields.length
        ? `Duplicate value for ${fields.join(", ")}.`
        : "Duplicate record already exists.",
    });
  }

  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: err.message || "Invalid or expired token.",
    });
  }

  const statusCode = err?.statusCode || err?.status || 500;
  const message = err?.message || "Internal Server Error";

  if (statusCode >= 500) {
    console.error("Unhandled error:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && process.env.NODE_ENV === "production" ? "Server Error" : message,
  });
}
