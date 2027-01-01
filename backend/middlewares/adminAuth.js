import crypto from "node:crypto";
import { getAuth } from "@clerk/express";

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Restricts route access to admins via either:
 * 1. An authenticated Clerk session with admin role metadata or userId in ADMIN_USER_IDS, or
 * 2. A configured ADMIN_SECRET header (`x-admin-secret`) for admin automation.
 */
export default function adminAuth(req, res, next) {
  try {
    const adminSecret = process.env.ADMIN_SECRET;
    const headerSecret = req.headers["x-admin-secret"];
    if (adminSecret && headerSecret && safeEqual(headerSecret, adminSecret)) {
      req.isAdmin = true;
      return next();
    }

    const auth = getAuth(req);
    if (!auth || !auth.userId) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
    }

    const claims = auth.sessionClaims || {};
    const role =
      claims?.metadata?.role ||
      claims?.publicMetadata?.role ||
      claims?.role ||
      "";
    const allowedAdminIds = (process.env.ADMIN_USER_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const isClerkAdmin =
      role === "admin" ||
      claims?.org_role === "org:admin" ||
      allowedAdminIds.includes(auth.userId);

    if (!isClerkAdmin) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. Admin access required.",
      });
    }

    req.isAdmin = true;
    req.clerkUserId = auth.userId;
    return next();
  } catch (err) {
    return next(err);
  }
}
