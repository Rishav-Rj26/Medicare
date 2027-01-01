import express from "express";
import {
  createDoctor,
  deleteDoctor,
  getDoctorById,
  getDoctorDashboardStats,
  getDoctors,
  loginDoctor,
  updateDoctor,
  updateDoctorSchedule,
} from "../controllers/doctorController.js";
import adminAuth from "../middlewares/adminAuth.js";
import doctorAuth from "../middlewares/doctorAuth.js";
import upload, { autoCleanupTempFiles } from "../middlewares/multer.js";
import { loginLimiter } from "../middlewares/rateLimiters.js";

const doctorRouter = express.Router();

doctorRouter.post("/login", loginLimiter, loginDoctor);
doctorRouter.get("/", getDoctors);
doctorRouter.post("/", adminAuth, autoCleanupTempFiles, upload.single("image"), createDoctor);
doctorRouter.get("/:id/stats", doctorAuth, getDoctorDashboardStats);
doctorRouter.get("/:id/dashboard", doctorAuth, getDoctorDashboardStats);
doctorRouter.put("/:id/schedule", doctorAuth, updateDoctorSchedule);
doctorRouter.get("/:id", getDoctorById);
doctorRouter.put("/:id", doctorAuth, autoCleanupTempFiles, upload.single("image"), updateDoctor);
doctorRouter.delete("/:id", adminAuth, deleteDoctor);

export default doctorRouter;
