import express from "express";
import {
  createDoctor,
  getDoctorById,
  getDoctorDashboardStats,
  getDoctors,
  loginDoctor,
  updateDoctor,
  updateDoctorSchedule,
} from "../controllers/doctorController.js";
import doctorAuth from "../middlewares/doctorAuth.js";
import upload, { autoCleanupTempFiles } from "../middlewares/multer.js";

const doctorRouter = express.Router();

doctorRouter.post("/login", loginDoctor);
doctorRouter.get("/", getDoctors);
doctorRouter.post("/", autoCleanupTempFiles, upload.single("image"), createDoctor);
doctorRouter.get("/:id/stats", getDoctorDashboardStats);
doctorRouter.get("/:id/dashboard", getDoctorDashboardStats);
doctorRouter.put("/:id/schedule", doctorAuth, updateDoctorSchedule);
doctorRouter.get("/:id", getDoctorById);
doctorRouter.put("/:id", doctorAuth, autoCleanupTempFiles, upload.single("image"), updateDoctor);

export default doctorRouter;
