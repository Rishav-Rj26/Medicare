import { getAuth } from "@clerk/express";
import doctorAuth from "./doctorAuth.js";

/**
 * Allows either an authenticated Clerk patient (`req.clerkUserId`)
 * or an authenticated Doctor JWT (`req.doctorId` / `req.doctor`).
 */
export default async function doctorOrPatientAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    const hasBearer =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ");

    // Check Clerk session first (non-throwing if unauthenticated)
    const clerk = getAuth(req);
    if (clerk && clerk.userId) {
      req.clerkUserId = clerk.userId;
      return next();
    }

    if (hasBearer) {
      return doctorAuth(req, res, next);
    }

    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  } catch (err) {
    return next(err);
  }
}
