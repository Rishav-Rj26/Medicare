import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.resolve(__dirname, "../uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeBase = path
      .basename(file.originalname || "image", ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${safeBase}-${uniqueSuffix}${ext || ".png"}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mimeOk = ALLOWED_MIME_TYPES.has((file.mimetype || "").toLowerCase());
  const extOk = ALLOWED_EXTENSIONS.has(ext);

  if (mimeOk && extOk) {
    return cb(null, true);
  }

  const err = new Error("Only image files (jpg, jpeg, png, webp, gif) are allowed.");
  err.statusCode = 400;
  return cb(err);
};

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

/**
 * Safely deletes a single temp file from disk if it exists.
 */
export function cleanupFile(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error("Failed to remove temp file:", filePath, err.message);
  }
}

/**
 * Safely cleans up any temp files attached to a request by Multer.
 */
export function cleanupTempFiles(req) {
  if (!req) return;
  if (req.file?.path) {
    cleanupFile(req.file.path);
  }
  if (Array.isArray(req.files)) {
    req.files.forEach((f) => cleanupFile(f?.path));
  } else if (req.files && typeof req.files === "object") {
    Object.values(req.files).forEach((group) => {
      if (Array.isArray(group)) {
        group.forEach((f) => cleanupFile(f?.path));
      }
    });
  }
}

/**
 * Middleware that ensures any uploaded temp files are cleaned up once the response completes.
 */
export function autoCleanupTempFiles(req, res, next) {
  const runCleanup = () => cleanupTempFiles(req);
  res.on("finish", runCleanup);
  res.on("close", runCleanup);
  next();
}

export default upload;
