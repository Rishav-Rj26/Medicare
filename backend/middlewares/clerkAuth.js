import { getAuth } from "@clerk/express";

/**
 * Requires an authenticated Clerk session (verified by clerkMiddleware)
 * and attaches `req.clerkUserId`.
 */
export default function clerkAuth(req, res, next) {
  try {
    const auth = getAuth(req);
    if (!auth || !auth.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in.",
      });
    }

    req.clerkUserId = auth.userId;
    return next();
  } catch (err) {
    return next(err);
  }
}
